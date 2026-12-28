import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Check, Trash2, LayoutGrid, List as ListIcon, Clock, CornerUpLeft } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { TaskFormModal } from './TaskFormModal'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { toggleTaskCompletion, deleteTask, updateTask } from '@/lib/actions/taskActions'
import { todayKey, dayKey, daysBetween } from '@/lib/utils/dates'
import type { Task } from '@/lib/db/types'
import { ListChecks } from 'lucide-react'

type Filter = 'today' | 'upcoming' | 'overdue' | 'incomplete' | 'completed' | 'inbox'

const PRIORITY_COLOR: Record<Task['priority'], string> = {
  low: 'var(--color-text-secondary)', medium: 'var(--color-blue)', high: 'var(--color-secondary)', urgent: 'var(--color-danger)',
}

const INCOMPLETE_NO_DATE_HOURS = 24

/** A task is "incomplete" once its own scheduled day (or deadline) has passed
 * without being completed, or — for tasks with no scheduled date at all — once
 * it has sat unfinished for 24 hours since creation. This is a pure read-time
 * filter over the existing record (nothing is written or deleted), so the same
 * task can also appear under Overdue/Today without being duplicated in storage. */
function isIncomplete(t: Task, today: string): boolean {
  if (t.completed) return false
  if (t.scheduledDate && t.scheduledDate < today) return true
  if (t.dueDate && t.dueDate < today) return true
  if (!t.scheduledDate) {
    const hoursSinceCreated = (Date.now() - new Date(t.createdAt).getTime()) / 3_600_000
    return hoursSinceCreated >= INCOMPLETE_NO_DATE_HOURS
  }
  return false
}

/** The date that actually made a task incomplete — mirrors isIncomplete's own
 * branches so "N days pending" always reflects the reason the task landed in
 * this tab, not an unrelated future due date. */
function originDateKey(t: Task, today: string): string {
  if (t.scheduledDate && t.scheduledDate < today) return t.scheduledDate
  if (t.dueDate && t.dueDate < today) return t.dueDate
  return dayKey(new Date(t.createdAt))
}

export default function TasksPage() {
  const userId = useCurrentUserId()
  const [filter, setFilter] = useState<Filter>('today')
  const [view, setView] = useState<'list' | 'kanban'>('list')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Task | undefined>(undefined)
  const [dragId, setDragId] = useState<string | null>(null)
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const requestConfirm = useUiStore((s) => s.requestConfirm)
  const pushToast = useUiStore((s) => s.pushToast)

  const today = todayKey()
  const allTasks = useLiveQuery(() => (userId ? db.tasks.where('userId').equals(userId).sortBy('sortOrder') : []), [userId]) ?? []

  const incompleteCount = useMemo(() => allTasks.filter((t) => isIncomplete(t, today)).length, [allTasks, today])

  const filtered = useMemo(() => {
    switch (filter) {
      case 'today': return allTasks.filter((t) => t.scheduledDate === today && !t.completed)
      case 'upcoming': return allTasks.filter((t) => !t.completed && t.scheduledDate && t.scheduledDate > today)
      case 'overdue': return allTasks.filter((t) => !t.completed && t.dueDate && t.dueDate < today)
      case 'incomplete': return allTasks.filter((t) => isIncomplete(t, today))
      case 'completed': return allTasks.filter((t) => t.completed)
      case 'inbox': return allTasks.filter((t) => t.status === 'inbox' && !t.completed)
    }
  }, [allTasks, filter, today])

  function moveToToday(task: Task) {
    updateTask(task.id, { scheduledDate: today, status: 'today' })
    pushToast({ message: `"${task.title}" moved to Today`, variant: 'success' })
  }

  async function handleToggle(task: Task) {
    const { xpAwarded } = await toggleTaskCompletion(task)
    if (xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
  }

  function confirmDelete(task: Task) {
    requestConfirm({
      title: 'Delete this task?',
      description: `"${task.title}" will be permanently removed.`,
      danger: true,
      confirmLabel: 'Delete',
      onConfirm: () => deleteTask(task.id),
    })
  }

  const KANBAN_COLS: { status: Task['status']; label: string }[] = [
    { status: 'inbox', label: 'Inbox' }, { status: 'today', label: 'Today' }, { status: 'upcoming', label: 'Upcoming' }, { status: 'done', label: 'Done' },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Tasks</h2>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border overflow-hidden" style={{ borderColor: 'var(--color-border)' }}>
            <button onClick={() => setView('list')} className="p-2" style={{ background: view === 'list' ? 'var(--color-hover)' : 'transparent' }}><ListIcon className="h-4 w-4" /></button>
            <button onClick={() => setView('kanban')} className="p-2" style={{ background: view === 'kanban' ? 'var(--color-hover)' : 'transparent' }}><LayoutGrid className="h-4 w-4" /></button>
          </div>
          <Button size="sm" onClick={() => { setEditing(undefined); setFormOpen(true) }}><Plus className="h-4 w-4" /> New task</Button>
        </div>
      </div>

      {view === 'list' ? (
        <>
          <div className="flex gap-1.5 flex-wrap">
            {(['today', 'upcoming', 'overdue', 'incomplete', 'completed', 'inbox'] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className="px-3 py-1.5 rounded-full text-[12.5px] capitalize inline-flex items-center gap-1.5"
                style={{ background: filter === f ? 'var(--color-primary)' : 'var(--color-hover)', color: filter === f ? 'var(--color-bg)' : 'var(--color-text)' }}
              >
                {f}
                {f === 'incomplete' && incompleteCount > 0 && (
                  <span
                    className="px-1.5 rounded-full text-[10.5px] font-[var(--font-mono)]"
                    style={{ background: filter === f ? 'var(--color-bg)' : 'var(--color-danger)', color: filter === f ? 'var(--color-primary)' : '#fff' }}
                  >
                    {incompleteCount}
                  </span>
                )}
              </button>
            ))}
          </div>
          {filtered && filtered.length === 0 ? (
            <Card><EmptyState icon={ListChecks} title="Nothing here" description="You're all caught up." /></Card>
          ) : (
            <div className="space-y-2">
              {filtered?.map((t) => (
                <Card key={t.id} className="!p-3.5 flex items-center gap-3">
                  <button onClick={() => handleToggle(t)} className="h-5 w-5 rounded-full border-2 grid place-items-center shrink-0" style={{ borderColor: t.completed ? 'var(--color-success)' : 'var(--color-border)', background: t.completed ? 'var(--color-success)' : 'transparent' }}>
                    {t.completed && <Check className="h-3 w-3" style={{ color: 'var(--color-bg)' }} />}
                  </button>
                  <button onClick={() => { setEditing(t); setFormOpen(true) }} className="flex-1 min-w-0 text-left">
                    <p className={`text-[13.5px] truncate ${t.completed ? 'line-through opacity-60' : ''}`}>{t.title}</p>
                    {filter === 'incomplete' ? (
                      <p className="text-[11px] flex items-center gap-1" style={{ color: 'var(--color-text-secondary)' }}>
                        <Clock className="h-3 w-3 shrink-0" />
                        {originDateKey(t, today)} · {Math.max(1, daysBetween(originDateKey(t, today), today))} day{Math.max(1, daysBetween(originDateKey(t, today), today)) === 1 ? '' : 's'} pending
                      </p>
                    ) : (t.dueDate || t.category) && (
                      <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>{t.category}{t.category && t.dueDate ? ' · ' : ''}{t.dueDate ? `Due ${t.dueDate}` : ''}</p>
                    )}
                  </button>
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ background: PRIORITY_COLOR[t.priority] }} title={t.priority} />
                  {filter === 'incomplete' && (
                    <button onClick={() => moveToToday(t)} title="Move to Today" className="p-1.5 rounded-lg hover:bg-[var(--color-hover)] shrink-0">
                      <CornerUpLeft className="h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
                    </button>
                  )}
                  <button onClick={() => confirmDelete(t)} className="p-1.5 rounded-lg hover:bg-[var(--color-hover)] shrink-0">
                    <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} />
                  </button>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {KANBAN_COLS.map((col) => (
            <div
              key={col.status}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { if (dragId) { updateTask(dragId, { status: col.status }); setDragId(null) } }}
              className="rounded-2xl border p-2.5 min-h-[200px]"
              style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}
            >
              <p className="text-[11.5px] uppercase tracking-wide font-medium mb-2 px-1" style={{ color: 'var(--color-text-secondary)' }}>{col.label}</p>
              <div className="space-y-1.5">
                {allTasks.filter((t) => t.status === col.status).map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={() => setDragId(t.id)}
                    onClick={() => { setEditing(t); setFormOpen(true) }}
                    className="rounded-lg px-2.5 py-2 text-[12.5px] cursor-grab"
                    style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)' }}
                  >
                    {t.title}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <TaskFormModal open={formOpen} onClose={() => setFormOpen(false)} task={editing} />
    </div>
  )
}
