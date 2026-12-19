import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/lib/db/db'
import { completionsUpTo, growthStageForCount, type GardenPlant } from './gardenLogic'
import { computeStreak } from '@/lib/actions/habitActions'
import { useEffect, useState } from 'react'

export function useGardenPlants(userId: string | null, dateKey: string) {
  const habits = useLiveQuery(
    () => (userId ? db.habits.where('userId').equals(userId).and((h) => !h.archived).sortBy('sortOrder') : []),
    [userId],
  )
  const completions = useLiveQuery(
    () => (userId ? db.habitCompletions.where('userId').equals(userId).toArray() : []),
    [userId],
  )

  const [plants, setPlants] = useState<GardenPlant[]>([])

  useEffect(() => {
    let cancelled = false
    async function compute() {
      if (!habits || !completions) return
      const result: GardenPlant[] = []
      for (const habit of habits) {
        const count = completionsUpTo(completions, habit.id, dateKey)
        const completedOnDate = completions.some((c) => c.habitId === habit.id && c.date === dateKey)
        const streak = await computeStreak(habit, dateKey)
        result.push({ habit, stage: growthStageForCount(count), completedOnDate, streak })
      }
      if (!cancelled) setPlants(result)
    }
    compute()
    return () => {
      cancelled = true
    }
  }, [habits, completions, dateKey])

  return { plants, loading: habits === undefined || completions === undefined }
}
