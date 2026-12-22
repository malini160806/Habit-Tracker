import { api, apiEnabled, setAccessToken, broadcastLogout, performRefresh } from './client'

export interface ServerUser {
  id: string
  email: string
  name: string
  avatarColor: string
  createdAt: string
  onboardingComplete: boolean
  xp: number
  level: number
  wakeTime?: string | null
  sleepTime?: string | null
  waterTargetMl: number
  bookTargetPerYear: number
  skillsToLearn: string[]
  careerGoalsText?: string | null
  financeGoalsText?: string | null
  topGoals: string[]
  habitsToBuild: string[]
  habitsToQuit: string[]
  yearVision?: string | null
}

interface AuthResponse {
  user: ServerUser
  accessToken: string
}

export { apiEnabled }

export async function register(email: string, password: string, name: string): Promise<ServerUser> {
  const res = await api.post<AuthResponse>('/auth/register', { email, password, name }, { skipAuthRetry: true })
  setAccessToken(res.accessToken)
  return res.user
}

export async function login(email: string, password: string): Promise<ServerUser> {
  const res = await api.post<AuthResponse>('/auth/login', { email, password }, { skipAuthRetry: true })
  setAccessToken(res.accessToken)
  return res.user
}

/**
 * Silent session restore on app boot — relies solely on the httpOnly refresh cookie.
 * Goes through the same shared refresh mutex as a 401-triggered refresh (performRefresh)
 * rather than calling /auth/refresh directly — the refresh token rotates and is
 * single-use, so two independent concurrent refresh calls would make one of them fail
 * with "refresh token no longer valid" even though the session is actually fine.
 */
export async function restoreSession(): Promise<ServerUser | null> {
  if (!apiEnabled) return null
  const result = await performRefresh()
  if (!result.ok) return null
  return (result.user as ServerUser) ?? null
}

export async function logout(): Promise<void> {
  try {
    await api.post<void>('/auth/logout', undefined, { skipAuthRetry: true })
  } catch {
    /* best-effort — we clear local state regardless */
  } finally {
    setAccessToken(null)
    broadcastLogout()
  }
}

export async function getMe(): Promise<ServerUser> {
  return api.get<ServerUser>('/users/me')
}

export interface UpdateProfileInput {
  name?: string
  avatarColor?: string
  onboardingComplete?: boolean
  wakeTime?: string
  sleepTime?: string
  waterTargetMl?: number
  bookTargetPerYear?: number
  skillsToLearn?: string[]
  careerGoalsText?: string
  financeGoalsText?: string
  topGoals?: string[]
  habitsToBuild?: string[]
  habitsToQuit?: string[]
  yearVision?: string
}

export async function updateProfile(patch: UpdateProfileInput): Promise<ServerUser> {
  return api.patch<ServerUser>('/users/me', patch)
}
