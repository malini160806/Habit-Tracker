import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarCheck2 } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { isHabitDueOn } from '@/lib/actions/habitActions'
import { daysAgoKey } from '@/lib/utils/dates'
import { format } from 'date-fns'

export function ConsistencyWidget() {
  const userId = useCurrentUserId()
  const habits = useLiveQuery(() => (userId ? db.habits.where('userId').equals(userId).and((h) => !h.archived).toArray() : []), [userId]) ?? []
  const completions = useLiveQuery(() => (userId ? db.habitCompletions.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const [days, setDays] = useState<Array<{ key: string; pct: number }>>([])

  useEffect(() => {
    const result = Array.from({ length: 7 }, (_, i) => {
      const key = daysAgoKey(6 - i)
      const date = new Date(`${key}T12:00:00`)
      const due = habits.filter((h) => isHabitDueOn(h, date))
      if (due.length === 0) return { key, pct: 0 }
      const done = due.filter((h) => completions.some((c) => c.habitId === h.id && c.date === key)).length
      return { key, pct: (done / due.length) * 100 }
    })
    setDays(result)
  }, [habits, completions])

  return (
    <WidgetCard title="Weekly consistency" icon={CalendarCheck2} accent="var(--color-success)">
      <div className="flex items-end justify-between gap-1.5 h-[90px]">
        {days.map((d) => (
          <div key={d.key} className="flex flex-col items-center gap-1 flex-1">
            <div className="w-full rounded-md overflow-hidden flex items-end" style={{ height: 60, background: 'var(--color-border)' }}>
              <div className="w-full rounded-md" style={{ height: `${Math.max(4, d.pct)}%`, background: 'var(--color-success)' }} />
            </div>
            <span className="text-[9.5px]" style={{ color: 'var(--color-text-secondary)' }}>{format(new Date(`${d.key}T12:00:00`), 'EEEEE')}</span>
          </div>
        ))}
      </div>
    </WidgetCard>
  )
}
