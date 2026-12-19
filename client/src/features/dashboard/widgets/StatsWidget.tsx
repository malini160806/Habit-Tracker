import { useLiveQuery } from 'dexie-react-hooks'
import { BarChart3 } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { todayKey } from '@/lib/utils/dates'

export function StatsWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()

  const tasksDone = useLiveQuery(
    () => (userId ? db.tasks.where('userId').equals(userId).and((t) => t.completed && t.completedAt?.startsWith(today) === true).count() : 0),
    [userId, today],
  ) ?? 0
  const habitsDone = useLiveQuery(() => (userId ? db.habitCompletions.where({ userId, date: today }).count() : 0), [userId, today]) ?? 0
  const xpToday = useLiveQuery(
    () => (userId ? db.xpTransactions.where('userId').equals(userId).and((t) => t.createdAt.startsWith(today)).toArray() : []),
    [userId, today],
  ) ?? []
  const totalXpToday = xpToday.reduce((s, t) => s + t.amount, 0)
  const focusSessions = useLiveQuery(
    () => (userId ? db.focusSessions.where('userId').equals(userId).and((f) => f.completed && f.startedAt.startsWith(today)).count() : 0),
    [userId, today],
  ) ?? 0

  const stats = [
    { label: 'Tasks done', value: tasksDone },
    { label: 'Habits done', value: habitsDone },
    { label: 'XP earned', value: totalXpToday },
    { label: 'Focus sessions', value: focusSessions },
  ]

  return (
    <WidgetCard title="Daily statistics" icon={BarChart3}>
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label}>
            <p className="text-[20px] font-[var(--font-mono)]">{s.value}</p>
            <p className="text-[10.5px]" style={{ color: 'var(--color-text-secondary)' }}>{s.label}</p>
          </div>
        ))}
      </div>
    </WidgetCard>
  )
}
