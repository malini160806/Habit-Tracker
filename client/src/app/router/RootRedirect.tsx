import { lazy } from 'react'
import { Navigate } from 'react-router-dom'
import { useCurrentUser } from '@/lib/hooks/useCurrentUser'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { apiEnabled } from '@/lib/api/client'

// Lazy: every already-authenticated or already-guest session passes straight through
// this component to /today and should never have to download the landing page's
// bundle (hero animations, product preview, bento grid, etc.) to get there. Caught by
// the <Suspense> that already wraps <Routes> in router.tsx.
const LandingPage = lazy(() => import('@/features/landing/LandingPage'))

export function RootRedirect() {
  const user = useCurrentUser()
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated)
  const guestModeConfirmed = useSessionStore((s) => s.guestModeConfirmed)
  if (user === undefined) return null
  // "/" is the public landing page for a visitor who hasn't signed in, registered, or
  // continued as guest yet — rendered directly (not redirected elsewhere) so it's the
  // first thing a new visitor or a just-logged-out user sees. Skipped entirely when
  // cloud sync isn't configured for this build — there's no account to sign into, so
  // guest is the only option anyway (see apiEnabled in client.ts).
  if (apiEnabled && !isAuthenticated && !guestModeConfirmed) return <LandingPage />
  if (user && !user.onboardingComplete) return <Navigate to="/onboarding" replace />
  return <Navigate to="/today" replace />
}
