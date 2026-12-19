import { Navigate } from 'react-router-dom'
import { useCurrentUser } from '@/lib/hooks/useCurrentUser'

export function RootRedirect() {
  const user = useCurrentUser()
  if (user === undefined) return null
  if (user && !user.onboardingComplete) return <Navigate to="/onboarding" replace />
  return <Navigate to="/today" replace />
}
