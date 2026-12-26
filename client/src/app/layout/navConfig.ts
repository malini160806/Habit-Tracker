import type { LucideIcon } from 'lucide-react'
import {
  Sun, CalendarDays, CalendarRange, CalendarClock,
  ListChecks, Sprout, TimerReset, Target, FolderKanban,
  Flower2, Trees, BookOpen, GraduationCap, NotebookPen, Image,
  HeartPulse, Smile, Waves, Moon,
  Binary, Briefcase, Laptop,
  Wallet, StickyNote, BarChart3, Trophy, Settings,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Today', to: '/today', icon: Sun },
      { label: 'My Week', to: '/week', icon: CalendarRange },
      { label: 'Calendar', to: '/calendar', icon: CalendarDays },
      { label: 'Annual Overview', to: '/annual', icon: CalendarClock },
    ],
  },
  {
    title: 'Productivity',
    items: [
      { label: 'Tasks', to: '/tasks', icon: ListChecks },
      { label: 'Habits', to: '/habits', icon: Sprout },
      { label: 'Focus Timer', to: '/focus', icon: TimerReset },
      { label: 'Goals', to: '/goals', icon: Target },
      { label: 'Projects', to: '/projects', icon: FolderKanban },
    ],
  },
  {
    title: 'Personal Growth',
    items: [
      { label: 'My Garden', to: '/garden', icon: Flower2 },
      { label: 'My Forest', to: '/forest', icon: Trees },
      { label: 'Bookshelf', to: '/bookshelf', icon: BookOpen },
      { label: 'Learning', to: '/learning', icon: GraduationCap },
      { label: 'Journal', to: '/journal', icon: NotebookPen },
      { label: 'Vision Board', to: '/vision-board', icon: Image },
    ],
  },
  {
    title: 'Wellness',
    items: [
      { label: 'Health', to: '/health', icon: HeartPulse },
      { label: 'Mood Tracker', to: '/mood', icon: Smile },
      { label: 'Meditation', to: '/meditation', icon: Waves },
      { label: 'Sleep', to: '/sleep', icon: Moon },
    ],
  },
  {
    title: 'Career',
    items: [
      { label: 'DSA Tracker', to: '/dsa', icon: Binary },
      { label: 'Placement Tracker', to: '/placement', icon: Briefcase },
      { label: 'Freelancing', to: '/freelancing', icon: Laptop },
    ],
  },
  {
    title: 'Management',
    items: [
      { label: 'Finance', to: '/finance', icon: Wallet },
      { label: 'Notes', to: '/notes', icon: StickyNote },
      { label: 'Analytics', to: '/analytics', icon: BarChart3 },
      { label: 'Achievements', to: '/achievements', icon: Trophy },
      { label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
]

/** Every real nav item, flattened, in navConfig's own built-in order — the baseline
 *  "Show all" / "Restore defaults" state falls back to. */
export function allNavItems(): NavItem[] {
  return NAV_GROUPS.flatMap((g) => g.items)
}

export interface ResolvedNavItem extends NavItem {
  group: string
  hidden: boolean
  pinned: boolean
}

export interface NavPreferences {
  navHiddenItems?: string[]
  navOrder?: string[]
  navPinned?: string[]
  navCustomLabels?: Record<string, string>
}

/**
 * Applies a user's "Customize Workspace" preferences (hidden items, custom order,
 * pinned items, custom labels — see AppSettings) on top of the fixed navConfig
 * groups. Settings is never hideable, protecting access to account controls. Returns
 * a flat, ordered list the caller groups back up however it needs (Sidebar/MobileNav
 * group by `.group`; the mobile bottom bar just filters by `.pinned`).
 */
export function resolveNavItems(prefs: NavPreferences): ResolvedNavItem[] {
  const byPath = new Map<string, { item: NavItem; group: string }>()
  for (const group of NAV_GROUPS) {
    for (const item of group.items) byPath.set(item.to, { item, group: group.title })
  }

  const order = prefs.navOrder ?? []
  const known = order.filter((to) => byPath.has(to))
  const missing = Array.from(byPath.keys()).filter((to) => !known.includes(to))
  const finalOrder = [...known, ...missing]

  const hidden = new Set(prefs.navHiddenItems ?? [])
  const pinned = new Set(prefs.navPinned ?? [])
  const labels = prefs.navCustomLabels ?? {}

  return finalOrder.map((to) => {
    const { item, group } = byPath.get(to)!
    const protectedItem = to === '/settings'
    return {
      ...item,
      label: labels[to] ?? item.label,
      group,
      hidden: !protectedItem && hidden.has(to),
      pinned: pinned.has(to),
    }
  })
}

/** Groups resolved items back into the shape Sidebar/MobileNav render, preserving
 *  navConfig's group order and dropping hidden items (and now-empty groups). */
export function resolveNavGroups(prefs: NavPreferences): NavGroup[] {
  const resolved = resolveNavItems(prefs).filter((i) => !i.hidden)
  const groupOrder = NAV_GROUPS.map((g) => g.title)
  return groupOrder
    .map((title) => ({ title, items: resolved.filter((i) => i.group === title) }))
    .filter((g) => g.items.length > 0)
}
