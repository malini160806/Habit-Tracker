import { db } from '@/lib/db/db'
import type { AppSettings, UserProfile } from '@/lib/db/types'
import type { ServerUser } from '@/lib/api/authApi'

/**
 * Ensures a local Dexie profile (+ settings) exists for an authenticated server
 * account, so the rest of the app (which reads everything from Dexie via
 * useLiveQuery) works unchanged whether the active user is a guest or signed in.
 * Safe to call every time a session is established — no-ops if already present.
 */
export async function ensureLocalProfileForAccount(user: ServerUser): Promise<void> {
  const existing = await db.userProfiles.get(user.id)
  if (existing) {
    await db.userProfiles.update(user.id, mapToLocalProfile(user, existing))
    return
  }

  const profile: UserProfile = {
    id: user.id,
    name: user.name,
    avatarColor: user.avatarColor,
    createdAt: user.createdAt,
    isGuest: false,
    onboardingComplete: user.onboardingComplete,
    xp: user.xp,
    level: user.level,
    wakeTime: user.wakeTime ?? undefined,
    sleepTime: user.sleepTime ?? undefined,
    waterTargetMl: user.waterTargetMl,
    bookTargetPerYear: user.bookTargetPerYear,
    skillsToLearn: user.skillsToLearn,
    careerGoalsText: user.careerGoalsText ?? undefined,
    financeGoalsText: user.financeGoalsText ?? undefined,
    topGoals: user.topGoals,
    habitsToBuild: user.habitsToBuild,
    habitsToQuit: user.habitsToQuit,
    yearVision: user.yearVision ?? undefined,
  }
  await db.userProfiles.add(profile)

  const settings: AppSettings = {
    id: `settings-${user.id}`,
    userId: user.id,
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
}

function mapToLocalProfile(user: ServerUser, _existing: UserProfile): Partial<UserProfile> {
  return {
    name: user.name,
    avatarColor: user.avatarColor,
    onboardingComplete: user.onboardingComplete,
    xp: user.xp,
    level: user.level,
    wakeTime: user.wakeTime ?? undefined,
    sleepTime: user.sleepTime ?? undefined,
    waterTargetMl: user.waterTargetMl,
    bookTargetPerYear: user.bookTargetPerYear,
    skillsToLearn: user.skillsToLearn,
    careerGoalsText: user.careerGoalsText ?? undefined,
    financeGoalsText: user.financeGoalsText ?? undefined,
    topGoals: user.topGoals,
    habitsToBuild: user.habitsToBuild,
    habitsToQuit: user.habitsToQuit,
    yearVision: user.yearVision ?? undefined,
  }
}
