import { Navigate, Outlet } from 'react-router-dom'
import { useCurrentUser } from '@/lib/hooks/useCurrentUser'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { apiEnabled } from '@/lib/api/client'

/** Redirects to onboarding if the current profile hasn't completed it yet, or to the
 *  public landing page if this session hasn't made that choice yet — enforced here
 *  (not just on "/") so a direct link/bookmark to e.g. /habits can't bypass it. Also
 *  where a visitor lands right after logging out (see useLogout.ts). */
export function OnboardingGate() {
  const user = useCurrentUser()
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated)
  const guestModeConfirmed = useSessionStore((s) => s.guestModeConfirmed)
  if (user === undefined) return null
  if (apiEnabled && !isAuthenticated && !guestModeConfirmed) return <Navigate to="/" replace />
  if (user && !user.onboardingComplete) return <Navigate to="/onboarding" replace />
  return <Outlet />
}
