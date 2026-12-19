import type { LucideIcon } from 'lucide-react'
import {
  Sun, CalendarDays, CalendarRange, CalendarClock,
  ListChecks, Sprout, TimerReset, Target, FolderKanban,
  Flower2, Trees, BookOpen, GraduationCap, NotebookPen, Image,
  HeartPulse, Smile, Waves, Moon,
  Binary, Briefcase, Rocket, Laptop,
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
      { label: 'Skill Development', to: '/skills', icon: Rocket },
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
