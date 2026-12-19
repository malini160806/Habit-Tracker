import { db } from './db'
import { createId } from '../utils/id'
import type { AppSettings, Habit, PlantType, UserProfile } from './types'

export const DEFAULT_HABITS: Array<Pick<Habit, 'name' | 'category' | 'icon' | 'color' | 'plantType' | 'targetType' | 'targetValue' | 'targetUnit' | 'polarity'>> = [
  { name: 'Wake up early', category: 'Wellness', icon: 'sunrise', color: '#F2CB75', plantType: 'sunflower', targetType: 'boolean', polarity: 'positive' },
  { name: 'Drink eight glasses of water', category: 'Wellness', icon: 'glass-water', color: '#91B8ED', plantType: 'bluebell', targetType: 'numeric', targetValue: 8, targetUnit: 'glasses', polarity: 'positive' },
  { name: 'Exercise for 30 minutes', category: 'Health', icon: 'dumbbell', color: '#EBA8C4', plantType: 'sunflower', targetType: 'time', targetValue: 30, targetUnit: 'minutes', polarity: 'positive' },
  { name: 'Read 20 pages', category: 'Growth', icon: 'book-open', color: '#B9A0F5', plantType: 'lavender', targetType: 'numeric', targetValue: 20, targetUnit: 'pages', polarity: 'positive' },
  { name: 'Solve DSA problems', category: 'Career', icon: 'code', color: '#91CEAA', plantType: 'cherry-blossom', targetType: 'numeric', targetValue: 2, targetUnit: 'problems', polarity: 'positive' },
  { name: 'Learn five English words', category: 'Growth', icon: 'languages', color: '#B9A0F5', plantType: 'lavender', targetType: 'numeric', targetValue: 5, targetUnit: 'words', polarity: 'positive' },
  { name: 'Deep work', category: 'Career', icon: 'target', color: '#91CEAA', plantType: 'cherry-blossom', targetType: 'time', targetValue: 90, targetUnit: 'minutes', polarity: 'positive' },
  { name: 'Meditation', category: 'Wellness', icon: 'flower-2', color: '#EBA8C4', plantType: 'lotus', targetType: 'time', targetValue: 10, targetUnit: 'minutes', polarity: 'positive' },
  { name: 'Journaling', category: 'Growth', icon: 'notebook-pen', color: '#F2CB75', plantType: 'rose', targetType: 'boolean', polarity: 'positive' },
  { name: 'Sleep before 11 PM', category: 'Wellness', icon: 'moon', color: '#91B8ED', plantType: 'moonflower', targetType: 'boolean', polarity: 'positive' },
  { name: 'Reduce screen time', category: 'Wellness', icon: 'smartphone', color: '#EBA8C4', plantType: 'fern', targetType: 'boolean', polarity: 'negative' },
  { name: 'Call family', category: 'Relationships', icon: 'phone', color: '#91CEAA', plantType: 'rose', targetType: 'boolean', polarity: 'positive' },
]

export function plantIconFor(category: string): PlantType {
  const map: Record<string, PlantType> = {
    Growth: 'lavender',
    Health: 'sunflower',
    Wellness: 'lotus',
    Career: 'cherry-blossom',
    Relationships: 'rose',
  }
  return map[category] ?? 'fern'
}

export async function createGuestUser(name = 'Explorer'): Promise<string> {
  const userId = `guest-${createId()}`
  const now = new Date().toISOString()

  const profile: UserProfile = {
    id: userId,
    name,
    avatarColor: '#B9A0F5',
    createdAt: now,
    isGuest: true,
    onboardingComplete: false,
    xp: 0,
    level: 1,
    waterTargetMl: 2000,
    bookTargetPerYear: 12,
    skillsToLearn: [],
    topGoals: [],
    habitsToBuild: [],
    habitsToQuit: [],
  }
  await db.userProfiles.add(profile)

  const settings: AppSettings = {
    id: `settings-${userId}`,
    userId,
    theme: 'midnight-garden',
    timezone: 'Asia/Kolkata',
    dateFormat: 'dd MMM yyyy',
    currency: 'INR',
    startOfWeek: 1,
    reducedMotion: false,
    animationIntensity: 'high',
    soundEnabled: true,
    dashboardWidgetOrder: [
      'priorities', 'habits', 'garden', 'water', 'focus', 'mood', 'journal',
      'goals', 'streaks', 'stats', 'reading', 'sleep',
    ],
    hiddenWidgets: [],
    widgetSizes: {},
    widgetColors: {},
    aiConsent: false,
  }
  await db.appSettings.add(settings)

  return userId
}

export async function seedDefaultHabits(userId: string, selectedNames?: string[]): Promise<void> {
  const list = selectedNames
    ? DEFAULT_HABITS.filter((h) => selectedNames.includes(h.name))
    : DEFAULT_HABITS
  const now = new Date().toISOString()
  await db.habits.bulkAdd(
    list.map((h, i) => ({
      id: createId(),
      userId,
      name: h.name,
      category: h.category,
      icon: h.icon,
      color: h.color,
      plantType: h.plantType,
      frequency: 'daily',
      targetType: h.targetType,
      targetValue: h.targetValue,
      targetUnit: h.targetUnit,
      polarity: h.polarity,
      archived: false,
      createdAt: now,
      sortOrder: i,
    })),
  )
}
