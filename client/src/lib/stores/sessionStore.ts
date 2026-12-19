import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SessionState {
  userId: string | null
  isGuest: boolean
  setSession: (userId: string, isGuest: boolean) => void
  clearSession: () => void
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      userId: null,
      isGuest: true,
      setSession: (userId, isGuest) => set({ userId, isGuest }),
      clearSession: () => set({ userId: null, isGuest: true }),
    }),
    { name: 'lifeos-session' },
  ),
)
