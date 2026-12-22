import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, revokeXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { Task } from '../db/types'

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export interface CreateTaskInput {
  userId: string
  title: string
  notes?: string
  priority?: Task['priority']
  dueDate?: string
  scheduledDate?: string
  startTime?: string
  endTime?: string
  tags?: string[]
  category?: string
  recurrence?: Task['recurrence']
  status?: Task['status']
  linkedGoalId?: string
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const count = await db.tasks.where('userId').equals(input.userId).count()
  const task: Task = {
    id: createId(),
    userId: input.userId,
    title: input.title,
    notes: input.notes,
    completed: false,
    priority: input.priority ?? 'medium',
    dueDate: input.dueDate,
    scheduledDate: input.scheduledDate ?? todayKey(),
    startTime: input.startTime,
    endTime: input.endTime,
    tags: input.tags ?? [],
    category: input.category,
    recurrence: input.recurrence ?? 'none',
    status: input.status ?? 'today',
    linkedGoalId: input.linkedGoalId,
    createdAt: new Date().toISOString(),
    sortOrder: count,
    version: 1,
  }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.tasks, db.syncQueue], async () => {
      await db.tasks.add(task)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'task',
        entityId: task.id,
        operation: 'CREATE',
        payload: task as unknown as Record<string, unknown>,
      })
    })
    requestSync('task-create')
  } else {
    await db.tasks.add(task)
  }
  return task
}

export async function updateTask(id: string, patch: Partial<Task>): Promise<void> {
  const existing = await db.tasks.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.tasks, db.syncQueue], async () => {
      await db.tasks.update(id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'task',
        entityId: id,
        operation: 'UPDATE',
        payload: patch,
        baseVersion,
      })
    })
    requestSync('task-update')
  } else {
    await db.tasks.update(id, patch)
  }
}

export async function deleteTask(id: string): Promise<void> {
  const existing = await db.tasks.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1
  const childIds = await db.tasks.filter((t) => t.parentTaskId === id).primaryKeys()

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.tasks, db.syncQueue], async () => {
      await db.tasks.delete(id)
      await db.tasks.filter((t) => t.parentTaskId === id).delete()
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'task',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
      for (const childId of childIds) {
        await enqueueMutation({
          userId: existing.userId,
          deviceId: getDeviceId(),
          entityType: 'task',
          entityId: String(childId),
          operation: 'DELETE',
          payload: {},
        })
      }
    })
    requestSync('task-delete')
  } else {
    await db.tasks.delete(id)
    await db.tasks.filter((t) => t.parentTaskId === id).delete()
  }
}

export async function toggleTaskCompletion(task: Task): Promise<{ xpAwarded: number }> {
  const nowDone = !task.completed
  const baseVersion = task.version ?? 1
  const patch = { completed: nowDone, completedAt: nowDone ? new Date().toISOString() : undefined }

  if (isSyncable(task.userId)) {
    await db.transaction('rw', [db.tasks, db.syncQueue], async () => {
      await db.tasks.update(task.id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: task.userId,
        deviceId: getDeviceId(),
        entityType: 'task',
        entityId: task.id,
        operation: 'UPDATE',
        payload: patch,
        baseVersion,
      })
    })
    requestSync('task-toggle')
  } else {
    await db.tasks.update(task.id, patch)
  }

  const sourceId = `task:${task.id}`
  if (nowDone) {
    const result = await awardXp(task.userId, XP_REWARDS.task, 'Completed task', 'task', sourceId)
    return { xpAwarded: result.awarded ? result.amount : 0 }
  } else {
    await revokeXp(task.userId, sourceId)
    return { xpAwarded: 0 }
  }
}
