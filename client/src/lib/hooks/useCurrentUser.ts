import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { useSessionStore } from '../stores/sessionStore'

export function useCurrentUserId(): string | null {
  return useSessionStore((s) => s.userId)
}

export function useCurrentUser() {
  const userId = useCurrentUserId()
  const profile = useLiveQuery(() => (userId ? db.userProfiles.get(userId) : undefined), [userId])
  return profile
}

export function useSettings() {
  const userId = useCurrentUserId()
  const settings = useLiveQuery(
    () => (userId ? db.appSettings.where('userId').equals(userId).first() : undefined),
    [userId],
  )
  return settings
}
