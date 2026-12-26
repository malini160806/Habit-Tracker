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
  /** True once this device has explicitly chosen "Continue as guest" on the landing
   *  page (see AuthPage.tsx). The landing (sign in / sign up) is the front door for a
   *  session that hasn't made either choice yet — RootRedirect and OnboardingGate both
   *  gate on `isAuthenticated || guestModeConfirmed` so it's enforced on every entry
   *  point, not just "/". Reset on logout: having just left an account is exactly when
   *  the landing page (sign back in, or continue as guest again) is the right place to
   *  return to. */
  guestModeConfirmed: boolean
  /** True only inside a temporary "Try Demo" session (see features/demo/DemoEntry.tsx).
   *  Demo sessions are guest-mode under the hood (local Dexie only, never synced) but
   *  are kept flagged separately so the demo banner can render, the exit flow knows to
   *  wipe exactly that seeded demo profile (and nothing else), and a real legacy guest
   *  profile is never mistaken for — or clobbered by — demo data. */
  isDemo: boolean
  setSession: (userId: string, isGuest: boolean) => void
  /** Called once a guest signs up/logs in and local data (if any) has been migrated. */
  setAuthenticated: (userId: string, email: string) => void
  confirmGuestMode: () => void
  /** Enters a temporary demo session for a freshly seeded demo profile (userId comes
   *  from createDemoUser()). Marked guestModeConfirmed so route guards treat it like
   *  any other local-only session. */
  enterDemoMode: (userId: string) => void
  /** Leaves the demo session and drops back to a fresh (non-demo) local guest profile,
   *  the same shape as a normal logout — caller must have already wiped the demo
   *  profile's rows and created the new guest id. */
  exitDemoMode: (newGuestUserId: string) => void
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
      guestModeConfirmed: false,
      isDemo: false,
      setSession: (userId, isGuest) => set({ userId, isGuest }),
      setAuthenticated: (userId, email) => set({ userId, isGuest: false, isAuthenticated: true, email, isDemo: false }),
      confirmGuestMode: () => set({ guestModeConfirmed: true, isDemo: false }),
      enterDemoMode: (userId) =>
        set({ userId, isGuest: true, isAuthenticated: false, email: null, guestModeConfirmed: true, isDemo: true }),
      exitDemoMode: (newGuestUserId) =>
        set({ userId: newGuestUserId, isGuest: true, isAuthenticated: false, email: null, guestModeConfirmed: false, isDemo: false }),
      clearSession: (newGuestUserId) =>
        set({ userId: newGuestUserId, isGuest: true, isAuthenticated: false, email: null, guestModeConfirmed: false, isDemo: false }),
    }),
    { name: 'lifeos-session' },
  ),
)
