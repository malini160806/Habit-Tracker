import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, X } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { clearDemoUser } from '@/lib/db/demoSeed'
import { createGuestUser } from '@/lib/db/seed'

/**
 * Persistent banner shown only while `isDemo` is true (see sessionStore + DemoEntry).
 * "Exit Demo" and the natural end of a demo session both route through the same
 * completion modal — it's the one place that tears down the seeded demo profile, so
 * there's no way to leave demo mode without that cleanup running.
 */
export function DemoBanner() {
  const [showComplete, setShowComplete] = useState(false)
  const [ending, setEnding] = useState(false)
  const navigate = useNavigate()
  const userId = useCurrentUserId()
  const exitDemoMode = useSessionStore((s) => s.exitDemoMode)

  async function endDemo(destination: string) {
    setEnding(true)
    try {
      if (userId) await clearDemoUser(userId)
      const newGuestId = await createGuestUser()
      exitDemoMode(newGuestId)
      // Replace so the browser Back button can't reopen the now-deleted demo session.
      navigate(destination, { replace: true })
    } finally {
      setEnding(false)
      setShowComplete(false)
    }
  }

  return (
    <>
      <div
        className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-4 py-2 text-[12.5px] text-center border-b"
        style={{ background: 'color-mix(in srgb, var(--color-primary) 16%, var(--color-bg-secondary))', borderColor: 'var(--color-border)' }}
      >
        <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--color-text)' }}>
          <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-primary)' }} />
          You're exploring Life OS in demo mode. Your changes are temporary.
        </span>
        <button
          type="button"
          onClick={() => navigate('/register')}
          className="underline underline-offset-2 font-medium"
          style={{ color: 'var(--color-primary)' }}
        >
          Create Free Account
        </button>
        <button
          type="button"
          onClick={() => setShowComplete(true)}
          className="inline-flex items-center gap-1 underline underline-offset-2"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          <X className="h-3 w-3" /> Exit Demo
        </button>
      </div>

      <Modal open={showComplete} onClose={() => setShowComplete(false)} title="Ready to start your own journey?" maxWidth="440px">
        <p className="text-[13.5px] mb-5" style={{ color: 'var(--color-text-secondary)' }}>
          Create your personal workspace and turn today's small steps into lasting progress.
        </p>
        <div className="flex flex-col gap-2">
          <Button onClick={() => void endDemo('/register')} disabled={ending}>Create Free Account</Button>
          <Button variant="secondary" onClick={() => void endDemo('/login')} disabled={ending}>Login</Button>
          <Button variant="ghost" onClick={() => void endDemo('/')} disabled={ending}>
            {ending ? 'Finishing…' : 'Finish Demo'}
          </Button>
        </div>
      </Modal>
    </>
  )
}
