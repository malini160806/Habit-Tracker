import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, revokeXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'
import type { Task } from '../db/types'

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
  }
  await db.tasks.add(task)
  return task
}

export async function updateTask(id: string, patch: Partial<Task>): Promise<void> {
  await db.tasks.update(id, patch)
}

export async function deleteTask(id: string): Promise<void> {
  await db.tasks.delete(id)
  await db.tasks.filter((t) => t.parentTaskId === id).delete()
}

export async function toggleTaskCompletion(task: Task): Promise<{ xpAwarded: number }> {
  const nowDone = !task.completed
  await db.tasks.update(task.id, {
    completed: nowDone,
    completedAt: nowDone ? new Date().toISOString() : undefined,
  })

  const sourceId = `task:${task.id}`
  if (nowDone) {
    const result = await awardXp(task.userId, XP_REWARDS.task, 'Completed task', 'task', sourceId)
    return { xpAwarded: result.awarded ? result.amount : 0 }
  } else {
    await revokeXp(task.userId, sourceId)
    return { xpAwarded: 0 }
  }
}
