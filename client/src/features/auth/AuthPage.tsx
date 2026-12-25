import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Label, ErrorText } from '@/components/ui/Field'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { apiEnabled } from '@/lib/api/client'
import { register, login } from '@/lib/api/authApi'
import { ApiError, ApiNetworkError } from '@/lib/api/client'
import { useAuthSuccess } from '@/lib/auth/useAuthSuccess'
import { MigrationModal } from '@/features/settings/MigrationModal'

/**
 * Standalone full-page /register and /login routes — an alternative entry point to
 * the same auth flow as the Settings modal (`AccountSection.tsx`'s "Log in or create
 * account" button), sharing its exact post-auth logic via `useAuthSuccess` so guest
 * data migration behaves identically either way. Reachable directly (e.g. a shared
 * link) without first opening Settings.
 */
export function AuthPage({ mode: initialMode }: { mode: 'register' | 'login' }) {
  const navigate = useNavigate()
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated)
  const [mode, setMode] = useState(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const { migration, clearMigration, handleAuthSuccess } = useAuthSuccess(() => navigate('/today'))

  // Already signed in (or this was a guest profile that just finished migrating) —
  // nothing left to do on this page.
  if (isAuthenticated && !migration) return <Navigate to="/today" replace />

  if (!apiEnabled) {
    return (
      <div className="min-h-screen grid place-items-center p-4" style={{ background: 'var(--color-bg)' }}>
        <Card className="max-w-[420px] w-full text-center">
          <p className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>
            Cloud sync isn't configured for this build — accounts aren't available, but the app still works fully offline as a guest.
          </p>
          <Link to="/today"><Button className="mt-4" size="sm">Continue as guest</Button></Link>
        </Card>
      </div>
    )
  }

  async function submit() {
    setError(null)
    setLoading(true)
    try {
      const user = mode === 'login' ? await login(email, password) : await register(email, password, name)
      setEmail('')
      setPassword('')
      setName('')
      await handleAuthSuccess(user)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
      else if (err instanceof ApiNetworkError) setError('The server is taking a while to respond (it may be waking up) — please try again in a moment.')
      else setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid place-items-center p-4" style={{ background: 'var(--color-bg)' }}>
      <Card className="max-w-[420px] w-full">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="h-9 w-9 rounded-xl grid place-items-center" style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))' }}>
            <Sparkles className="h-5 w-5" style={{ color: 'var(--color-bg)' }} />
          </div>
          <div>
            <p className="text-[15px]" style={{ fontFamily: 'var(--font-display)' }}>Life OS 2027</p>
            <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {mode === 'register' && (
            <div>
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </div>
          )}
          <div>
            <Label>Email</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <div>
            <Label>Password</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              onKeyDown={(e) => { if (e.key === 'Enter' && !loading) void submit() }}
            />
          </div>
          <ErrorText>{error ?? undefined}</ErrorText>
          <Button className="w-full" onClick={submit} disabled={loading || !email || !password || (mode === 'register' && !name)}>
            {loading ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
          </Button>
          <button
            type="button"
            className="w-full text-center text-[12.5px] pt-1"
            style={{ color: 'var(--color-text-secondary)' }}
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError(null)
            }}
          >
            {mode === 'login' ? "Don't have an account? Create one" : 'Already have an account? Log in'}
          </button>
          <Link to="/today" className="block text-center text-[12px] pt-2" style={{ color: 'var(--color-text-secondary)' }}>
            Continue as guest instead
          </Link>
        </div>
      </Card>

      {migration && (
        <MigrationModal
          guestUserId={migration.guestUserId}
          summary={migration.summary}
          newUser={migration.newUser}
          onDone={() => {
            clearMigration()
            navigate('/today')
          }}
        />
      )}
    </div>
  )
}
