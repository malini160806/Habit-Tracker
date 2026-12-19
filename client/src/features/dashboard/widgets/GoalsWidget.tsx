import { useLiveQuery } from 'dexie-react-hooks'
import { Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'

export function GoalsWidget() {
  const userId = useCurrentUserId()
  const goals = useLiveQuery(
    () => (userId ? db.goals.where('userId').equals(userId).and((g) => !g.archived && g.currentValue < g.targetValue).limit(3).toArray() : []),
    [userId],
  ) ?? []

  return (
    <WidgetCard title="Current goals" icon={Target}>
      {goals.length === 0 ? (
        <EmptyState icon={Target} title="No active goals" action={<Link to="/goals"><Button size="sm">Set a goal</Button></Link>} />
      ) : (
        <div className="space-y-3">
          {goals.map((g) => {
            const pct = Math.min(100, (g.currentValue / g.targetValue) * 100)
            return (
              <div key={g.id}>
                <div className="flex justify-between text-[12px] mb-1">
                  <span className="truncate">{g.title}</span>
                  <span className="font-[var(--font-mono)]" style={{ color: 'var(--color-text-secondary)' }}>{Math.round(pct)}%</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--color-primary)' }} />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </WidgetCard>
  )
}
