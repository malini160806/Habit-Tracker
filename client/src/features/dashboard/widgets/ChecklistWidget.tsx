import { useLiveQuery } from 'dexie-react-hooks'
import { ListChecks, Check } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { toggleTaskCompletion } from '@/lib/actions/taskActions'
import { todayKey } from '@/lib/utils/dates'

export function ChecklistWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const pushCelebration = useUiStore((s) => s.pushCelebration)

  const tasks = useLiveQuery(
    () => (userId ? db.tasks.where('userId').equals(userId).and((t) => t.scheduledDate === today).sortBy('sortOrder') : []),
    [userId, today],
  ) ?? []

  async function handleToggle(id: string) {
    const task = await db.tasks.get(id)
    if (!task) return
    const { xpAwarded } = await toggleTaskCompletion(task)
    if (xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
  }

  const done = tasks.filter((t) => t.completed).length

  return (
    <WidgetCard
      title="Daily checklist"
      icon={ListChecks}
      action={<span className="text-[11px] font-[var(--font-mono)]" style={{ color: 'var(--color-text-secondary)' }}>{done}/{tasks.length}</span>}
    >
      {tasks.length === 0 ? (
        <EmptyState icon={ListChecks} title="Nothing scheduled" description="Add a task to see it here." />
      ) : (
        <div className="space-y-1.5 max-h-[180px] overflow-y-auto">
          {tasks.map((t) => (
            <button key={t.id} onClick={() => handleToggle(t.id)} className="flex items-center gap-2.5 w-full text-left rounded-lg px-1.5 py-1.5 hover:bg-[var(--color-hover)]">
              <span
                className="h-[18px] w-[18px] rounded-md border-2 grid place-items-center shrink-0"
                style={{ borderColor: t.completed ? 'var(--color-success)' : 'var(--color-border)', background: t.completed ? 'var(--color-success)' : 'transparent' }}
              >
                {t.completed && <Check className="h-2.5 w-2.5" style={{ color: 'var(--color-bg)' }} />}
              </span>
              <span className={`text-[12.5px] truncate ${t.completed ? 'line-through opacity-60' : ''}`}>{t.title}</span>
            </button>
          ))}
        </div>
      )}
    </WidgetCard>
  )
}
