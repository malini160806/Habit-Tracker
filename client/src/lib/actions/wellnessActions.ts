import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'

export async function logSleep(userId: string, input: { bedtime?: string; wakeTime?: string; durationMinutes: number; quality?: number }, date = todayKey()) {
  const existing = await db.sleepLogs.where({ userId, date }).first()
  if (existing) {
    await db.sleepLogs.update(existing.id, input)
    return existing.id
  }
  const id = createId()
  await db.sleepLogs.add({ id, userId, date, ...input })
  return id
}

export async function logExercise(userId: string, type: string, durationMinutes: number, date = todayKey()): Promise<{ xpAwarded: number }> {
  await db.exerciseLogs.add({ id: createId(), userId, date, type, durationMinutes })
  const totalToday = (await db.exerciseLogs.where({ userId, date }).toArray()).reduce((s, l) => s + l.durationMinutes, 0)
  let xpAwarded = 0
  if (totalToday >= 30 && totalToday - durationMinutes < 30) {
    const result = await awardXp(userId, XP_REWARDS.exerciseTarget, 'Hit exercise target', 'exercise-target', `exercise-target:${userId}:${date}`)
    xpAwarded = result.awarded ? result.amount : 0
  }
  return { xpAwarded }
}

export async function logScreenTime(userId: string, minutes: number, date = todayKey()) {
  const existing = await db.wellnessLogs.where({ userId, date }).first()
  if (existing) {
    await db.wellnessLogs.update(existing.id, { screenTimeMinutes: minutes })
  } else {
    await db.wellnessLogs.add({ id: createId(), userId, date, screenTimeMinutes: minutes })
  }
}

export async function logMeditation(userId: string, minutes: number, date = todayKey()) {
  const existing = await db.wellnessLogs.where({ userId, date }).first()
  if (existing) {
    await db.wellnessLogs.update(existing.id, { meditationMinutes: (existing.meditationMinutes ?? 0) + minutes })
  } else {
    await db.wellnessLogs.add({ id: createId(), userId, date, meditationMinutes: minutes })
  }

  const meditationHabit = await db.habits.where('userId').equals(userId).and((h) => !h.archived && h.plantType === 'lotus').first()
  if (meditationHabit) {
    const existingCompletion = await db.habitCompletions.where({ habitId: meditationHabit.id, date }).first()
    if (!existingCompletion) {
      const { toggleHabitCompletion } = await import('./habitActions')
      await toggleHabitCompletion(meditationHabit, date)
    }
  }
}

export async function logWeight(userId: string, weightKg: number, date = todayKey()) {
  const existing = await db.wellnessLogs.where({ userId, date }).first()
  if (existing) {
    await db.wellnessLogs.update(existing.id, { weightKg })
  } else {
    await db.wellnessLogs.add({ id: createId(), userId, date, weightKg })
  }
}
