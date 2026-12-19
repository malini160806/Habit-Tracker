import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash2, Pencil } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { GoalFormModal } from './GoalFormModal'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { deleteGoal, updateGoalProgress } from '@/lib/actions/goalActions'
import type { Goal } from '@/lib/db/types'
import { Target } from 'lucide-react'
import { differenceInCalendarDays } from 'date-fns'

const TIMEFRAMES: Goal['timeframe'][] = ['yearly', 'quarterly', 'monthly', 'weekly', 'daily']

export default function GoalsPage() {
  const userId = useCurrentUserId()
  const [timeframe, setTimeframe] = useState<Goal['timeframe'] | 'all'>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Goal | undefined>(undefined)
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const requestConfirm = useUiStore((s) => s.requestConfirm)

  const goals = useLiveQuery(() => (userId ? db.goals.where('userId').equals(userId).and((g) => !g.archived).toArray() : []), [userId]) ?? []
  const filtered = timeframe === 'all' ? goals : goals.filter((g) => g.timeframe === timeframe)

  async function bump(goal: Goal, delta: number) {
    const { xpAwarded } = await updateGoalProgress(goal, goal.currentValue + delta)
    if (xpAwarded > 0) {
      pushCelebration({ kind: 'confetti' })
      pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
    }
  }

  function confirmDelete(goal: Goal) {
    requestConfirm({
      title: 'Delete this goal?', description: `"${goal.title}" will be removed.`, danger: true, confirmLabel: 'Delete',
      onConfirm: () => deleteGoal(goal.id),
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Goals</h2>
        <Button size="sm" onClick={() => { setEditing(undefined); setFormOpen(true) }}><Plus className="h-4 w-4" /> New goal</Button>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        <button onClick={() => setTimeframe('all')} className="px-3 py-1.5 rounded-full text-[12.5px]" style={{ background: timeframe === 'all' ? 'var(--color-primary)' : 'var(--color-hover)', color: timeframe === 'all' ? 'var(--color-bg)' : 'var(--color-text)' }}>All</button>
        {TIMEFRAMES.map((t) => (
          <button key={t} onClick={() => setTimeframe(t)} className="px-3 py-1.5 rounded-full text-[12.5px] capitalize" style={{ background: timeframe === t ? 'var(--color-primary)' : 'var(--color-hover)', color: timeframe === t ? 'var(--color-bg)' : 'var(--color-text)' }}>{t}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card><EmptyState icon={Target} title="No goals yet" description="Set a goal to start tracking progress." action={<Button size="sm" onClick={() => setFormOpen(true)}>Create a goal</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((g) => {
            const pct = Math.min(100, (g.currentValue / g.targetValue) * 100)
            const daysLeft = differenceInCalendarDays(new Date(g.deadline), new Date())
            return (
              <Card key={g.id} className="!p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-medium truncate">{g.title}</p>
                    <p className="text-[11px] capitalize" style={{ color: 'var(--color-text-secondary)' }}>{g.category.replace('-', ' ')} · {g.timeframe}</p>
                  </div>
                  <ProgressRing pct={pct} size={48} stroke={5}>
                    <span className="text-[10px] font-[var(--font-mono)]">{Math.round(pct)}%</span>
                  </ProgressRing>
                </div>
                <p className="text-[11px] mb-3" style={{ color: daysLeft < 0 ? 'var(--color-danger)' : 'var(--color-text-secondary)' }}>
                  {daysLeft < 0 ? 'Overdue' : `${daysLeft} days left`} · {g.currentValue}/{g.targetValue} {g.unit}
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => bump(g, -1)}>-1</Button>
                    <Button size="sm" variant="secondary" onClick={() => bump(g, 1)}>+1</Button>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditing(g); setFormOpen(true) }} className="p-1.5 rounded-lg hover:bg-[var(--color-hover)]"><Pencil className="h-3.5 w-3.5" style={{ color: 'var(--color-text-secondary)' }} /></button>
                    <button onClick={() => confirmDelete(g)} className="p-1.5 rounded-lg hover:bg-[var(--color-hover)]"><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} /></button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <GoalFormModal open={formOpen} onClose={() => setFormOpen(false)} goal={editing} />
    </div>
  )
}
