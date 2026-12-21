import { useState } from 'react'
import { Cloud, CloudOff, LogOut, Download } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input, Label, ErrorText } from '@/components/ui/Field'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { useUiStore } from '@/lib/stores/uiStore'
import { apiEnabled } from '@/lib/api/client'
import { register, login, logout, type ServerUser } from '@/lib/api/authApi'
import { ApiError, ApiNetworkError } from '@/lib/api/client'
import { ensureLocalProfileForAccount } from '@/lib/auth/accountSync'
import { summarizeGuestData, uploadGuestData, reownLocalData, type GuestDataSummary, type MigrationResult } from '@/lib/api/syncApi'
import { exportBackup } from '@/lib/actions/backupActions'
import { createGuestUser } from '@/lib/db/seed'
import { todayKey } from '@/lib/utils/dates'

type AuthMode = 'login' | 'register'

export function AccountSection() {
  const userId = useSessionStore((s) => s.userId)
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated)
  const email = useSessionStore((s) => s.email)
  const setAuthenticated = useSessionStore((s) => s.setAuthenticated)
  const clearSession = useSessionStore((s) => s.clearSession)
  const pushToast = useUiStore((s) => s.pushToast)

  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [migration, setMigration] = useState<{ guestUserId: string; summary: GuestDataSummary; newUser: ServerUser } | null>(null)
  const [loggingOut, setLoggingOut] = useState(false)

  if (!apiEnabled) {
    return (
      <Card className="!p-5">
        <div className="flex items-center gap-2 text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>
          <CloudOff className="h-4 w-4" />
          Cloud sync isn't configured for this build — you're in local-only mode.
        </div>
      </Card>
    )
  }

  async function handleAuthSuccess(newUser: ServerUser) {
    const priorUserId = userId
    const wasGuest = Boolean(priorUserId?.startsWith('guest-'))
    setAuthModalOpen(false)

    if (wasGuest && priorUserId) {
      const summary = await summarizeGuestData(priorUserId)
      if (summary.hasData) {
        setMigration({ guestUserId: priorUserId, summary, newUser })
        return
      }
    }

    await ensureLocalProfileForAccount(newUser)
    setAuthenticated(newUser.id, newUser.email)
    pushToast({ message: `Welcome, ${newUser.name}!`, variant: 'success' })
  }

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      const newGuestId = await createGuestUser()
      clearSession(newGuestId)
      setLoggingOut(false)
      pushToast({ message: 'Logged out', variant: 'info' })
    }
  }

  return (
    <>
      <Card className="!p-5">
        <div className="flex items-center justify-between mb-1">
          <p className="text-[14px]" style={{ fontFamily: 'var(--font-display)' }}>Account &amp; cloud sync</p>
          {isAuthenticated ? (
            <span className="inline-flex items-center gap-1 text-[11.5px] px-2 py-0.5 rounded-full" style={{ background: 'var(--color-hover)', color: 'var(--color-success, var(--color-primary))' }}>
              <Cloud className="h-3 w-3" /> Signed in
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11.5px] px-2 py-0.5 rounded-full" style={{ background: 'var(--color-hover)', color: 'var(--color-text-secondary)' }}>
              <CloudOff className="h-3 w-3" /> Guest
            </span>
          )}
        </div>

        {isAuthenticated ? (
          <div className="flex items-center justify-between mt-3">
            <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>{email}</p>
            <Button variant="secondary" size="sm" onClick={handleLogout} disabled={loggingOut}>
              <LogOut className="h-3.5 w-3.5" /> Log out
            </Button>
          </div>
        ) : (
          <div className="mt-3">
            <p className="text-[12.5px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>
              Your data stays on this device as a guest. Create an account to back it up to the cloud and
              use it on other devices.
            </p>
            <Button size="sm" onClick={() => setAuthModalOpen(true)}>Log in or create account</Button>
          </div>
        )}
      </Card>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} onSuccess={handleAuthSuccess} />

      {migration && (
        <MigrationModal
          guestUserId={migration.guestUserId}
          summary={migration.summary}
          newUser={migration.newUser}
          onDone={() => setMigration(null)}
        />
      )}
    </>
  )
}

function AuthModal({ open, onClose, onSuccess }: { open: boolean; onClose: () => void; onSuccess: (user: ServerUser) => void }) {
  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit() {
    setError(null)
    setLoading(true)
    try {
      const user = mode === 'login' ? await login(email, password) : await register(email, password, name)
      setEmail('')
      setPassword('')
      setName('')
      onSuccess(user)
    } catch (err) {
      if (err instanceof ApiError) setError(err.message)
      else if (err instanceof ApiNetworkError) setError('The server is taking a while to respond (it may be waking up) — please try again in a moment.')
      else setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={mode === 'login' ? 'Log in' : 'Create account'}>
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
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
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
      </div>
    </Modal>
  )
}

function MigrationModal({
  guestUserId,
  summary,
  newUser,
  onDone,
}: {
  guestUserId: string
  summary: GuestDataSummary
  newUser: ServerUser
  onDone: () => void
}) {
  const setAuthenticated = useSessionStore((s) => s.setAuthenticated)
  const pushToast = useUiStore((s) => s.pushToast)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<MigrationResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function finishWithoutImport() {
    await ensureLocalProfileForAccount(newUser)
    setAuthenticated(newUser.id, newUser.email)
    onDone()
  }

  async function handleBackup() {
    const blob = await exportBackup(guestUserId)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lifeos-backup-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleImport() {
    setBusy(true)
    setError(null)
    try {
      const uploadResult = await uploadGuestData(guestUserId)
      // Only re-scope local rows to the new account once the upload is confirmed —
      // if it fails, the guest's local data is completely untouched and retryable.
      await reownLocalData(guestUserId, newUser.id)
      await ensureLocalProfileForAccount(newUser)
      setAuthenticated(newUser.id, newUser.email)
      setResult(uploadResult)
      pushToast({ message: 'Your habits and tasks are now synced to your account.', variant: 'success' })
    } catch (err) {
      setError(
        err instanceof ApiNetworkError
          ? 'Could not reach the server — your local data is untouched. You can try again from Settings.'
          : 'Import failed — your local data is untouched and nothing was lost.',
      )
    } finally {
      setBusy(false)
    }
  }

  if (result) {
    return (
      <Modal open onClose={onDone} title="Import complete">
        <div className="space-y-2 text-[13px]">
          <p>{result.habits.imported} habit(s) and {result.tasks.imported} task(s) synced to your account.</p>
          <p style={{ color: 'var(--color-text-secondary)' }}>{result.completions.imported} day(s) of habit history restored.</p>
          <Button className="w-full mt-2" onClick={onDone}>Done</Button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal open onClose={() => void finishWithoutImport().then(onDone)} title="Import your local data?">
      <div className="space-y-3 text-[13px]">
        <p style={{ color: 'var(--color-text-secondary)' }}>
          This device has local data from before you signed in. Bring it into your new account?
        </p>
        <ul className="rounded-lg border p-3 space-y-1" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
          <li>{summary.habits} habit(s)</li>
          <li>{summary.completions} day(s) of completion history</li>
          <li>{summary.tasks} task(s)</li>
        </ul>
        <ErrorText>{error ?? undefined}</ErrorText>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={handleBackup}><Download className="h-3.5 w-3.5" /> Download backup first</Button>
        </div>
        <div className="flex gap-2 pt-1">
          <Button variant="secondary" className="flex-1" onClick={() => void finishWithoutImport().then(onDone)} disabled={busy}>
            Skip
          </Button>
          <Button className="flex-1" onClick={handleImport} disabled={busy}>
            {busy ? 'Importing…' : 'Import my data'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
