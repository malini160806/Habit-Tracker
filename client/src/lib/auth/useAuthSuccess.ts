import { useState } from 'react'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { useUiStore } from '@/lib/stores/uiStore'
import type { ServerUser } from '@/lib/api/authApi'
import { ensureLocalProfileForAccount } from '@/lib/auth/accountSync'
import { summarizeGuestData, type GuestDataSummary } from '@/lib/api/syncApi'

export interface PendingMigration {
  guestUserId: string
  summary: GuestDataSummary
  newUser: ServerUser
}

/**
 * Shared post-register/login flow: if the device was a guest with local data, surface
 * the migration prompt (via `migration`, render `<MigrationModal>` with it) instead of
 * completing auth immediately; otherwise finish right away. Used by both the Settings
 * auth modal and the standalone /register, /login pages so this logic — and its
 * "never silently touch guest data" guarantee — exists in exactly one place.
 */
export function useAuthSuccess(onDone?: () => void) {
  const userId = useSessionStore((s) => s.userId)
  const setAuthenticated = useSessionStore((s) => s.setAuthenticated)
  const pushToast = useUiStore((s) => s.pushToast)
  const [migration, setMigration] = useState<PendingMigration | null>(null)

  async function handleAuthSuccess(newUser: ServerUser) {
    const priorUserId = userId
    const wasGuest = Boolean(priorUserId?.startsWith('guest-'))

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
    onDone?.()
  }

  return { migration, clearMigration: () => setMigration(null), handleAuthSuccess }
}
