import { db } from '@/lib/db/db'
import type { Habit, HabitCompletion, Task, SyncEntityType, VisionCard } from '@/lib/db/types'
import { api } from './client'
import { TABLE_FOR_ENTITY } from '@/lib/sync/syncEntities'
import { enqueueMutation } from '@/lib/sync/syncQueue'
import { getDeviceId } from '@/lib/sync/deviceId'
import { requestSync } from '@/lib/sync/syncManager'

/**
 * One-time guest→account migration. Habits/Tasks/Completions go through dedicated,
 * XP-aware bulk-import endpoints (below) that predate the other 18 modules — kept
 * as-is rather than rebuilt. Every other synced module is migrated generically by
 * re-owning the local row and enqueueing a normal CREATE mutation through the SAME
 * sync queue every other action in the app already uses (see `migrateGenericGuestData`)
 * — no per-module backend endpoint needed, and a mutation that fails to push is
 * retryable the same way any other pending change is (Settings' "Retry failed
 * changes"), not a special migration-only failure path.
 */

// achievement is excluded: pull-only / server-authoritative, a guest's local
// achievement rows have no server equivalent to create and are recomputed fresh for
// the account from its own synced data. habit/task/habitCompletion are excluded here
// because they're handled by the dedicated bulk-import endpoints below.
const GENERIC_MIGRATION_TYPES: SyncEntityType[] = [
  'goal', 'project', 'journalEntry', 'note', 'book', 'vocabWord',
  'waterLog', 'sleepLog', 'exerciseLog', 'wellnessLog', 'focusSession',
  'dsaProblem', 'placementApplication', 'freelanceClient', 'freelanceProject',
  'financeTransaction', 'visionBoard', 'visionCard', 'learningTrack',
]

export interface GuestDataSummary {
  habits: number
  tasks: number
  completions: number
  /** Combined row count across every other synced module (goals, journal, water
   *  logs, etc.) — shown as one line rather than 18, see `GENERIC_MIGRATION_TYPES`. */
  otherRecords: number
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

  const otherCounts = await Promise.all(
    GENERIC_MIGRATION_TYPES.map((entityType) => db.table(TABLE_FOR_ENTITY[entityType]).where('userId').equals(guestUserId).count()),
  )
  const otherRecords = otherCounts.reduce((sum, n) => sum + n, 0)

  return {
    habits: habits.length,
    tasks: tasks.length,
    completions: relevantCompletions.length,
    otherRecords,
    hasData: habits.length > 0 || tasks.length > 0 || otherRecords > 0,
  }
}

/**
 * Migrates every module besides Habits/Tasks/Completions: re-owns each guest-owned
 * row to the account (so it immediately shows up locally, same as the habit/task
 * path's `reownLocalData`) and enqueues a CREATE mutation for it through the normal
 * sync queue. Vision Board image cards have their image content stripped from the
 * pushed payload — same rule as every other image-card sync, never claimed recoverable
 * cross-device, see `visionBoardActions.ts`. Safe to call even with nothing to
 * migrate (no-ops per type with zero rows).
 */
export async function migrateGenericGuestData(guestUserId: string, accountUserId: string): Promise<{ migrated: number }> {
  const deviceId = getDeviceId()
  let migrated = 0

  for (const entityType of GENERIC_MIGRATION_TYPES) {
    const table = db.table(TABLE_FOR_ENTITY[entityType])
    const rows = (await table.where('userId').equals(guestUserId).toArray()) as Array<Record<string, unknown> & { id: string }>
    if (rows.length === 0) continue

    await db.transaction('rw', [table, db.syncQueue], async () => {
      for (const row of rows) {
        const reowned = { ...row, userId: accountUserId }
        await table.put(reowned)
        const payload =
          entityType === 'visionCard' && (reowned as unknown as VisionCard).type === 'image'
            ? { ...reowned, content: undefined }
            : reowned
        await enqueueMutation({
          userId: accountUserId,
          deviceId,
          entityType,
          entityId: reowned.id,
          operation: 'CREATE',
          payload,
        })
      }
    })
    migrated += rows.length
  }

  if (migrated > 0) requestSync('guest-migration')
  return { migrated }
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
