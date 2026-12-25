import { useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ErrorText } from '@/components/ui/Field'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { useUiStore } from '@/lib/stores/uiStore'
import { ApiNetworkError } from '@/lib/api/client'
import type { ServerUser } from '@/lib/api/authApi'
import { ensureLocalProfileForAccount } from '@/lib/auth/accountSync'
import { uploadGuestData, reownLocalData, migrateGenericGuestData, type GuestDataSummary, type MigrationResult } from '@/lib/api/syncApi'
import { exportBackup } from '@/lib/actions/backupActions'
import { todayKey } from '@/lib/utils/dates'

/** Shown right after a guest-mode device registers/logs in, when it has local data
 *  from before. Used by both the Settings auth modal and the standalone
 *  /register, /login pages — see `useAuthSuccess`. */
export function MigrationModal({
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
  const [otherMigrated, setOtherMigrated] = useState(0)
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
      // Every other module (goals, journal, water logs, etc.) re-owns + enqueues
      // through the normal sync queue — see migrateGenericGuestData's doc comment.
      // A partial failure here just leaves those rows as ordinary pending mutations
      // under the new account, retryable the same way any other pending change is.
      const generic = await migrateGenericGuestData(guestUserId, newUser.id)
      setOtherMigrated(generic.migrated)
      await ensureLocalProfileForAccount(newUser)
      setAuthenticated(newUser.id, newUser.email)
      setResult(uploadResult)
      pushToast({ message: 'Your data is now synced to your account.', variant: 'success' })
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
          {otherMigrated > 0 && (
            <p style={{ color: 'var(--color-text-secondary)' }}>{otherMigrated} other record(s) (goals, journal, water, finance, and more) queued to sync.</p>
          )}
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
          {summary.otherRecords > 0 && <li>{summary.otherRecords} other record(s) across your other modules</li>}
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
