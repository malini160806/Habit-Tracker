import type { GrowthStage, Habit, HabitCompletion } from '@/lib/db/types'

export const GROWTH_STAGES: GrowthStage[] = [
  'seed', 'sprout', 'small-plant', 'growing-plant', 'bud', 'blooming-flower', 'mature-flower',
]

export function growthStageForCount(count: number): GrowthStage {
  if (count <= 0) return 'seed'
  if (count <= 2) return 'sprout'
  if (count <= 6) return 'small-plant'
  if (count <= 13) return 'growing-plant'
  if (count <= 20) return 'bud'
  if (count <= 29) return 'blooming-flower'
  return 'mature-flower'
}

export function stageIndex(stage: GrowthStage): number {
  return GROWTH_STAGES.indexOf(stage)
}

export function completionsUpTo(completions: HabitCompletion[], habitId: string, dateKey: string): number {
  return completions.filter((c) => c.habitId === habitId && c.date <= dateKey).length
}

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

export function seasonForDate(date: Date): Season {
  const month = date.getMonth() // 0-11
  if (month >= 2 && month <= 4) return 'spring'
  if (month >= 5 && month <= 7) return 'summer'
  if (month >= 8 && month <= 10) return 'autumn'
  return 'winter'
}

export type TimeOfDay = 'dawn' | 'morning' | 'afternoon' | 'evening' | 'night'

export function timeOfDayNow(date: Date = new Date()): TimeOfDay {
  const h = date.getHours()
  if (h >= 5 && h < 7) return 'dawn'
  if (h >= 7 && h < 12) return 'morning'
  if (h >= 12 && h < 17) return 'afternoon'
  if (h >= 17 && h < 20) return 'evening'
  return 'night'
}

export const SKY_GRADIENTS: Record<TimeOfDay, [string, string]> = {
  dawn: ['#3a3360', '#e8a679'],
  morning: ['#6fa8d8', '#bfe3ef'],
  afternoon: ['#4f8fd6', '#a9d8ec'],
  evening: ['#4a3268', '#e2805f'],
  night: ['#0b0a1a', '#1c1840'],
}

export interface GardenPlant {
  habit: Habit
  stage: GrowthStage
  completedOnDate: boolean
  streak: number
}
