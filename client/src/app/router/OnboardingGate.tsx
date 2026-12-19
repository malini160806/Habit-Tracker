import { Navigate, Outlet } from 'react-router-dom'
import { useCurrentUser } from '@/lib/hooks/useCurrentUser'

/** Redirects to onboarding if the current profile hasn't completed it yet. */
export function OnboardingGate() {
  const user = useCurrentUser()
  if (user === undefined) return null
  if (user && !user.onboardingComplete) return <Navigate to="/onboarding" replace />
  return <Outlet />
}
