import { useState } from 'react'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { useUiStore } from '@/lib/stores/uiStore'
import { logout } from '@/lib/api/authApi'
import { createGuestUser } from '@/lib/db/seed'

/** Shared logout flow: revokes the server session, then drops back to a fresh local
 *  guest profile either way (even if the revoke call fails — there's nothing useful
 *  to do with a stale session besides discard it locally). Used by both the Settings
 *  account panel and the Topbar account menu. */
export function useLogout() {
  const clearSession = useSessionStore((s) => s.clearSession)
  const pushToast = useUiStore((s) => s.pushToast)
  const [loggingOut, setLoggingOut] = useState(false)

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

  return { handleLogout, loggingOut }
}
