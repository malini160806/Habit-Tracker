import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Flame } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { computeStreak } from '@/lib/actions/habitActions'
import { todayKey } from '@/lib/utils/dates'
import type { Habit } from '@/lib/db/types'

export function StreaksWidget() {
  const userId = useCurrentUserId()
  const habits = useLiveQuery(() => (userId ? db.habits.where('userId').equals(userId).and((h) => !h.archived).toArray() : []), [userId]) ?? []
  const [streaks, setStreaks] = useState<Array<{ habit: Habit; streak: number }>>([])

  useEffect(() => {
    let cancelled = false
    async function run() {
      const results = await Promise.all(habits.map(async (h) => ({ habit: h, streak: await computeStreak(h, todayKey()) })))
      if (!cancelled) setStreaks(results.sort((a, b) => b.streak - a.streak).slice(0, 5))
    }
    run()
    return () => {
      cancelled = true
    }
  }, [habits])

  return (
    <WidgetCard title="Habit streaks" icon={Flame} accent="var(--color-secondary)">
      {streaks.filter((s) => s.streak > 0).length === 0 ? (
        <EmptyState icon={Flame} title="No active streaks yet" />
      ) : (
        <div className="space-y-2">
          {streaks.filter((s) => s.streak > 0).map((s) => (
            <div key={s.habit.id} className="flex items-center justify-between text-[12.5px]">
              <span className="truncate">{s.habit.name}</span>
              <span className="flex items-center gap-1 font-[var(--font-mono)] shrink-0 ml-2" style={{ color: 'var(--color-secondary)' }}>
                <Flame className="h-3 w-3" /> {s.streak}
              </span>
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  )
}
