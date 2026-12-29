import type { ComponentType } from 'react'
import { PriorityWidget } from './widgets/PriorityWidget'
import { ChecklistWidget } from './widgets/ChecklistWidget'
import { HabitsWidget } from './widgets/HabitsWidget'
import { WaterWidget } from './widgets/WaterWidget'
import { SleepWidget } from './widgets/SleepWidget'
import { ExerciseWidget } from './widgets/ExerciseWidget'
import { ReadingWidget } from './widgets/ReadingWidget'
import { MoodWidget } from './widgets/MoodWidget'
import { EnergyWidget } from './widgets/EnergyWidget'
import { FocusWidget } from './widgets/FocusWidget'
import { JournalWidget } from './widgets/JournalWidget'
import { BrainDumpWidget } from './widgets/BrainDumpWidget'
import { DeadlinesWidget } from './widgets/DeadlinesWidget'
import { StreaksWidget } from './widgets/StreaksWidget'
import { StatsWidget } from './widgets/StatsWidget'
import { GoalsWidget } from './widgets/GoalsWidget'
import { TreeWidget } from './widgets/TreeWidget'
import { GratitudeWidget } from './widgets/GratitudeWidget'
import { QuickNotesWidget } from './widgets/QuickNotesWidget'
import { ConsistencyWidget } from './widgets/ConsistencyWidget'
import { TodayNotesWidget } from './widgets/TodayNotesWidget'

export interface WidgetDef {
  id: string
  label: string
  Component: ComponentType
  defaultSize: 'normal' | 'wide'
}

export const WIDGET_REGISTRY: WidgetDef[] = [
  { id: 'priorities', label: "Today's top 3 priorities", Component: PriorityWidget, defaultSize: 'normal' },
  { id: 'checklist', label: 'Daily task checklist', Component: ChecklistWidget, defaultSize: 'normal' },
  { id: 'habits', label: 'Interactive habit tracker', Component: HabitsWidget, defaultSize: 'normal' },
  { id: 'water', label: 'Water tracker', Component: WaterWidget, defaultSize: 'normal' },
  { id: 'sleep', label: 'Sleep tracker', Component: SleepWidget, defaultSize: 'normal' },
  { id: 'exercise', label: 'Exercise tracker', Component: ExerciseWidget, defaultSize: 'normal' },
  { id: 'reading', label: 'Reading progress', Component: ReadingWidget, defaultSize: 'normal' },
  { id: 'mood', label: 'Mood check-in', Component: MoodWidget, defaultSize: 'normal' },
  { id: 'energy', label: 'Energy level', Component: EnergyWidget, defaultSize: 'normal' },
  { id: 'focus', label: 'Focus timer', Component: FocusWidget, defaultSize: 'normal' },
  { id: 'journal', label: 'Daily journal', Component: JournalWidget, defaultSize: 'wide' },
  { id: 'braindump', label: 'Brain dump', Component: BrainDumpWidget, defaultSize: 'wide' },
  { id: 'deadlines', label: 'Upcoming deadlines', Component: DeadlinesWidget, defaultSize: 'normal' },
  { id: 'streaks', label: 'Habit streaks', Component: StreaksWidget, defaultSize: 'normal' },
  { id: 'stats', label: 'Daily statistics', Component: StatsWidget, defaultSize: 'normal' },
  { id: 'goals', label: 'Current goals', Component: GoalsWidget, defaultSize: 'normal' },
  { id: 'tree', label: 'Virtual tree', Component: TreeWidget, defaultSize: 'normal' },
  { id: 'gratitude', label: 'Daily gratitude', Component: GratitudeWidget, defaultSize: 'normal' },
  { id: 'notes', label: 'Quick notes', Component: QuickNotesWidget, defaultSize: 'normal' },
  { id: 'todayNotes', label: "Today's notes (Calendar / My Week)", Component: TodayNotesWidget, defaultSize: 'normal' },
  { id: 'consistency', label: 'Weekly consistency', Component: ConsistencyWidget, defaultSize: 'wide' },
]

export const WIDGET_MAP = new Map(WIDGET_REGISTRY.map((w) => [w.id, w]))

/**
 * The customization UI and the dashboard itself both used to iterate directly over
 * `settings.dashboardWidgetOrder` — but that array only ever contains whatever
 * widgets were present the *last* time it was written (originally just the ~10
 * onboarding defaults). A widget never added to it couldn't be reordered, toggled
 * back on, or even seen in the customizer, because it simply wasn't in the list
 * being mapped over — not because it was hidden. This reconciles the saved order
 * with the full registry so every widget is always representable: known ids keep
 * their saved relative order, unknown/removed ids are dropped, and any registry
 * widget missing from the saved order is appended at the end.
 */
export function resolveWidgetOrder(savedOrder: string[]): string[] {
  const known = savedOrder.filter((id) => WIDGET_MAP.has(id))
  const missing = WIDGET_REGISTRY.map((w) => w.id).filter((id) => !known.includes(id))
  return [...known, ...missing]
}
