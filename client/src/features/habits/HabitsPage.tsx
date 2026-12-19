import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Check, Pencil, Archive, Trash2, ArchiveRestore } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { PlantSvg } from '@/features/garden/PlantSvg'
import { growthStageForCount } from '@/features/garden/gardenLogic'
import { HabitFormModal } from './HabitFormModal'
import { HabitDetailModal } from './HabitDetailModal'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { toggleHabitCompletion, isHabitDueOn, archiveHabit, deleteHabit } from '@/lib/actions/habitActions'
import { todayKey } from '@/lib/utils/dates'
import type { Habit } from '@/lib/db/types'
import { Sprout } from 'lucide-react'

export default function HabitsPage() {
  const userId = useCurrentUserId()
  const [showArchived, setShowArchived] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Habit | undefined>(undefined)
  const [detail, setDetail] = useState<Habit | null>(null)
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const pushToast = useUiStore((s) => s.pushToast)
  const requestConfirm = useUiStore((s) => s.requestConfirm)

  const today = todayKey()
  const habits = useLiveQuery(
    () => (userId ? db.habits.where('userId').equals(userId).and((h) => h.archived === showArchived).sortBy('sortOrder') : []),
    [userId, showArchived],
  ) ?? []
  const completions = useLiveQuery(() => (userId ? db.habitCompletions.where({ userId, date: today }).toArray() : []), [userId, today]) ?? []
  const allCompletions = useLiveQuery(() => (userId ? db.habitCompletions.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const completedIds = new Set(completions.map((c) => c.habitId))

  async function handleToggle(habit: Habit) {
    const result = await toggleHabitCompletion(habit)
    if (result.xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: result.xpAwarded } })
    if (result.allHabitsBonus > 0) {
      pushCelebration({ kind: 'confetti' })
      pushToast({ message: 'All daily habits complete! +50 XP', variant: 'xp' })
    }
  }

  function confirmDelete(habit: Habit) {
    requestConfirm({
      title: 'Delete this habit?',
      description: `"${habit.name}" and all its history will be permanently removed. This cannot be undone.`,
      danger: true,
      confirmLabel: 'Delete',
      onConfirm: () => deleteHabit(habit.id),
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Habits</h2>
          <p className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>
            {completedIds.size} of {habits.filter((h) => isHabitDueOn(h, new Date())).length} due today
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setShowArchived((s) => !s)}>
            {showArchived ? 'Show active' : 'Show archived'}
          </Button>
          <Button size="sm" onClick={() => { setEditing(undefined); setFormOpen(true) }}>
            <Plus className="h-4 w-4" /> New habit
          </Button>
        </div>
      </div>

      {habits.length === 0 ? (
        <Card>
          <EmptyState icon={Sprout} title={showArchived ? 'No archived habits' : 'No habits yet'} description="Create a habit to start growing your garden." action={<Button size="sm" onClick={() => setFormOpen(true)}>Create a habit</Button>} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {habits.map((h) => {
            const count = allCompletions.filter((c) => c.habitId === h.id).length
            const stage = growthStageForCount(count)
            const done = completedIds.has(h.id)
            return (
              <Card key={h.id} className="!p-4 flex flex-col">
                <div className="flex items-start justify-between mb-2">
                  <button onClick={() => setDetail(h)} className="flex items-center gap-2.5 text-left min-w-0">
                    <PlantSvg type={h.plantType} stage={stage} height={54} />
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium truncate">{h.name}</p>
                      <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>{h.category} · {h.frequency}</p>
                    </div>
                  </button>
                </div>
                <div className="flex items-center justify-between mt-auto pt-2">
                  <div className="flex items-center gap-1">
                    <button onClick={() => { setEditing(h); setFormOpen(true) }} className="p-1.5 rounded-lg hover:bg-[var(--color-hover)]" aria-label="Edit">
                      <Pencil className="h-3.5 w-3.5" style={{ color: 'var(--color-text-secondary)' }} />
                    </button>
                    <button
                      onClick={() => archiveHabit(h.id, !showArchived)}
                      className="p-1.5 rounded-lg hover:bg-[var(--color-hover)]"
                      aria-label={showArchived ? 'Restore' : 'Archive'}
                    >
                      {showArchived ? <ArchiveRestore className="h-3.5 w-3.5" style={{ color: 'var(--color-text-secondary)' }} /> : <Archive className="h-3.5 w-3.5" style={{ color: 'var(--color-text-secondary)' }} />}
                    </button>
                    <button onClick={() => confirmDelete(h)} className="p-1.5 rounded-lg hover:bg-[var(--color-hover)]" aria-label="Delete">
                      <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} />
                    </button>
                  </div>
                  {!showArchived && (
                    <button
                      onClick={() => handleToggle(h)}
                      className="h-8 w-8 rounded-full grid place-items-center transition-transform active:scale-90"
                      style={{ background: done ? h.color : 'var(--color-hover)', border: `2px solid ${done ? h.color : 'var(--color-border)'}` }}
                      aria-label="Toggle complete"
                    >
                      {done && <Check className="h-4 w-4" style={{ color: 'var(--color-bg)' }} />}
                    </button>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <HabitFormModal open={formOpen} onClose={() => setFormOpen(false)} habit={editing} />
      <HabitDetailModal habit={detail} onClose={() => setDetail(null)} />
    </div>
  )
}
