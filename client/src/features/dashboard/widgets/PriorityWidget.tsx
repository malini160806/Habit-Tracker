import { useLiveQuery } from 'dexie-react-hooks'
import { Star, Check, Plus } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { toggleTaskCompletion } from '@/lib/actions/taskActions'
import { awardXp, XP_REWARDS } from '@/lib/xp'
import { todayKey } from '@/lib/utils/dates'

export function PriorityWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const pushCelebration = useUiStore((s) => s.pushCelebration)

  const priorities = useLiveQuery(
    () => (userId ? db.tasks.where('userId').equals(userId).and((t) => t.priorityForDate === today).toArray() : []),
    [userId, today],
  ) ?? []

  const candidates = useLiveQuery(
    () => (userId ? db.tasks.where('userId').equals(userId).and((t) => !t.completed && t.scheduledDate === today && !t.priorityForDate).toArray() : []),
    [userId, today],
  ) ?? []

  async function pin(taskId: string) {
    if (priorities.length >= 3) return
    await db.tasks.update(taskId, { priorityForDate: today })
  }

  async function handleToggle(taskId: string) {
    const task = await db.tasks.get(taskId)
    if (!task) return
    const { xpAwarded } = await toggleTaskCompletion(task)
    if (xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })

    const updated = await db.tasks.where('userId').equals(task.userId).and((t) => t.priorityForDate === today).toArray()
    if (updated.length === 3 && updated.every((t) => t.completed)) {
      const result = await awardXp(task.userId, XP_REWARDS.allDailyPriorities, 'All top priorities complete', 'all-priorities', `all-priorities:${task.userId}:${today}`)
      if (result.awarded) {
        pushCelebration({ kind: 'confetti' })
        pushCelebration({ kind: 'xp', payload: { amount: result.amount } })
      }
    }
  }

  return (
    <WidgetCard title="Today's top 3 priorities" icon={Star}>
      <div className="space-y-2">
        {priorities.map((t) => (
          <button key={t.id} onClick={() => handleToggle(t.id)} className="flex items-center gap-2.5 w-full text-left rounded-lg px-2 py-1.5 hover:bg-[var(--color-hover)]">
            <span
              className="h-5 w-5 rounded-full border-2 grid place-items-center shrink-0"
              style={{ borderColor: t.completed ? 'var(--color-success)' : 'var(--color-border)', background: t.completed ? 'var(--color-success)' : 'transparent' }}
            >
              {t.completed && <Check className="h-3 w-3" style={{ color: 'var(--color-bg)' }} />}
            </span>
            <span className={`text-[13px] truncate ${t.completed ? 'line-through opacity-60' : ''}`}>{t.title}</span>
          </button>
        ))}
        {priorities.length < 3 && candidates.length > 0 && (
          <div className="pt-1 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <p className="text-[10.5px] mt-2 mb-1" style={{ color: 'var(--color-text-secondary)' }}>Pin from today's tasks</p>
            {candidates.slice(0, 3 - priorities.length).map((t) => (
              <button key={t.id} onClick={() => pin(t.id)} className="flex items-center gap-2 w-full text-left rounded-lg px-2 py-1 hover:bg-[var(--color-hover)] text-[12px]">
                <Plus className="h-3 w-3" style={{ color: 'var(--color-text-secondary)' }} />
                <span className="truncate">{t.title}</span>
              </button>
            ))}
          </div>
        )}
        {priorities.length === 0 && candidates.length === 0 && (
          <p className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>Add tasks for today, then pin your top 3 here.</p>
        )}
      </div>
    </WidgetCard>
  )
}
