/**
 * Centralized API client for the NestJS backend.
 *
 * Guest-mode-first: if VITE_API_BASE_URL is unset, `apiEnabled` is false and every
 * call rejects immediately with ApiDisabledError — callers must treat that as "stay
 * local", never as a hard failure. The app must work with zero backend regardless.
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
export const apiEnabled = API_BASE.length > 0

export class ApiDisabledError extends Error {
  constructor() {
    super('API base URL is not configured — running in guest/offline-only mode')
    this.name = 'ApiDisabledError'
  }
}

export class ApiError extends Error {
  status: number
  body: unknown
  constructor(status: number, message: string, body: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

export class ApiNetworkError extends Error {
  constructor(message = 'Network request failed') {
    super(message)
    this.name = 'ApiNetworkError'
  }
}

// --- In-memory access token (never persisted to localStorage/IndexedDB) ---
let accessToken: string | null = null
type AuthExpiredListener = () => void
const authExpiredListeners = new Set<AuthExpiredListener>()

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string | null) {
  accessToken = token
  broadcastToken(token)
}

export function onAuthExpired(listener: AuthExpiredListener): () => void {
  authExpiredListeners.add(listener)
  return () => authExpiredListeners.delete(listener)
}

function notifyAuthExpired() {
  accessToken = null
  for (const l of authExpiredListeners) l()
}

// --- Cross-tab token sharing, so a refresh in one tab updates the others instead of
// every tab independently racing the rotating refresh-token cookie. ---
let channel: BroadcastChannel | null = null
try {
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel('lifeos-auth')
    channel.onmessage = (e) => {
      if (e.data?.type === 'token') accessToken = e.data.token
      if (e.data?.type === 'logout') notifyAuthExpired()
    }
  }
} catch {
  channel = null
}

function broadcastToken(token: string | null) {
  try {
    channel?.postMessage({ type: 'token', token })
  } catch {
    /* ignore — best-effort only */
  }
}

export function broadcastLogout() {
  try {
    channel?.postMessage({ type: 'logout' })
  } catch {
    /* ignore */
  }
}

// --- Request options ---
interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  /** Safe to automatically retry on timeout/network/5xx (cold start). Only set this for
   *  requests that are provably safe to repeat (GETs, or upserts keyed by a stable id). */
  idempotent?: boolean
  /** Skip the automatic 401 -> refresh -> retry dance (used by the auth endpoints themselves). */
  skipAuthRetry?: boolean
  timeoutMs?: number
}

const DEFAULT_TIMEOUT_MS = 20_000
// Render free-tier instances can take 30-60s to wake from sleep; give the retry path room.
const RETRY_DELAYS_MS = [2_000, 6_000]

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function doFetch(path: string, opts: RequestOptions, token: string | null, timeoutMs: number): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(`${API_BASE}${path}`, {
      method: opts.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: 'include', // send/receive the httpOnly refresh cookie cross-site
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timer)
  }
}

function isRetryableStatus(status: number) {
  return status === 502 || status === 503 || status === 504
}

const MAX_RATE_LIMIT_WAIT_MS = 30_000

/** Parses a `Retry-After` header: either delta-seconds (the only form this backend's
 *  `@nestjs/throttler` sends) or an HTTP-date (per RFC 9110, in case that ever
 *  changes). Falls back to `null` — the caller applies its own backoff — rather than
 *  guessing, since a missing/malformed header gives no real information either way. */
function parseRetryAfterMs(res: Response): number | null {
  const header = res.headers.get('Retry-After')
  if (!header) return null
  const asSeconds = Number(header)
  if (Number.isFinite(asSeconds)) return Math.max(0, asSeconds * 1000)
  const asDate = Date.parse(header)
  return Number.isFinite(asDate) ? Math.max(0, asDate - Date.now()) : null
}

interface RefreshResult {
  ok: boolean
  user?: unknown
}

// Mutex so concurrent 401s trigger exactly one /auth/refresh call, not one per caller.
let refreshInFlight: Promise<RefreshResult> | null = null

// Exported so any caller needing an explicit refresh (e.g. the silent session-restore
// on app boot) shares this exact mutex instead of racing it with an independent
// /auth/refresh call — refresh tokens rotate and are single-use, so two concurrent
// refresh calls will always make the loser fail with "refresh token no longer valid."
export async function performRefresh(): Promise<RefreshResult> {
  if (refreshInFlight) return refreshInFlight
  refreshInFlight = (async () => {
    try {
      const res = await doFetch('/auth/refresh', { method: 'POST', skipAuthRetry: true }, null, DEFAULT_TIMEOUT_MS)
      if (!res.ok) return { ok: false }
      const data = (await res.json()) as { accessToken: string; user: unknown }
      setAccessToken(data.accessToken)
      return { ok: true, user: data.user }
    } catch {
      return { ok: false }
    } finally {
      refreshInFlight = null
    }
  })()
  return refreshInFlight
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  if (!apiEnabled) throw new ApiDisabledError()

  const attempts = opts.idempotent ? RETRY_DELAYS_MS.length + 1 : 1
  let lastError: unknown
  // Overrides the next iteration's fixed RETRY_DELAYS_MS wait — set only by the 429
  // branch below, which needs a server-directed (Retry-After) or exponential delay
  // instead of the generic schedule.
  let nextDelayOverrideMs: number | null = null

  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) await sleep(nextDelayOverrideMs ?? RETRY_DELAYS_MS[attempt - 1])
    nextDelayOverrideMs = null

    try {
      const timeoutMs = opts.timeoutMs ?? (attempt === 0 ? DEFAULT_TIMEOUT_MS : 30_000)
      let res = await doFetch(path, opts, accessToken, timeoutMs)

      if (res.status === 401 && !opts.skipAuthRetry) {
        const refreshed = await performRefresh()
        if (refreshed.ok) {
          res = await doFetch(path, opts, accessToken, timeoutMs)
        } else {
          notifyAuthExpired()
        }
      }

      if (res.status === 429) {
        // Only ever auto-retried here for idempotent requests (GETs, or upserts keyed
        // by a stable id) — a non-idempotent write (e.g. a sync push) instead fails
        // fast and stays exactly where it already was: queued as a PENDING mutation
        // (see syncQueue.ts), picked up again by the sync engine's own next cycle
        // rather than resubmitted blindly from inside this one call. Never retries
        // immediately: always waits out either the server's own Retry-After or a
        // bounded exponential backoff, with jitter so many tabs/devices hitting this
        // at once don't all retry in lockstep and immediately re-trip the limit.
        if (opts.idempotent && attempt < attempts - 1) {
          const serverDelay = parseRetryAfterMs(res)
          const backoff = Math.min(serverDelay ?? 1000 * 2 ** attempt, MAX_RATE_LIMIT_WAIT_MS)
          nextDelayOverrideMs = backoff + Math.random() * Math.min(500, backoff * 0.2)
          lastError = new ApiError(429, 'Rate limited', null)
          continue
        }
        let body: unknown = null
        try {
          body = await res.json()
        } catch {
          /* no body */
        }
        throw new ApiError(429, (body as { message?: string })?.message ?? 'Too many requests', body)
      }

      if (!res.ok) {
        if (opts.idempotent && isRetryableStatus(res.status) && attempt < attempts - 1) {
          lastError = new ApiError(res.status, `Request failed with ${res.status}`, null)
          continue
        }
        let body: unknown = null
        try {
          body = await res.json()
        } catch {
          /* no body */
        }
        const message = (body as { message?: string })?.message ?? `Request failed with ${res.status}`
        throw new ApiError(res.status, message, body)
      }

      if (res.status === 204) return undefined as T
      return (await res.json()) as T
    } catch (err) {
      if (err instanceof ApiError) throw err
      lastError = err
      const isAbort = err instanceof DOMException && err.name === 'AbortError'
      if (opts.idempotent && attempt < attempts - 1 && (isAbort || err instanceof TypeError)) {
        continue // network failure or timeout — safe to retry, this call is idempotent
      }
      throw new ApiNetworkError(isAbort ? 'Request timed out' : 'Network request failed')
    }
  }

  throw lastError instanceof Error ? lastError : new ApiNetworkError()
}

export const api = {
  get: <T>(path: string, opts?: Omit<RequestOptions, 'method'>) => request<T>(path, { ...opts, method: 'GET', idempotent: opts?.idempotent ?? true }),
  post: <T>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) => request<T>(path, { ...opts, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) => request<T>(path, { ...opts, method: 'PATCH', body }),
  delete: <T>(path: string, opts?: Omit<RequestOptions, 'method'>) => request<T>(path, { ...opts, method: 'DELETE' }),
}
