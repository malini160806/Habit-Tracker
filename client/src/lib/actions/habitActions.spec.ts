import { describe, expect, it, beforeEach } from 'vitest'
import { db } from '../db/db'
import { createHabit, isHabitDueOn, toggleHabitCompletion, computeStreak } from './habitActions'
import { daysAgoKey, todayKey } from '../utils/dates'
import type { Habit } from '../db/types'

const userId = 'user-habit-tests'

async function freshHabit(overrides: Partial<Parameters<typeof createHabit>[0]> = {}) {
  return createHabit({
    userId, name: 'Test habit', category: 'Growth', icon: 'sprout', color: '#000',
    plantType: 'fern', frequency: 'daily', targetType: 'boolean', polarity: 'positive',
    ...overrides,
  })
}

beforeEach(async () => {
  await db.habits.clear()
  await db.habitCompletions.clear()
  await db.xpTransactions.clear()
  await db.userProfiles.clear()
  await db.userProfiles.add({
    id: userId, name: 'Test', avatarColor: '#fff', createdAt: new Date().toISOString(),
    isGuest: true, onboardingComplete: true, xp: 0, level: 1, waterTargetMl: 2000,
    bookTargetPerYear: 12, skillsToLearn: [], topGoals: [], habitsToBuild: [], habitsToQuit: [],
  })
})

describe('isHabitDueOn', () => {
  it('daily habits are always due', () => {
    const habit = { frequency: 'daily' } as Habit
    expect(isHabitDueOn(habit, new Date('2027-01-02'))).toBe(true) // a Saturday
  })

  it('weekdays frequency excludes weekends', () => {
    const habit = { frequency: 'weekdays' } as Habit
    expect(isHabitDueOn(habit, new Date('2027-01-02T12:00:00'))).toBe(false) // Saturday
    expect(isHabitDueOn(habit, new Date('2027-01-04T12:00:00'))).toBe(true) // Monday
  })

  it('custom frequency respects the configured weekdays', () => {
    const habit = { frequency: 'custom', weekdays: [1, 3, 5] } as Habit
    expect(isHabitDueOn(habit, new Date('2027-01-06T12:00:00'))).toBe(true) // Wednesday
    expect(isHabitDueOn(habit, new Date('2027-01-07T12:00:00'))).toBe(false) // Thursday
  })
})

describe('toggleHabitCompletion', () => {
  // A single habit is, by definition, "all of today's habits" — so completing
  // it also triggers the all-habits bonus (10 + 50 = 60) alongside the base award.
  it('awards XP on first completion and fully un-awards on toggle-off', async () => {
    const habit = await freshHabit()
    const date = todayKey()

    const first = await toggleHabitCompletion(habit, date)
    expect(first.completion).not.toBeNull()
    expect(first.xpAwarded).toBe(10)
    expect(first.allHabitsBonus).toBe(50)

    let profile = await db.userProfiles.get(userId)
    expect(profile?.xp).toBe(60)

    const second = await toggleHabitCompletion(habit, date)
    expect(second.completion).toBeNull()

    profile = await db.userProfiles.get(userId)
    expect(profile?.xp).toBe(0)
  })

  it('does not award the all-habits bonus until every due habit is complete', async () => {
    const first = await freshHabit({ name: 'Habit A' })
    const second = await freshHabit({ name: 'Habit B' })
    const date = todayKey()

    const resultA = await toggleHabitCompletion(first, date)
    expect(resultA.allHabitsBonus).toBe(0)

    const resultB = await toggleHabitCompletion(second, date)
    expect(resultB.allHabitsBonus).toBe(50)
  })

  it('does not duplicate a completion row for the same day', async () => {
    const habit = await freshHabit()
    const date = todayKey()
    await toggleHabitCompletion(habit, date)
    const count = await db.habitCompletions.where({ habitId: habit.id, date }).count()
    expect(count).toBe(1)
  })
})

describe('computeStreak', () => {
  it('counts consecutive completed days ending today', async () => {
    const habit = await freshHabit()
    await toggleHabitCompletion(habit, daysAgoKey(2))
    await toggleHabitCompletion(habit, daysAgoKey(1))
    await toggleHabitCompletion(habit, daysAgoKey(0))

    const streak = await computeStreak(habit, todayKey())
    expect(streak).toBe(3)
  })

  it('stops counting at the first gap', async () => {
    const habit = await freshHabit()
    await toggleHabitCompletion(habit, daysAgoKey(3))
    await toggleHabitCompletion(habit, daysAgoKey(0))

    const streak = await computeStreak(habit, todayKey())
    expect(streak).toBe(1)
  })
})
