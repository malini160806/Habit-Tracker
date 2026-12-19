import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, XP_REWARDS } from '../xp'
import type { Goal, Milestone } from '../db/types'

export type CreateGoalInput = Omit<Goal, 'id' | 'createdAt' | 'archived' | 'milestones' | 'linkedHabitIds' | 'currentValue'> & {
  currentValue?: number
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
  }
  await db.goals.add(goal)
  return goal
}

export async function updateGoal(id: string, patch: Partial<Goal>): Promise<void> {
  await db.goals.update(id, patch)
}

export async function deleteGoal(id: string): Promise<void> {
  await db.goals.delete(id)
}

export async function updateGoalProgress(goal: Goal, newValue: number): Promise<{ xpAwarded: number }> {
  const wasComplete = goal.currentValue >= goal.targetValue
  const clamped = Math.max(0, newValue)
  await db.goals.update(goal.id, { currentValue: clamped })

  let xpAwarded = 0
  if (!wasComplete && clamped >= goal.targetValue) {
    const result = await awardXp(goal.userId, XP_REWARDS.majorGoal, `Completed goal: ${goal.title}`, 'major-goal', `goal:${goal.id}`)
    xpAwarded = result.awarded ? result.amount : 0
  }
  return { xpAwarded }
}

export async function toggleMilestone(goal: Goal, milestoneId: string): Promise<void> {
  const milestones: Milestone[] = goal.milestones.map((m) => (m.id === milestoneId ? { ...m, done: !m.done } : m))
  await db.goals.update(goal.id, { milestones })
}

export async function addMilestone(goal: Goal, title: string, dueDate?: string): Promise<void> {
  const milestones: Milestone[] = [...goal.milestones, { id: createId(), title, done: false, dueDate }]
  await db.goals.update(goal.id, { milestones })
}
