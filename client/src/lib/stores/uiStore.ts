import { create } from 'zustand'
import { createId } from '../utils/id'

export interface Toast {
  id: string
  message: string
  variant: 'success' | 'error' | 'info' | 'xp'
  duration?: number
}

export interface CelebrationEvent {
  id: string
  kind: 'xp' | 'level-up' | 'confetti' | 'achievement'
  payload?: Record<string, unknown>
}

export interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void | Promise<void>
}

interface UiState {
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
  toggleSidebar: () => void
  setMobileNavOpen: (open: boolean) => void

  toasts: Toast[]
  pushToast: (toast: Omit<Toast, 'id'>) => void
  dismissToast: (id: string) => void

  celebrations: CelebrationEvent[]
  pushCelebration: (event: Omit<CelebrationEvent, 'id'>) => void
  popCelebration: (id: string) => void

  confirm: ConfirmOptions | null
  requestConfirm: (options: ConfirmOptions) => void
  closeConfirm: () => void

  // Workspace Builder — hosted once in AppLayout, triggered from Sidebar,
  // MobileNav, or a section's "+ Add module" context-menu action.
  createModuleOpen: boolean
  createModuleSectionId: string | null
  openCreateModule: (sectionId?: string | null) => void
  closeCreateModule: () => void
  createSectionOpen: boolean
  openCreateSection: () => void
  closeCreateSection: () => void
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  mobileNavOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),

  toasts: [],
  pushToast: (toast) =>
    set((s) => ({ toasts: [...s.toasts, { ...toast, id: createId() }] })),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  celebrations: [],
  pushCelebration: (event) =>
    set((s) => ({ celebrations: [...s.celebrations, { ...event, id: createId() }] })),
  popCelebration: (id) => set((s) => ({ celebrations: s.celebrations.filter((c) => c.id !== id) })),

  confirm: null,
  requestConfirm: (options) => set({ confirm: options }),
  closeConfirm: () => set({ confirm: null }),

  createModuleOpen: false,
  createModuleSectionId: null,
  openCreateModule: (sectionId = null) => set({ createModuleOpen: true, createModuleSectionId: sectionId }),
  closeCreateModule: () => set({ createModuleOpen: false, createModuleSectionId: null }),
  createSectionOpen: false,
  openCreateSection: () => set({ createSectionOpen: true }),
  closeCreateSection: () => set({ createSectionOpen: false }),
}))
