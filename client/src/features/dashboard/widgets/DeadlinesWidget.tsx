import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarClock } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { todayKey, daysAgoKey } from '@/lib/utils/dates'
import { format, parseISO } from 'date-fns'

export function DeadlinesWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const horizon = daysAgoKey(-7)

  const tasks = useLiveQuery(
    () => (userId ? db.tasks.where('userId').equals(userId).and((t) => !t.completed && !!t.dueDate && t.dueDate >= today && t.dueDate! <= horizon).toArray() : []),
    [userId, today, horizon],
  ) ?? []
  const goals = useLiveQuery(
    () => (userId ? db.goals.where('userId').equals(userId).and((g) => !g.archived && g.currentValue < g.targetValue && g.deadline >= today && g.deadline <= horizon).toArray() : []),
    [userId, today, horizon],
  ) ?? []

  const items = [
    ...tasks.map((t) => ({ id: t.id, label: t.title, date: t.dueDate! })),
    ...goals.map((g) => ({ id: g.id, label: g.title, date: g.deadline })),
  ].sort((a, b) => a.date.localeCompare(b.date))

  return (
    <WidgetCard title="Upcoming deadlines" icon={CalendarClock}>
      {items.length === 0 ? (
        <EmptyState icon={CalendarClock} title="Nothing due soon" />
      ) : (
        <div className="space-y-1.5 max-h-[180px] overflow-y-auto">
          {items.map((i) => (
            <div key={i.id} className="flex items-center justify-between text-[12.5px] px-1.5 py-1">
              <span className="truncate">{i.label}</span>
              <span className="shrink-0 text-[11px] ml-2" style={{ color: 'var(--color-secondary)' }}>{format(parseISO(i.date), 'd MMM')}</span>
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  )
}
