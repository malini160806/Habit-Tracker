import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function logSleep(userId: string, input: { bedtime?: string; wakeTime?: string; durationMinutes: number; quality?: number }, date = todayKey()) {
  const existing = await db.sleepLogs.where({ userId, date }).first()

  if (existing) {
    const baseVersion = existing.version ?? 1
    if (isSyncable(userId)) {
      await db.transaction('rw', [db.sleepLogs, db.syncQueue], async () => {
        await db.sleepLogs.update(existing.id, { ...input, version: baseVersion + 1 })
        await enqueueMutation({
          userId,
          deviceId: getDeviceId(),
          entityType: 'sleepLog',
          entityId: existing.id,
          operation: 'UPDATE',
          payload: input,
          baseVersion,
        })
      })
      requestSync('sleep-log')
    } else {
      await db.sleepLogs.update(existing.id, input)
    }
    return existing.id
  }

  const id = createId()
  const log = { id, userId, date, ...input, version: 1 }
  if (isSyncable(userId)) {
    await db.transaction('rw', [db.sleepLogs, db.syncQueue], async () => {
      await db.sleepLogs.add(log)
      await enqueueMutation({
        userId,
        deviceId: getDeviceId(),
        entityType: 'sleepLog',
        entityId: id,
        operation: 'CREATE',
        payload: log as unknown as Record<string, unknown>,
      })
    })
    requestSync('sleep-log')
  } else {
    await db.sleepLogs.add(log)
  }
  return id
}

export async function logExercise(userId: string, type: string, durationMinutes: number, date = todayKey()): Promise<{ xpAwarded: number }> {
  const log = { id: createId(), userId, date, type, durationMinutes, version: 1 }

  if (isSyncable(userId)) {
    await db.transaction('rw', [db.exerciseLogs, db.syncQueue], async () => {
      await db.exerciseLogs.add(log)
      await enqueueMutation({
        userId,
        deviceId: getDeviceId(),
        entityType: 'exerciseLog',
        entityId: log.id,
        operation: 'CREATE',
        payload: log as unknown as Record<string, unknown>,
      })
    })
    requestSync('exercise-log')
  } else {
    await db.exerciseLogs.add(log)
  }

  const totalToday = (await db.exerciseLogs.where({ userId, date }).toArray()).reduce((s, l) => s + l.durationMinutes, 0)
  let xpAwarded = 0
  if (totalToday >= 30 && totalToday - durationMinutes < 30) {
    const result = await awardXp(userId, XP_REWARDS.exerciseTarget, 'Hit exercise target', 'exercise-target', `exercise-target:${userId}:${date}`)
    xpAwarded = result.awarded ? result.amount : 0
  }
  return { xpAwarded }
}

async function upsertWellnessField(userId: string, date: string, patch: Record<string, unknown>): Promise<void> {
  const existing = await db.wellnessLogs.where({ userId, date }).first()

  if (existing) {
    const baseVersion = existing.version ?? 1
    if (isSyncable(userId)) {
      await db.transaction('rw', [db.wellnessLogs, db.syncQueue], async () => {
        await db.wellnessLogs.update(existing.id, { ...patch, version: baseVersion + 1 })
        await enqueueMutation({
          userId,
          deviceId: getDeviceId(),
          entityType: 'wellnessLog',
          entityId: existing.id,
          operation: 'UPDATE',
          payload: patch,
          baseVersion,
        })
      })
      requestSync('wellness-log')
    } else {
      await db.wellnessLogs.update(existing.id, patch)
    }
    return
  }

  const id = createId()
  const log = { id, userId, date, ...patch, version: 1 }
  if (isSyncable(userId)) {
    await db.transaction('rw', [db.wellnessLogs, db.syncQueue], async () => {
      await db.wellnessLogs.add(log)
      await enqueueMutation({
        userId,
        deviceId: getDeviceId(),
        entityType: 'wellnessLog',
        entityId: id,
        operation: 'CREATE',
        payload: log as unknown as Record<string, unknown>,
      })
    })
    requestSync('wellness-log')
  } else {
    await db.wellnessLogs.add(log)
  }
}

export async function logScreenTime(userId: string, minutes: number, date = todayKey()) {
  await upsertWellnessField(userId, date, { screenTimeMinutes: minutes })
}

export async function logMeditation(userId: string, minutes: number, date = todayKey()) {
  const existing = await db.wellnessLogs.where({ userId, date }).first()
  await upsertWellnessField(userId, date, { meditationMinutes: (existing?.meditationMinutes ?? 0) + minutes })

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
  await upsertWellnessField(userId, date, { weightKg })
}
