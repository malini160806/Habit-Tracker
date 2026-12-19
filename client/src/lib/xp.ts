import { db } from './db/db'
import { createId } from './utils/id'

export interface TreeLevelInfo {
  level: number
  name: string
  xpRequired: number
}

export const TREE_LEVELS: TreeLevelInfo[] = [
  { level: 1, name: 'Seed', xpRequired: 0 },
  { level: 2, name: 'Sprout', xpRequired: 150 },
  { level: 3, name: 'Sapling', xpRequired: 400 },
  { level: 4, name: 'Young Tree', xpRequired: 800 },
  { level: 5, name: 'Growing Tree', xpRequired: 1400 },
  { level: 6, name: 'Blossom Tree', xpRequired: 2200 },
  { level: 7, name: 'Mature Tree', xpRequired: 3200 },
  { level: 8, name: 'Golden Tree', xpRequired: 4500 },
  { level: 9, name: 'Ancient Tree', xpRequired: 6200 },
  { level: 10, name: 'Magical Forest', xpRequired: 8500 },
]

export const XP_REWARDS = {
  habit: 10,
  task: 15,
  focusSession: 25,
  allDailyPriorities: 30,
  waterTarget: 20,
  exerciseTarget: 25,
  dailyJournal: 15,
  readingTarget: 20,
  allDailyHabits: 50,
  streak7: 100,
  streak30: 500,
  majorGoal: 500,
} as const

export function levelForXp(xp: number): TreeLevelInfo {
  let current = TREE_LEVELS[0]
  for (const l of TREE_LEVELS) {
    if (xp >= l.xpRequired) current = l
  }
  return current
}

export function xpProgress(xp: number): { current: TreeLevelInfo; next: TreeLevelInfo | null; pct: number } {
  const current = levelForXp(xp)
  const idx = TREE_LEVELS.findIndex((l) => l.level === current.level)
  const next = TREE_LEVELS[idx + 1] ?? null
  if (!next) return { current, next: null, pct: 100 }
  const span = next.xpRequired - current.xpRequired
  const progressed = xp - current.xpRequired
  return { current, next, pct: Math.min(100, Math.max(0, (progressed / span) * 100)) }
}

export interface AwardXpResult {
  awarded: boolean
  amount: number
  newXp: number
  newLevel: number
  leveledUp: boolean
}

/**
 * Awards XP exactly once per sourceId (e.g. `habit:${habitId}:${date}`).
 * Safe to call repeatedly — re-checking a habit off/on will not double-award.
 */
export async function awardXp(
  userId: string,
  amount: number,
  reason: string,
  sourceType: string,
  sourceId: string,
): Promise<AwardXpResult> {
  const existing = await db.xpTransactions.where('sourceId').equals(sourceId).first()
  const profile = await db.userProfiles.get(userId)
  const currentXp = profile?.xp ?? 0
  const currentLevel = profile ? levelForXp(profile.xp).level : 1

  if (existing) {
    return { awarded: false, amount: 0, newXp: currentXp, newLevel: currentLevel, leveledUp: false }
  }

  await db.xpTransactions.add({
    id: createId(),
    userId,
    amount,
    reason,
    sourceType,
    sourceId,
    createdAt: new Date().toISOString(),
  })

  const newXp = currentXp + amount
  const newLevel = levelForXp(newXp).level
  if (profile) {
    await db.userProfiles.update(userId, { xp: newXp, level: newLevel })
  }

  void import('./achievements').then((m) => m.checkAndUnlockAchievements(userId))

  return { awarded: true, amount, newXp, newLevel, leveledUp: newLevel > currentLevel }
}

/** Reverses a previously-awarded XP transaction (used when un-completing something). */
export async function revokeXp(userId: string, sourceId: string): Promise<void> {
  const existing = await db.xpTransactions.where('sourceId').equals(sourceId).first()
  if (!existing) return
  await db.xpTransactions.delete(existing.id)
  const profile = await db.userProfiles.get(userId)
  if (profile) {
    const newXp = Math.max(0, profile.xp - existing.amount)
    await db.userProfiles.update(userId, { xp: newXp, level: levelForXp(newXp).level })
  }
}
