import { useEffect, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { createDemoUser } from '@/lib/db/demoSeed'
import { useSessionStore } from '@/lib/stores/sessionStore'

/**
 * Public `/demo` route — the landing page's "Try Interactive Demo" entry point.
 *
 * Seeds a brand-new, fully isolated demo profile (never the production API, never a
 * real account's data — see createDemoUser) and drops the visitor straight onto the
 * real `/today` dashboard, skipping onboarding entirely. No registration required.
 *
 * If a demo session is already active (e.g. the visitor reopened /demo mid-tour),
 * resumes it rather than reseeding — only a fresh page load with no existing demo
 * session creates new sample records.
 */
export default function DemoEntry() {
  const isDemo = useSessionStore((s) => s.isDemo)
  const enterDemoMode = useSessionStore((s) => s.enterDemoMode)
  const [ready, setReady] = useState(isDemo)
  const started = useRef(false)

  useEffect(() => {
    if (isDemo || started.current) return
    started.current = true
    void createDemoUser().then((userId) => {
      enterDemoMode(userId)
      setReady(true)
    })
  }, [isDemo, enterDemoMode])

  if (ready) return <Navigate to="/today" replace />

  return (
    <div className="min-h-screen grid place-items-center p-4" style={{ background: 'var(--color-bg)' }}>
      <div className="flex flex-col items-center gap-3 text-center">
        <div
          className="h-12 w-12 rounded-2xl grid place-items-center animate-pulse"
          style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))' }}
        >
          <Sparkles className="h-6 w-6" style={{ color: 'var(--color-bg)' }} />
        </div>
        <p className="text-[13.5px]" style={{ color: 'var(--color-text-secondary)' }}>
          Preparing your demo workspace…
        </p>
      </div>
    </div>
  )
}
