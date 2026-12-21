import { db } from '@/lib/db/db'
import type { Habit, HabitCompletion, Task } from '@/lib/db/types'
import { api } from './client'

/**
 * One-time guest→account migration, scoped to the two domains the backend actually
 * implements today (Habits, Tasks, Habit Completions). See PROGRESS.md "Phase 7" for
 * why the other 25 domains aren't included yet — this is an honest, working slice,
 * not a stand-in for full sync.
 */

export interface GuestDataSummary {
  habits: number
  tasks: number
  completions: number
  hasData: boolean
}

export async function summarizeGuestData(guestUserId: string): Promise<GuestDataSummary> {
  const [habits, tasks] = await Promise.all([
    db.habits.where('userId').equals(guestUserId).toArray(),
    db.tasks.where('userId').equals(guestUserId).toArray(),
  ])
  const habitIds = new Set(habits.map((h) => h.id))
  const completions = await db.habitCompletions.where('userId').equals(guestUserId).toArray()
  const relevantCompletions = completions.filter((c) => habitIds.has(c.habitId))
  return {
    habits: habits.length,
    tasks: tasks.length,
    completions: relevantCompletions.length,
    hasData: habits.length > 0 || tasks.length > 0,
  }
}

export interface MigrationResult {
  habits: { imported: number; skipped: number; total: number }
  completions: { imported: number; skipped: number; xpAwarded: number; total: number }
  tasks: { imported: number; skipped: number; xpAwarded: number; total: number }
}

function toCreateHabitPayload(h: Habit) {
  return {
    id: h.id,
    name: h.name,
    description: h.description,
    category: h.category,
    icon: h.icon,
    color: h.color,
    plantType: h.plantType,
    frequency: h.frequency,
    weekdays: h.weekdays,
    targetType: h.targetType,
    targetValue: h.targetValue,
    targetUnit: h.targetUnit,
    polarity: h.polarity,
    reminderTime: h.reminderTime,
    archived: h.archived,
    sortOrder: h.sortOrder,
  }
}

function toCreateTaskPayload(t: Task) {
  return {
    id: t.id,
    title: t.title,
    notes: t.notes,
    completed: t.completed,
    priority: t.priority,
    dueDate: t.dueDate,
    scheduledDate: t.scheduledDate,
    startTime: t.startTime,
    endTime: t.endTime,
    tags: t.tags,
    category: t.category,
    recurrence: t.recurrence,
    parentTaskId: t.parentTaskId,
    status: t.status,
    linkedGoalId: t.linkedGoalId,
    priorityForDate: t.priorityForDate,
    sortOrder: t.sortOrder,
  }
}

function toImportCompletionPayload(c: HabitCompletion) {
  return {
    habitId: c.habitId,
    date: c.date,
    value: c.value,
    completedAt: c.completedAt,
    xpAwarded: c.xpAwarded,
  }
}

/**
 * Uploads the guest's habits/tasks/completions to the now-authenticated account.
 * Idempotent and safe to retry: every create is keyed by the same client-generated
 * UUID the local Dexie row already has, and the server upserts (skip-if-exists).
 * Does NOT touch local Dexie state — call `reownLocalData` after this resolves
 * successfully to re-scope the local rows to the new account.
 */
export async function uploadGuestData(guestUserId: string): Promise<MigrationResult> {
  const habits = await db.habits.where('userId').equals(guestUserId).toArray()
  const tasks = await db.tasks.where('userId').equals(guestUserId).toArray()
  const habitIds = new Set(habits.map((h) => h.id))
  const completions = (await db.habitCompletions.where('userId').equals(guestUserId).toArray()).filter((c) =>
    habitIds.has(c.habitId),
  )

  const habitsResult = habits.length
    ? await api.post<MigrationResult['habits']>('/habits/bulk-import', { habits: habits.map(toCreateHabitPayload) }, { idempotent: true })
    : { imported: 0, skipped: 0, total: 0 }

  const completionsResult = completions.length
    ? await api.post<MigrationResult['completions']>(
        '/habits/completions/bulk-import',
        { completions: completions.map(toImportCompletionPayload) },
        { idempotent: true },
      )
    : { imported: 0, skipped: 0, xpAwarded: 0, total: 0 }

  const tasksResult = tasks.length
    ? await api.post<MigrationResult['tasks']>('/tasks/bulk-import', { tasks: tasks.map(toCreateTaskPayload) }, { idempotent: true })
    : { imported: 0, skipped: 0, xpAwarded: 0, total: 0 }

  return { habits: habitsResult, completions: completionsResult, tasks: tasksResult }
}

/**
 * Re-scopes local Dexie rows from the guest id to the authenticated account id.
 * Only call this AFTER uploadGuestData has resolved successfully — this is the
 * "never delete/move local data before verifying successful sync" guardrail.
 */
export async function reownLocalData(guestUserId: string, accountUserId: string): Promise<void> {
  await db.transaction('rw', [db.habits, db.tasks, db.habitCompletions], async () => {
    await db.habits.where('userId').equals(guestUserId).modify({ userId: accountUserId })
    await db.tasks.where('userId').equals(guestUserId).modify({ userId: accountUserId })
    await db.habitCompletions.where('userId').equals(guestUserId).modify({ userId: accountUserId })
  })
}
