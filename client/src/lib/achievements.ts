import { db } from './db/db'
import { createId } from './utils/id'
import { useUiStore } from './stores/uiStore'
import { levelForXp } from './xp'

export interface AchievementDef {
  key: string
  title: string
  description: string
  icon: string
  check: (stats: UserStats) => boolean
}

export interface UserStats {
  totalXp: number
  level: number
  totalHabitCompletions: number
  longestStreak: number
  tasksCompleted: number
  booksCompleted: number
  focusSessionsCompleted: number
  journalEntries: number
  goalsCompleted: number
  habitsCreated: number
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { key: 'first-seed', title: 'First Seed', description: 'Complete your very first habit.', icon: 'sprout', check: (s) => s.totalHabitCompletions >= 1 },
  { key: 'week-warrior', title: 'Week Warrior', description: 'Reach a 7-day streak on any habit.', icon: 'flame', check: (s) => s.longestStreak >= 7 },
  { key: 'month-master', title: 'Month Master', description: 'Reach a 30-day streak on any habit.', icon: 'flame', check: (s) => s.longestStreak >= 30 },
  { key: 'task-tamer', title: 'Task Tamer', description: 'Complete 25 tasks.', icon: 'list-checks', check: (s) => s.tasksCompleted >= 25 },
  { key: 'task-titan', title: 'Task Titan', description: 'Complete 100 tasks.', icon: 'list-checks', check: (s) => s.tasksCompleted >= 100 },
  { key: 'bookworm', title: 'Bookworm', description: 'Finish your first book.', icon: 'book-open', check: (s) => s.booksCompleted >= 1 },
  { key: 'librarian', title: 'Librarian', description: 'Finish 10 books.', icon: 'book-open', check: (s) => s.booksCompleted >= 10 },
  { key: 'focused-mind', title: 'Focused Mind', description: 'Complete 20 focus sessions.', icon: 'timer', check: (s) => s.focusSessionsCompleted >= 20 },
  { key: 'deep-worker', title: 'Deep Worker', description: 'Complete 100 focus sessions.', icon: 'timer', check: (s) => s.focusSessionsCompleted >= 100 },
  { key: 'reflective-soul', title: 'Reflective Soul', description: 'Write 15 journal entries.', icon: 'notebook-pen', check: (s) => s.journalEntries >= 15 },
  { key: 'goal-getter', title: 'Goal Getter', description: 'Complete your first goal.', icon: 'target', check: (s) => s.goalsCompleted >= 1 },
  { key: 'gardener', title: 'Gardener', description: 'Plant 5 habits in your garden.', icon: 'flower-2', check: (s) => s.habitsCreated >= 5 },
  { key: 'sapling', title: 'Sapling', description: 'Reach tree level 3.', icon: 'trees', check: (s) => s.level >= 3 },
  { key: 'blossom-tree', title: 'Blossom Tree', description: 'Reach tree level 6.', icon: 'trees', check: (s) => s.level >= 6 },
  { key: 'golden-tree', title: 'Golden Tree', description: 'Reach tree level 8.', icon: 'trees', check: (s) => s.level >= 8 },
  { key: 'magical-forest', title: 'Magical Forest', description: 'Reach the maximum tree level.', icon: 'trees', check: (s) => s.level >= 10 },
  { key: 'xp-collector', title: 'XP Collector', description: 'Earn 1,000 total XP.', icon: 'sparkles', check: (s) => s.totalXp >= 1000 },
  { key: 'xp-legend', title: 'XP Legend', description: 'Earn 5,000 total XP.', icon: 'sparkles', check: (s) => s.totalXp >= 5000 },
]

export async function computeUserStats(userId: string): Promise<UserStats> {
  const [profile, completions, tasks, books, focusSessions, journalEntries, goals, habits] = await Promise.all([
    db.userProfiles.get(userId),
    db.habitCompletions.where('userId').equals(userId).toArray(),
    db.tasks.where('userId').equals(userId).and((t) => t.completed).count(),
    db.books.where('userId').equals(userId).and((b) => b.status === 'completed').count(),
    db.focusSessions.where('userId').equals(userId).and((f) => f.completed && f.type === 'focus').count(),
    db.journalEntries.where('userId').equals(userId).count(),
    db.goals.where('userId').equals(userId).and((g) => g.currentValue >= g.targetValue).count(),
    db.habits.where('userId').equals(userId).count(),
  ])

  const datesByHabit = new Map<string, string[]>()
  for (const c of completions) {
    const list = datesByHabit.get(c.habitId) ?? []
    list.push(c.date)
    datesByHabit.set(c.habitId, list)
  }
  let longestStreak = 0
  for (const dates of datesByHabit.values()) {
    dates.sort()
    let current = 1
    let best = dates.length ? 1 : 0
    for (let i = 1; i < dates.length; i++) {
      const diffDays = Math.round((new Date(dates[i]).getTime() - new Date(dates[i - 1]).getTime()) / 86400000)
      current = diffDays === 1 ? current + 1 : 1
      best = Math.max(best, current)
    }
    longestStreak = Math.max(longestStreak, best)
  }

  return {
    totalXp: profile?.xp ?? 0,
    level: profile ? levelForXp(profile.xp).level : 1,
    totalHabitCompletions: completions.length,
    longestStreak,
    tasksCompleted: tasks,
    booksCompleted: books,
    focusSessionsCompleted: focusSessions,
    journalEntries,
    goalsCompleted: goals,
    habitsCreated: habits,
  }
}

/**
 * For a synced (non-guest) account, achievements are server-authoritative and
 * pull-only (see SYNC_ARCHITECTURE.md / SYNC_COVERAGE.md) — the server evaluates the
 * same rule catalog inside the sync push transaction after any accepted mutation
 * (server/src/achievements/achievements.service.ts mirrors ACHIEVEMENTS exactly) and
 * delivers unlocks via the next pull, which is what actually triggers the celebration
 * (see syncEngine.ts's pullAndApply). Writing an unlock here too would race the
 * server's own create on `@@unique([userId, key])` and risk two differently-id'd rows
 * for the same logical achievement. Guests have no server to evaluate for them, so
 * they keep the original local-only check+write+celebrate path. */
export async function checkAndUnlockAchievements(userId: string): Promise<void> {
  if (!userId.startsWith('guest-')) return
  try {
    const unlocked = await db.achievements.where('userId').equals(userId).toArray()
    const unlockedKeys = new Set(unlocked.map((a) => a.key))
    const stats = await computeUserStats(userId)

    for (const def of ACHIEVEMENTS) {
      if (unlockedKeys.has(def.key)) continue
      if (def.check(stats)) {
        await db.achievements.add({
          id: createId(), userId, key: def.key, title: def.title, description: def.description,
          icon: def.icon, unlockedAt: new Date().toISOString(),
        })
        useUiStore.getState().pushCelebration({ kind: 'achievement', payload: { title: def.title } })
        useUiStore.getState().pushCelebration({ kind: 'confetti' })
      }
    }
  } catch {
    // Non-critical background check — never block the calling action.
  }
}
