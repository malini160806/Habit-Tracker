import { useEffect, useState, type ReactNode } from 'react'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { createGuestUser } from '@/lib/db/seed'
import { db } from '@/lib/db/db'

/** Ensures a local guest profile exists before the app renders anything that needs it. */
export function Bootstrap({ children }: { children: ReactNode }) {
  const userId = useSessionStore((s) => s.userId)
  const setSession = useSessionStore((s) => s.setSession)
  const [ready, setReady] = useState(false)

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

  if (!ready) {
    return (
      <div className="h-screen w-screen grid place-items-center" style={{ background: 'var(--color-bg)' }}>
        <div className="h-10 w-10 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--color-primary)' }} />
      </div>
    )
  }

  return <>{children}</>
}
