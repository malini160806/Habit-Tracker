import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SessionState {
  userId: string | null
  isGuest: boolean
  /** UI hint only — never the source of truth for authorization. The real session lives
   *  in the httpOnly refresh cookie + in-memory access token (see lib/api/client.ts).
   *  Bootstrap re-validates this via a silent refresh on every app load. */
  isAuthenticated: boolean
  email: string | null
  setSession: (userId: string, isGuest: boolean) => void
  /** Called once a guest signs up/logs in and local data (if any) has been migrated. */
  setAuthenticated: (userId: string, email: string) => void
  /** Clears auth state and returns to a fresh local guest profile (caller supplies the
   *  new guest id, created via createGuestUser()) so no authenticated user's local data
   *  remains reachable after logout. */
  clearSession: (newGuestUserId: string) => void
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      userId: null,
      isGuest: true,
      isAuthenticated: false,
      email: null,
      setSession: (userId, isGuest) => set({ userId, isGuest }),
      setAuthenticated: (userId, email) => set({ userId, isGuest: false, isAuthenticated: true, email }),
      clearSession: (newGuestUserId) =>
        set({ userId: newGuestUserId, isGuest: true, isAuthenticated: false, email: null }),
    }),
    { name: 'lifeos-session' },
  ),
)
