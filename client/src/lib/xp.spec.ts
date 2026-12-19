import { describe, expect, it, beforeEach } from 'vitest'
import { db } from './db/db'
import { awardXp, revokeXp, levelForXp, xpProgress, TREE_LEVELS } from './xp'
import { createId } from './utils/id'

async function makeUser() {
  const userId = `user-${createId()}`
  await db.userProfiles.add({
    id: userId, name: 'Test', avatarColor: '#fff', createdAt: new Date().toISOString(),
    isGuest: true, onboardingComplete: true, xp: 0, level: 1, waterTargetMl: 2000,
    bookTargetPerYear: 12, skillsToLearn: [], topGoals: [], habitsToBuild: [], habitsToQuit: [],
  })
  return userId
}

describe('levelForXp', () => {
  it('maps XP thresholds to the right level', () => {
    expect(levelForXp(0).level).toBe(1)
    expect(levelForXp(150).level).toBe(2)
    expect(levelForXp(8500).level).toBe(10)
    expect(levelForXp(999999).level).toBe(10)
  })
})

describe('xpProgress', () => {
  it('computes percent progress toward the next level', () => {
    const progress = xpProgress(75) // halfway from 0 to 150
    expect(progress.current.level).toBe(1)
    expect(progress.next?.level).toBe(2)
    expect(progress.pct).toBeCloseTo(50, 0)
  })

  it('returns 100% at the max level', () => {
    const maxLevel = TREE_LEVELS[TREE_LEVELS.length - 1]
    const progress = xpProgress(maxLevel.xpRequired)
    expect(progress.next).toBeNull()
    expect(progress.pct).toBe(100)
  })
})

describe('awardXp', () => {
  beforeEach(async () => {
    await db.xpTransactions.clear()
    await db.userProfiles.clear()
  })

  it('awards XP once and updates the user profile', async () => {
    const userId = await makeUser()
    const result = await awardXp(userId, 10, 'test', 'test', 'source-1')
    expect(result.awarded).toBe(true)
    expect(result.newXp).toBe(10)

    const profile = await db.userProfiles.get(userId)
    expect(profile?.xp).toBe(10)
  })

  it('does not award XP twice for the same sourceId', async () => {
    const userId = await makeUser()
    await awardXp(userId, 10, 'test', 'test', 'source-dup')
    const second = await awardXp(userId, 10, 'test', 'test', 'source-dup')

    expect(second.awarded).toBe(false)
    const profile = await db.userProfiles.get(userId)
    expect(profile?.xp).toBe(10)
  })

  it('revokeXp reverses a previous award', async () => {
    const userId = await makeUser()
    await awardXp(userId, 25, 'test', 'test', 'source-revoke')
    await revokeXp(userId, 'source-revoke')

    const profile = await db.userProfiles.get(userId)
    expect(profile?.xp).toBe(0)
  })
})
