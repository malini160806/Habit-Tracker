import { db } from './db/db'
import { daysAgoKey } from './utils/dates'

export interface DayActivity {
  date: string
  habitCompletions: number
  tasksCompleted: number
  xp: number
}

export async function computeActivityWindow(userId: string, days: number): Promise<DayActivity[]> {
  const start = daysAgoKey(days - 1)
  const [completions, tasks, xpTx] = await Promise.all([
    db.habitCompletions.where('userId').equals(userId).and((c) => c.date >= start).toArray(),
    db.tasks.where('userId').equals(userId).and((t) => t.completed && !!t.completedAt && t.completedAt >= start).toArray(),
    db.xpTransactions.where('userId').equals(userId).and((t) => t.createdAt >= start).toArray(),
  ])

  return Array.from({ length: days }, (_, i) => {
    const date = daysAgoKey(days - 1 - i)
    return {
      date,
      habitCompletions: completions.filter((c) => c.date === date).length,
      tasksCompleted: tasks.filter((t) => t.completedAt!.startsWith(date)).length,
      xp: xpTx.filter((t) => t.createdAt.startsWith(date)).reduce((s, t) => s + t.amount, 0),
    }
  })
}

export interface LifeBalanceScore {
  category: string
  score: number
}

export async function computeLifeBalance(userId: string): Promise<LifeBalanceScore[]> {
  const [habits, completions, exercise, sleep, water, books, dsa, placements, learning, vocab, finance, journal, goals, focus] = await Promise.all([
    db.habits.where('userId').equals(userId).toArray(),
    db.habitCompletions.where('userId').equals(userId).toArray(),
    db.exerciseLogs.where('userId').equals(userId).count(),
    db.sleepLogs.where('userId').equals(userId).count(),
    db.waterLogs.where('userId').equals(userId).count(),
    db.books.where('userId').equals(userId).toArray(),
    db.dsaProblems.where('userId').equals(userId).and((p) => p.solved).count(),
    db.placementApplications.where('userId').equals(userId).count(),
    db.learningTracks.where('userId').equals(userId).toArray(),
    db.vocabWords.where('userId').equals(userId).count(),
    db.financeTransactions.where('userId').equals(userId).count(),
    db.journalEntries.where('userId').equals(userId).toArray(),
    db.goals.where('userId').equals(userId).toArray(),
    db.focusSessions.where('userId').equals(userId).and((f) => f.completed).count(),
  ])

  const relationshipHabits = habits.filter((h) => h.category === 'Relationships')
  const relationshipCompletions = completions.filter((c) => relationshipHabits.some((h) => h.id === c.habitId)).length
  const avgMood = journal.length ? journal.filter((j) => j.mood).reduce((s, j) => s + (j.mood ?? 0), 0) / (journal.filter((j) => j.mood).length || 1) : 0
  const relationshipGoals = goals.filter((g) => g.category === 'relationships')

  const cap = (n: number, max = 100) => Math.min(max, Math.round(n))

  return [
    { category: 'Health', score: cap(exercise * 6 + sleep * 4 + water * 2) },
    { category: 'Career', score: cap(dsa * 5 + placements * 8 + focus * 3) },
    { category: 'Money', score: cap(finance * 4) },
    { category: 'Relationships', score: cap(relationshipCompletions * 10 + relationshipGoals.length * 15) },
    { category: 'Mind', score: cap(avgMood * 15 + journal.filter((j) => j.stress !== undefined).length * 2) },
    { category: 'Growth', score: cap(completions.length * 1.5 + books.filter((b) => b.status === 'completed').length * 10) },
    { category: 'Learning', score: cap(vocab * 2 + learning.reduce((s, l) => s + l.progressPct, 0) / 4) },
    { category: 'Personal life', score: cap(journal.length * 3 + journal.filter((j) => j.gratitude.length > 0).length * 2) },
  ]
}
