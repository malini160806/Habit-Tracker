import { useLiveQuery } from 'dexie-react-hooks'
import { Sprout, Check } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { isHabitDueOn, toggleHabitCompletion } from '@/lib/actions/habitActions'
import { todayKey } from '@/lib/utils/dates'
import { Link } from 'react-router-dom'

export function HabitsWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const pushToast = useUiStore((s) => s.pushToast)

  const habits = useLiveQuery(
    () => (userId ? db.habits.where('userId').equals(userId).and((h) => !h.archived).sortBy('sortOrder') : []),
    [userId],
  ) ?? []

  const completions = useLiveQuery(
    () => (userId ? db.habitCompletions.where({ userId, date: today }).toArray() : []),
    [userId, today],
  ) ?? []
  const completedIds = new Set(completions.map((c) => c.habitId))

  const dueToday = habits.filter((h) => isHabitDueOn(h, new Date()))

  async function handleToggle(habitId: string) {
    const habit = habits.find((h) => h.id === habitId)
    if (!habit) return
    const result = await toggleHabitCompletion(habit)
    if (result.xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: result.xpAwarded } })
    if (result.allHabitsBonus > 0) {
      pushCelebration({ kind: 'confetti' })
      pushToast({ message: 'All daily habits complete! +50 XP', variant: 'xp' })
    }
  }

  return (
    <WidgetCard
      title="Habit tracker"
      icon={Sprout}
      action={<span className="text-[11px] font-[var(--font-mono)]" style={{ color: 'var(--color-text-secondary)' }}>{completedIds.size}/{dueToday.length}</span>}
    >
      {dueToday.length === 0 ? (
        <EmptyState icon={Sprout} title="No habits yet" description="Plant your first habit to grow your garden." action={<Link to="/habits" className="text-[12px]" style={{ color: 'var(--color-primary)' }}>Create a habit →</Link>} />
      ) : (
        <div className="space-y-1.5 max-h-[180px] overflow-y-auto">
          {dueToday.map((h) => {
            const done = completedIds.has(h.id)
            return (
              <button key={h.id} onClick={() => handleToggle(h.id)} className="flex items-center gap-2.5 w-full text-left rounded-lg px-1.5 py-1.5 hover:bg-[var(--color-hover)]">
                <span className="h-[18px] w-[18px] rounded-full grid place-items-center shrink-0" style={{ background: done ? h.color : 'var(--color-hover)' }}>
                  {done && <Check className="h-2.5 w-2.5" style={{ color: 'var(--color-bg)' }} />}
                </span>
                <span className={`text-[12.5px] truncate ${done ? 'opacity-70' : ''}`}>{h.name}</span>
              </button>
            )
          })}
        </div>
      )}
    </WidgetCard>
  )
}
