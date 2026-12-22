import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, revokeXp, XP_REWARDS } from '../xp'
import { todayKey, daysAgoKey } from '../utils/dates'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { Habit, HabitCompletion } from '../db/types'

export type CreateHabitInput = Omit<Habit, 'id' | 'createdAt' | 'archived' | 'sortOrder'>

/** Guest-local ids are prefixed `guest-` (see lib/db/seed.ts) — only authenticated
 *  (non-guest) accounts' mutations are queued for cloud sync. */
function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function createHabit(input: CreateHabitInput): Promise<Habit> {
  const count = await db.habits.where('userId').equals(input.userId).count()
  const habit: Habit = {
    ...input,
    id: createId(),
    archived: false,
    createdAt: new Date().toISOString(),
    sortOrder: count,
    version: 1,
  }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.habits, db.syncQueue], async () => {
      await db.habits.add(habit)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'habit',
        entityId: habit.id,
        operation: 'CREATE',
        payload: habit as unknown as Record<string, unknown>,
      })
    })
    requestSync('habit-create')
  } else {
    await db.habits.add(habit)
  }
  return habit
}

export async function updateHabit(id: string, patch: Partial<Habit>): Promise<void> {
  const existing = await db.habits.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.habits, db.syncQueue], async () => {
      await db.habits.update(id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'habit',
        entityId: id,
        operation: 'UPDATE',
        payload: patch,
        baseVersion,
      })
    })
    requestSync('habit-update')
  } else {
    await db.habits.update(id, patch)
  }
}

export async function archiveHabit(id: string, archived = true): Promise<void> {
  await updateHabit(id, { archived })
}

export async function deleteHabit(id: string): Promise<void> {
  const existing = await db.habits.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.habits, db.habitCompletions, db.syncQueue], async () => {
      await db.habits.delete(id)
      await db.habitCompletions.where('habitId').equals(id).delete()
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'habit',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('habit-delete')
  } else {
    await db.habits.delete(id)
    await db.habitCompletions.where('habitId').equals(id).delete()
  }
}

export function isHabitDueOn(habit: Habit, date: Date): boolean {
  if (habit.frequency === 'daily') return true
  const dow = date.getDay()
  if (habit.frequency === 'weekdays') return dow >= 1 && dow <= 5
  if (habit.frequency === 'weekly' || habit.frequency === 'custom') {
    return habit.weekdays?.includes(dow) ?? true
  }
  return true
}

interface ToggleResult {
  completion: HabitCompletion | null
  xpAwarded: number
  allHabitsBonus: number
  newStreak: number
}

/**
 * Completes (or un-completes) a habit for the given day. Boolean habits toggle
 * fully done/undone; numeric/time habits increment by `value` each call until
 * the target is reached, at which point it is marked complete for the day.
 */
export async function toggleHabitCompletion(habit: Habit, date = todayKey(), value = 1): Promise<ToggleResult> {
  const existing = await db.habitCompletions.where({ habitId: habit.id, date }).first()
  const syncable = isSyncable(habit.userId)

  if (existing) {
    const baseVersion = existing.version ?? 1
    if (syncable) {
      await db.transaction('rw', [db.habitCompletions, db.syncQueue], async () => {
        await db.habitCompletions.delete(existing.id)
        await enqueueMutation({
          userId: habit.userId,
          deviceId: getDeviceId(),
          entityType: 'habitCompletion',
          entityId: existing.id,
          operation: 'DELETE',
          payload: {},
          baseVersion,
        })
      })
      requestSync('habit-uncomplete')
    } else {
      await db.habitCompletions.delete(existing.id)
    }
    await revokeXp(habit.userId, `habit:${habit.id}:${date}`)
    // Un-completing a habit can never leave "all habits complete" true, so claw back that bonus too.
    await revokeXp(habit.userId, `all-habits:${habit.userId}:${date}`)
    return { completion: null, xpAwarded: 0, allHabitsBonus: 0, newStreak: await computeStreak(habit, date) }
  }

  const completion: HabitCompletion = {
    id: createId(),
    userId: habit.userId,
    habitId: habit.id,
    date,
    value: habit.targetType === 'boolean' ? 1 : value,
    completedAt: new Date().toISOString(),
    xpAwarded: XP_REWARDS.habit,
    version: 1,
  }

  if (syncable) {
    await db.transaction('rw', [db.habitCompletions, db.syncQueue], async () => {
      await db.habitCompletions.add(completion)
      await enqueueMutation({
        userId: habit.userId,
        deviceId: getDeviceId(),
        entityType: 'habitCompletion',
        entityId: completion.id,
        operation: 'CREATE',
        payload: { habitId: completion.habitId, date: completion.date, value: completion.value, completedAt: completion.completedAt },
      })
    })
    requestSync('habit-complete')
  } else {
    await db.habitCompletions.add(completion)
  }

  const result = await awardXp(habit.userId, XP_REWARDS.habit, `Completed habit: ${habit.name}`, 'habit', `habit:${habit.id}:${date}`)

  const allBonus = await maybeAwardAllHabitsBonus(habit.userId, date)
  const newStreak = await computeStreak(habit, date)

  if (newStreak === 7) {
    await awardXp(habit.userId, XP_REWARDS.streak7, `7-day streak: ${habit.name}`, 'streak7', `streak7:${habit.id}:${date}`)
  }
  if (newStreak === 30) {
    await awardXp(habit.userId, XP_REWARDS.streak30, `30-day streak: ${habit.name}`, 'streak30', `streak30:${habit.id}:${date}`)
  }

  return { completion, xpAwarded: result.awarded ? result.amount : 0, allHabitsBonus: allBonus, newStreak }
}

async function maybeAwardAllHabitsBonus(userId: string, date: string): Promise<number> {
  const habits = await db.habits.where('userId').equals(userId).and((h) => !h.archived).toArray()
  const due = habits.filter((h) => isHabitDueOn(h, new Date(`${date}T12:00:00`)))
  if (due.length === 0) return 0
  const completions = await db.habitCompletions.where('date').equals(date).and((c) => c.userId === userId).toArray()
  const completedIds = new Set(completions.map((c) => c.habitId))
  const allDone = due.every((h) => completedIds.has(h.id))
  if (!allDone) return 0
  const result = await awardXp(userId, XP_REWARDS.allDailyHabits, 'All daily habits complete', 'all-habits-bonus', `all-habits:${userId}:${date}`)
  return result.awarded ? result.amount : 0
}

export async function computeStreak(habit: Habit, fromDate: string): Promise<number> {
  let streak = 0
  let cursor = fromDate
  for (let i = 0; i < 400; i++) {
    if (!isHabitDueOn(habit, new Date(`${cursor}T12:00:00`))) {
      cursor = daysAgoKey(1, new Date(`${cursor}T12:00:00`))
      continue
    }
    const completion = await db.habitCompletions.where({ habitId: habit.id, date: cursor }).first()
    if (completion) {
      streak++
      cursor = daysAgoKey(1, new Date(`${cursor}T12:00:00`))
    } else {
      break
    }
  }
  return streak
}

export async function longestStreak(habit: Habit): Promise<number> {
  const completions = await db.habitCompletions.where('habitId').equals(habit.id).sortBy('date')
  if (completions.length === 0) return 0
  let longest = 1
  let current = 1
  for (let i = 1; i < completions.length; i++) {
    const prev = new Date(`${completions[i - 1].date}T12:00:00`)
    const curr = new Date(`${completions[i].date}T12:00:00`)
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000)
    if (diffDays === 1) {
      current++
    } else {
      current = 1
    }
    longest = Math.max(longest, current)
  }
  return longest
}
