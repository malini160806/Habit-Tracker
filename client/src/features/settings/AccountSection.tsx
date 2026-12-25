import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cloud, CloudOff, LogOut, RefreshCw, AlertTriangle, CheckCircle2, WifiOff } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input, Label, ErrorText } from '@/components/ui/Field'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { useUiStore } from '@/lib/stores/uiStore'
import { apiEnabled } from '@/lib/api/client'
import { register, login, logout, type ServerUser } from '@/lib/api/authApi'
import { ApiError, ApiNetworkError } from '@/lib/api/client'
import { createGuestUser } from '@/lib/db/seed'
import { useSyncStore, syncNow } from '@/lib/sync/syncManager'
import { retryAllFailed } from '@/lib/sync/syncQueue'
import { listPendingConflicts, resolveKeepLocal, resolveKeepServer } from '@/lib/sync/syncConflicts'
import { getDeviceId } from '@/lib/sync/deviceId'
import { useAuthSuccess } from '@/lib/auth/useAuthSuccess'
import { MigrationModal } from './MigrationModal'
import type { SyncConflictRow } from '@/lib/db/types'

type AuthMode = 'login' | 'register'

export function AccountSection() {
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated)
  const email = useSessionStore((s) => s.email)
  const clearSession = useSessionStore((s) => s.clearSession)
  const pushToast = useUiStore((s) => s.pushToast)

  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const { migration, clearMigration, handleAuthSuccess } = useAuthSuccess()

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

  async function handleAuthSuccessAndCloseModal(newUser: ServerUser) {
    setAuthModalOpen(false)
    await handleAuthSuccess(newUser)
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
          <div className="mt-3">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>{email}</p>
              <Button variant="secondary" size="sm" onClick={handleLogout} disabled={loggingOut}>
                <LogOut className="h-3.5 w-3.5" /> Log out
              </Button>
            </div>
            <CloudSyncPanel />
          </div>
        ) : (
          <div className="mt-3">
            <p className="text-[12.5px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>
              Your data stays on this device as a guest. Create an account to back it up to the cloud and
              use it on other devices.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setAuthModalOpen(true)}>Log in or create account</Button>
              <Link to="/register"><Button variant="secondary" size="sm">Open registration page</Button></Link>
              <Link to="/login"><Button variant="secondary" size="sm">Open sign-in page</Button></Link>
            </div>
          </div>
        )}
      </Card>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} onSuccess={handleAuthSuccessAndCloseModal} />

      {migration && (
        <MigrationModal
          guestUserId={migration.guestUserId}
          summary={migration.summary}
          newUser={migration.newUser}
          onDone={clearMigration}
        />
      )}
    </>
  )
}

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.round(diffMs / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

const STATUS_LABEL: Record<string, string> = {
  idle: 'Synced',
  syncing: 'Syncing…',
  offline: 'Offline',
  error: 'Sync failed',
  'signed-out': 'Signed out',
  conflict: 'Conflict detected',
}

function CloudSyncPanel() {
  const status = useSyncStore((s) => s.status)
  const lastSyncAt = useSyncStore((s) => s.lastSyncAt)
  const pendingCount = useSyncStore((s) => s.pendingCount)
  const failedCount = useSyncStore((s) => s.failedCount)
  const conflictCount = useSyncStore((s) => s.conflictCount)
  const userId = useSessionStore((s) => s.userId)
  const pushToast = useUiStore((s) => s.pushToast)
  const [syncing, setSyncing] = useState(false)
  const [conflictsOpen, setConflictsOpen] = useState(false)

  // Never claim "Synced" while something is actually pending/unresolved.
  const effectiveStatus = pendingCount > 0 && status === 'idle' ? 'syncing' : status

  async function handleSyncNow() {
    setSyncing(true)
    try {
      await syncNow()
    } finally {
      setSyncing(false)
    }
  }

  async function handleRetryFailed() {
    if (!userId) return
    const count = await retryAllFailed(userId)
    if (count > 0) {
      pushToast({ message: `Retrying ${count} failed change${count === 1 ? '' : 's'}…`, variant: 'info' })
      void syncNow()
    }
  }

  const icon =
    effectiveStatus === 'syncing' ? (
      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
    ) : effectiveStatus === 'offline' ? (
      <WifiOff className="h-3.5 w-3.5" />
    ) : effectiveStatus === 'error' || effectiveStatus === 'conflict' ? (
      <AlertTriangle className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} />
    ) : (
      <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
    )

  return (
    <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
      <div className="flex items-center justify-between text-[12.5px] mb-2">
        <span className="flex items-center gap-1.5">
          {icon} {STATUS_LABEL[effectiveStatus] ?? effectiveStatus}
        </span>
        {lastSyncAt && <span style={{ color: 'var(--color-text-secondary)' }}>Last synced {relativeTime(lastSyncAt)}</span>}
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11.5px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>
        <span>Pending changes: {pendingCount}</span>
        <span>Failed operations: {failedCount}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={handleSyncNow} disabled={syncing}>
          <RefreshCw className="h-3.5 w-3.5" /> Sync now
        </Button>
        {failedCount > 0 && (
          <Button variant="secondary" size="sm" onClick={handleRetryFailed}>
            Retry failed changes
          </Button>
        )}
        {conflictCount > 0 && (
          <Button variant="danger" size="sm" onClick={() => setConflictsOpen(true)}>
            Resolve {conflictCount} conflict{conflictCount === 1 ? '' : 's'}
          </Button>
        )}
      </div>

      {conflictsOpen && <ConflictsModal onClose={() => setConflictsOpen(false)} />}
    </div>
  )
}

function ConflictsModal({ onClose }: { onClose: () => void }) {
  const userId = useSessionStore((s) => s.userId)
  const pushToast = useUiStore((s) => s.pushToast)
  const [conflicts, setConflicts] = useState<SyncConflictRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) return
    listPendingConflicts(userId).then((rows) => {
      setConflicts(rows)
      setLoading(false)
    })
  }, [userId])

  async function handleResolve(conflict: SyncConflictRow, choice: 'local' | 'server') {
    if (choice === 'local') await resolveKeepLocal(conflict, getDeviceId())
    else await resolveKeepServer(conflict)
    setConflicts((prev) => prev.filter((c) => c.conflictId !== conflict.conflictId))
    pushToast({ message: 'Conflict resolved', variant: 'success' })
    void syncNow()
  }

  const fieldLabel = (data: Record<string, unknown>) => (data.name as string) ?? (data.title as string) ?? ''

  return (
    <Modal open onClose={onClose} title="Resolve sync conflicts">
      {loading ? (
        <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>Loading…</p>
      ) : conflicts.length === 0 ? (
        <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>No conflicts remaining.</p>
      ) : (
        <div className="space-y-4">
          {conflicts.map((c) => (
            <div key={c.conflictId} className="rounded-lg border p-3" style={{ borderColor: 'var(--color-border)' }}>
              <p className="text-[12.5px] mb-2 capitalize">{c.entityType} edited on two devices</p>
              <div className="grid grid-cols-2 gap-2 text-[12px] mb-3">
                <div className="rounded-lg p-2" style={{ background: 'var(--color-bg-secondary)' }}>
                  <p className="mb-1" style={{ color: 'var(--color-text-secondary)' }}>This device</p>
                  <p>{fieldLabel(c.localData) || '(no title field)'}</p>
                </div>
                <div className="rounded-lg p-2" style={{ background: 'var(--color-bg-secondary)' }}>
                  <p className="mb-1" style={{ color: 'var(--color-text-secondary)' }}>Cloud</p>
                  <p>{fieldLabel(c.serverData) || '(no title field)'}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" className="flex-1" onClick={() => handleResolve(c, 'local')}>
                  Keep this device
                </Button>
                <Button variant="secondary" size="sm" className="flex-1" onClick={() => handleResolve(c, 'server')}>
                  Use cloud version
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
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

