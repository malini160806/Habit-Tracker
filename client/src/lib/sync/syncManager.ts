import { create } from 'zustand'
import { apiEnabled } from '@/lib/api/client'
import { getDeviceId } from './deviceId'
import { runSyncCycle } from './syncEngine'
import { tryAcquireLease, releaseLease, renewLease } from './syncMetadata'
import { countPending, countFailed } from './syncQueue'
import { countPendingConflicts } from './syncConflicts'

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error' | 'signed-out' | 'conflict'

interface SyncState {
  status: SyncStatus
  lastSyncAt: string | null
  pendingCount: number
  failedCount: number
  conflictCount: number
  lastError: string | null
}

export const useSyncStore = create<SyncState>(() => ({
  status: 'signed-out',
  lastSyncAt: null,
  pendingCount: 0,
  failedCount: 0,
  conflictCount: 0,
  lastError: null,
}))

const OWNER_ID = crypto.randomUUID()
const DEBOUNCE_MS = 3000
const LEASE_RENEW_INTERVAL_MS = 8000

let debounceTimer: ReturnType<typeof setTimeout> | null = null
let cycleInFlight: Promise<void> | null = null
let currentUserId: string | null = null
let channel: BroadcastChannel | null = null

try {
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel('lifeos-sync')
    channel.onmessage = (e) => {
      if (e.data?.type === 'sync-complete' && e.data.userId === currentUserId) {
        void refreshCounts(currentUserId)
      }
    }
  }
} catch {
  channel = null
}

async function refreshCounts(userId: string | null) {
  if (!userId) return
  const [pending, failed, conflicts] = await Promise.all([countPending(userId), countFailed(userId), countPendingConflicts(userId)])
  useSyncStore.setState((s) => ({
    pendingCount: pending,
    failedCount: failed,
    conflictCount: conflicts,
    status: s.status === 'syncing' ? s.status : conflicts > 0 ? 'conflict' : pending > 0 ? 'idle' : 'idle',
  }))
}

/** Called once from Bootstrap when an authenticated (non-guest) session is active. */
export function setActiveUser(userId: string | null) {
  currentUserId = userId
  if (!userId) {
    useSyncStore.setState({ status: 'signed-out', pendingCount: 0, failedCount: 0, conflictCount: 0 })
    return
  }
  useSyncStore.setState({ status: navigator.onLine ? 'idle' : 'offline' })
  void refreshCounts(userId)
}

function canSync(): boolean {
  return apiEnabled && !!currentUserId && navigator.onLine
}

/** Debounced trigger — call this after any local mutation, or from an event listener. */
export function requestSync(_reason: string) {
  if (!canSync()) return
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    debounceTimer = null
    void runCycleIfIdle()
  }, DEBOUNCE_MS)
}

/** Immediate, undebounced trigger — used by the "Sync now" button and critical events
 *  (login, reconnect) where waiting out the debounce would feel sluggish. */
export function syncNow(): Promise<void> {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  return runCycleIfIdle()
}

async function runCycleIfIdle(): Promise<void> {
  if (!canSync()) return
  if (cycleInFlight) return cycleInFlight // already running in this tab — don't overlap
  cycleInFlight = executeCycle()
  try {
    await cycleInFlight
  } finally {
    cycleInFlight = null
  }
}

async function executeCycle(): Promise<void> {
  const userId = currentUserId
  if (!userId) return

  const gotLease = await tryAcquireLease(userId, OWNER_ID, getDeviceId())
  if (!gotLease) {
    // Another tab is already syncing this account — just wait for its completion
    // broadcast rather than doing redundant work.
    return
  }

  const renewTimer = setInterval(() => void renewLease(userId, OWNER_ID), LEASE_RENEW_INTERVAL_MS)
  useSyncStore.setState({ status: 'syncing' })

  try {
    const result = await runSyncCycle(userId, getDeviceId())
    if (result.failed) {
      useSyncStore.setState({ status: 'error', lastError: result.errorMessage ?? 'Sync failed' })
    } else {
      useSyncStore.setState({ status: result.conflicts > 0 ? 'conflict' : 'idle', lastSyncAt: new Date().toISOString(), lastError: null })
    }
    await refreshCounts(userId)
  } finally {
    clearInterval(renewTimer)
    await releaseLease(userId, OWNER_ID)
    try {
      channel?.postMessage({ type: 'sync-complete', userId })
    } catch {
      /* best-effort */
    }
  }
}

export function initNetworkTriggers() {
  window.addEventListener('online', () => {
    useSyncStore.setState((s) => (s.status === 'offline' ? { status: 'idle' } : s))
    requestSync('online')
  })
  window.addEventListener('offline', () => {
    useSyncStore.setState({ status: 'offline' })
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') requestSync('visible')
  })
  window.addEventListener('focus', () => requestSync('focus'))

  // Optional low-frequency foreground poll — skipped entirely when hidden/offline/
  // guest/logged-out, and never used to keep the Render instance awake.
  setInterval(() => {
    if (document.visibilityState === 'visible') requestSync('interval')
  }, 90_000)
}
