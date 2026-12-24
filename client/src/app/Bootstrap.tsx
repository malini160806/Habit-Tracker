import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { createGuestUser } from '@/lib/db/seed'
import { db } from '@/lib/db/db'
import { apiEnabled, onAuthExpired } from '@/lib/api/client'
import { restoreSession } from '@/lib/api/authApi'
import { ensureLocalProfileForAccount } from '@/lib/auth/accountSync'
import { useUiStore } from '@/lib/stores/uiStore'
import { initNetworkTriggers, setActiveUser, syncNow } from '@/lib/sync/syncManager'

/** Ensures a local guest profile exists before the app renders anything that needs it. */
export function Bootstrap({ children }: { children: ReactNode }) {
  const userId = useSessionStore((s) => s.userId)
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated)
  const setSession = useSessionStore((s) => s.setSession)
  const setAuthenticated = useSessionStore((s) => s.setAuthenticated)
  const clearSession = useSessionStore((s) => s.clearSession)
  const pushToast = useUiStore((s) => s.pushToast)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    initNetworkTriggers()
  }, [])

  // Drive the sync manager from auth state: syncing only ever runs for an
  // authenticated (non-guest) account, never for guests, never while signed out.
  const didInitialSyncRef = useRef(false)
  useEffect(() => {
    setActiveUser(isAuthenticated ? userId : null)
    // Skip the very first (mount-time) auto-sync. isAuthenticated/userId here come from
    // persisted storage and restore synchronously on every page load, but the in-memory
    // access token does NOT (by design — see client.ts) and is only restored by the
    // restoreSession() effect below. Firing a sync immediately would race that effect's
    // own /auth/refresh call: refresh tokens rotate and are single-use, so two
    // independent concurrent refresh attempts always make the loser fail with "refresh
    // token no longer valid" — which Bootstrap then misreads as a genuinely expired
    // session (see onAuthExpired) even though the account is fine. The restoreSession
    // effect triggers this page load's first sync itself once the token is settled;
    // this effect still auto-syncs on every later auth change (e.g. a fresh login).
    if (!didInitialSyncRef.current) {
      didInitialSyncRef.current = true
      return
    }
    if (isAuthenticated && userId) void syncNow()
  }, [isAuthenticated, userId])

  useEffect(() => {
    let cancelled = false
    async function run() {
      if (userId) {
        const existing = await db.userProfiles.get(userId)
        if (existing) {
          if (!cancelled) setReady(true)
          return
        }
      }
      const newUserId = await createGuestUser()
      if (!cancelled) {
        setSession(newUserId, true)
        setReady(true)
      }
    }
    run()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Non-blocking: try to silently restore an authenticated session via the httpOnly
  // refresh cookie. Guests and offline users are never held up waiting on this (it
  // may take a while on a cold Render instance) — it only upgrades the session if/when
  // it succeeds. See Phase 5/8 requirement: never block the app on backend availability.
  useEffect(() => {
    if (!apiEnabled || !ready) return
    let cancelled = false
    restoreSession().then(async (user) => {
      if (cancelled) return
      if (user) {
        await ensureLocalProfileForAccount(user)
        setAuthenticated(user.id, user.email)
      }
      // The in-memory access token state is now settled for this page load (restored
      // on success, or confirmed absent on failure) — safe to run this load's first
      // sync without racing another refresh attempt. No-ops via canSync() if the
      // account turned out not to be authenticated after all.
      if (useSessionStore.getState().isAuthenticated) void syncNow()
    })
    return () => {
      cancelled = true
    }
  }, [ready, setAuthenticated])

  useEffect(() => {
    return onAuthExpired(() => {
      // Refresh token is gone/invalid (revoked, expired, logged out elsewhere) —
      // drop back to a fresh local guest profile rather than leaving a stale,
      // unauthenticated "authenticated" UI state around.
      createGuestUser().then((newGuestId) => {
        clearSession(newGuestId)
        pushToast({ message: 'Your session ended — continuing as guest.', variant: 'info' })
      })
    })
  }, [clearSession, pushToast])

  if (!ready) {
    return (
      <div className="h-screen w-screen grid place-items-center" style={{ background: 'var(--color-bg)' }}>
        <div className="h-10 w-10 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--color-primary)' }} />
      </div>
    )
  }

  return <>{children}</>
}
