import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/lib/db/db'
import { isHabitDueOn, computeStreak } from '@/lib/actions/habitActions'
import { todayKey } from '@/lib/utils/dates'

export function useTodayStats(userId: string | null) {
  const today = todayKey()
  const habits = useLiveQuery(() => (userId ? db.habits.where('userId').equals(userId).and((h) => !h.archived).toArray() : []), [userId]) ?? []
  const completions = useLiveQuery(() => (userId ? db.habitCompletions.where({ userId, date: today }).toArray() : []), [userId, today]) ?? []
  const tasks = useLiveQuery(() => (userId ? db.tasks.where('userId').equals(userId).and((t) => t.scheduledDate === today).toArray() : []), [userId, today]) ?? []

  const [bestStreak, setBestStreak] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function run() {
      const dueToday = habits.filter((h) => isHabitDueOn(h, new Date()))
      const streaks = await Promise.all(dueToday.map((h) => computeStreak(h, today)))
      if (!cancelled) setBestStreak(streaks.length ? Math.max(...streaks) : 0)
    }
    run()
    return () => {
      cancelled = true
    }
  }, [habits, today])

  const dueToday = habits.filter((h) => isHabitDueOn(h, new Date()))
  const habitsDone = completions.length
  const tasksDone = tasks.filter((t) => t.completed).length

  const totalItems = dueToday.length + tasks.length
  const doneItems = habitsDone + tasksDone
  const completionPct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0

  return { completionPct, habitsDone, habitsTotal: dueToday.length, tasksDone, tasksTotal: tasks.length, bestStreak }
}
