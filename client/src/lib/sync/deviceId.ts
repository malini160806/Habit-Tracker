const STORAGE_KEY = 'lifeos-device-id'

/** A stable id for this browser profile, persisted outside Dexie (survives even if
 *  IndexedDB is cleared independently) so the server can tell devices apart. */
export function getDeviceId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEY)
    if (existing) return existing
    const id = crypto.randomUUID()
    localStorage.setItem(STORAGE_KEY, id)
    return id
  } catch {
    // Storage unavailable (private mode, etc.) — fall back to a per-session id.
    return `session-${crypto.randomUUID()}`
  }
}
