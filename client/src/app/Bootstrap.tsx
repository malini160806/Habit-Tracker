import { useEffect, useState, type ReactNode } from 'react'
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
  useEffect(() => {
    setActiveUser(isAuthenticated ? userId : null)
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
      if (cancelled || !user) return
      await ensureLocalProfileForAccount(user)
      setAuthenticated(user.id, user.email)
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
