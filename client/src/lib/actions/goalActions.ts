import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, revokeXp, XP_REWARDS } from '../xp'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { Goal, Milestone } from '../db/types'

export type CreateGoalInput = Omit<Goal, 'id' | 'createdAt' | 'archived' | 'milestones' | 'linkedHabitIds' | 'currentValue'> & {
  currentValue?: number
}

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function createGoal(input: CreateGoalInput): Promise<Goal> {
  const goal: Goal = {
    ...input,
    id: createId(),
    currentValue: input.currentValue ?? 0,
    milestones: [],
    linkedHabitIds: [],
    archived: false,
    createdAt: new Date().toISOString(),
    version: 1,
  }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.goals, db.syncQueue], async () => {
      await db.goals.add(goal)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'goal',
        entityId: goal.id,
        operation: 'CREATE',
        payload: goal as unknown as Record<string, unknown>,
      })
    })
    requestSync('goal-create')
  } else {
    await db.goals.add(goal)
  }
  return goal
}

export async function updateGoal(id: string, patch: Partial<Goal>): Promise<void> {
  const existing = await db.goals.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.goals, db.syncQueue], async () => {
      await db.goals.update(id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'goal',
        entityId: id,
        operation: 'UPDATE',
        payload: patch,
        baseVersion,
      })
    })
    requestSync('goal-update')
  } else {
    await db.goals.update(id, patch)
  }
}

export async function deleteGoal(id: string): Promise<void> {
  const existing = await db.goals.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.goals, db.syncQueue], async () => {
      await db.goals.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'goal',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('goal-delete')
  } else {
    await db.goals.delete(id)
  }
}

export async function updateGoalProgress(goal: Goal, newValue: number): Promise<{ xpAwarded: number }> {
  const wasComplete = goal.currentValue >= goal.targetValue
  const clamped = Math.max(0, newValue)
  await updateGoal(goal.id, { currentValue: clamped })

  let xpAwarded = 0
  if (!wasComplete && clamped >= goal.targetValue) {
    const result = await awardXp(goal.userId, XP_REWARDS.majorGoal, `Completed goal: ${goal.title}`, 'major-goal', `goal:${goal.id}`)
    xpAwarded = result.awarded ? result.amount : 0
  } else if (wasComplete && clamped < goal.targetValue) {
    // Dropping back below target claws back the local optimistic award — the server
    // handler does the same so a later sync pull can't resurrect it either.
    await revokeXp(goal.userId, `goal:${goal.id}`)
  }
  return { xpAwarded }
}

export async function toggleMilestone(goal: Goal, milestoneId: string): Promise<void> {
  const milestones: Milestone[] = goal.milestones.map((m) => (m.id === milestoneId ? { ...m, done: !m.done } : m))
  await updateGoal(goal.id, { milestones })
}

export async function addMilestone(goal: Goal, title: string, dueDate?: string): Promise<void> {
  const milestones: Milestone[] = [...goal.milestones, { id: createId(), title, done: false, dueDate }]
  await updateGoal(goal.id, { milestones })
}
