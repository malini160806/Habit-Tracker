import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, ChevronLeft, ChevronRight, ListTodo, Pin, Plus, StickyNote } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useCurrentUserId, useSettings } from '@/lib/hooks/useCurrentUser'
import { db } from '@/lib/db/db'
import { weekDays, dayKey } from '@/lib/utils/dates'
import { toggleTaskCompletion, updateTask } from '@/lib/actions/taskActions'
import { calendarNotesInRange, moveCalendarNoteToDate } from '@/lib/actions/calendarNoteActions'
import { useUiStore } from '@/lib/stores/uiStore'
import { TaskFormModal } from '@/features/tasks/TaskFormModal'
import { CalendarNoteFormModal } from './CalendarNoteFormModal'
import { CalendarNoteDetailModal } from './CalendarNoteDetailModal'
import type { CalendarNote, Task } from '@/lib/db/types'
import { addWeeks, format } from 'date-fns'

type DragItem = { kind: 'task' | 'note'; id: string }

/** Small "+" menu anchored under a day card's add button — Add Task / Add Note. */
function AddMenu({ onAddTask, onAddNote, onClose }: { onAddTask: () => void; onAddNote: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [onClose])

  return (
    <div
      ref={ref}
      className="absolute right-0 top-6 z-20 w-36 rounded-lg border py-1 shadow-lg"
      style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
    >
      <button
        onClick={onAddTask}
        className="w-full flex items-center gap-2 px-3 py-1.5 text-[12.5px] hover:bg-[var(--color-hover)]"
      >
        <ListTodo className="h-3.5 w-3.5" /> Add Task
      </button>
      <button
        onClick={onAddNote}
        className="w-full flex items-center gap-2 px-3 py-1.5 text-[12.5px] hover:bg-[var(--color-hover)]"
      >
        <StickyNote className="h-3.5 w-3.5" /> Add Note
      </button>
    </div>
  )
}

export default function WeekPage() {
  const userId = useCurrentUserId()
  const settings = useSettings()
  const pushCelebration = useUiStore((s) => s.pushCelebration)

  const [weekOffset, setWeekOffset] = useState(0)
  const [dragItem, setDragItem] = useState<DragItem | null>(null)
  const [menuOpenFor, setMenuOpenFor] = useState<string | null>(null)
  const [taskForm, setTaskForm] = useState<{ open: boolean; date?: string; task?: Task }>({ open: false })
  const [noteForm, setNoteForm] = useState<{ open: boolean; date: string; note?: CalendarNote; scope: 'day' | 'week' }>({ open: false, date: '', scope: 'day' })
  const [viewingNote, setViewingNote] = useState<CalendarNote | null>(null)

  const anchor = addWeeks(new Date(), weekOffset)
  const days = weekDays(settings?.startOfWeek ?? 1, anchor)
  const dayKeys = days.map(dayKey)
  const weekStartKey = dayKeys[0]
  const weekEndKey = dayKeys[6]

  const tasks = useLiveQuery(
    () => (userId ? db.tasks.where('userId').equals(userId).and((t) => !!t.scheduledDate && dayKeys.includes(t.scheduledDate)).toArray() : []),
    [userId, dayKeys.join(',')],
  ) ?? []

  // Same [userId+date] range query the Calendar module uses — a day note created
  // here is the exact same row Calendar reads, so the two views can never drift
  // or duplicate. A "weekly note" (scope 'week') stores the week's Monday as its
  // `date`, so it naturally falls inside this same range query too.
  const calendarNotes = useLiveQuery(
    () => (userId ? calendarNotesInRange(userId, weekStartKey, weekEndKey) : []),
    [userId, weekStartKey, weekEndKey],
  ) ?? []

  const dayNotes = calendarNotes.filter((n) => n.scope !== 'week')
  const weeklyNotes = calendarNotes
    .filter((n) => n.scope === 'week')
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.title.localeCompare(b.title))

  // Progress only ever reflects completable items (tasks); personal notes never
  // factor into it, by construction — they simply aren't part of this count.
  const totalDone = tasks.filter((t) => t.completed).length
  const progress = tasks.length ? Math.round((totalDone / tasks.length) * 100) : 0

  async function handleToggleTask(id: string) {
    const task = await db.tasks.get(id)
    if (!task) return
    const { xpAwarded } = await toggleTaskCompletion(task)
    if (xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
  }

  async function handleDrop(targetKey: string) {
    if (!dragItem) return
    if (dragItem.kind === 'task') {
      await updateTask(dragItem.id, { scheduledDate: targetKey })
    } else {
      const note = await db.calendarNotes.get(dragItem.id)
      if (note) await moveCalendarNoteToDate(note, targetKey)
    }
    setDragItem(null)
  }

  function openEditNote(note: CalendarNote) {
    setViewingNote(null)
    setNoteForm({ open: true, date: note.date, note, scope: note.scope ?? 'day' })
  }

  const weekLabel = `${format(days[0], 'd MMM')} – ${format(days[6], 'd MMM yyyy')}`

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>My Week</h2>
          <p className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>{weekLabel}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Button variant="secondary" size="sm" onClick={() => setWeekOffset((w) => w - 1)} aria-label="Previous week">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setWeekOffset(0)} disabled={weekOffset === 0}>This Week</Button>
            <Button variant="secondary" size="sm" onClick={() => setWeekOffset((w) => w + 1)} aria-label="Next week">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="text-right">
            <p className="text-[18px] font-[var(--font-mono)]" style={{ color: 'var(--color-success)' }}>{progress}%</p>
            <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>weekly progress</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
        {days.map((d) => {
          const key = dayKey(d)
          const dayTasks = tasks.filter((t) => t.scheduledDate === key).sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''))
          const notesForDay = dayNotes.filter((n) => n.date === key).sort((a, b) => Number(b.pinned) - Number(a.pinned) || (a.time ?? '').localeCompare(b.time ?? ''))
          const isToday = key === dayKey(new Date())
          return (
            <div
              key={key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(key)}
              className="relative rounded-2xl border p-2.5 min-h-[220px] flex flex-col transition-colors"
              style={{ borderColor: isToday ? 'var(--color-primary)' : 'var(--color-border)', background: 'var(--color-bg-secondary)' }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-wide mb-0.5" style={{ color: isToday ? 'var(--color-primary)' : 'var(--color-text-secondary)' }}>{format(d, 'EEE')}</p>
                  <p className="text-[15px] mb-2" style={{ fontFamily: 'var(--font-display)' }}>{format(d, 'd')}</p>
                </div>
                <button
                  onClick={() => setMenuOpenFor((m) => (m === key ? null : key))}
                  className="h-5 w-5 rounded-md grid place-items-center shrink-0 hover:bg-[var(--color-hover)]"
                  style={{ color: 'var(--color-text-secondary)' }}
                  aria-label="Add to this day"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                {menuOpenFor === key && (
                  <AddMenu
                    onClose={() => setMenuOpenFor(null)}
                    onAddTask={() => { setMenuOpenFor(null); setTaskForm({ open: true, date: key, task: undefined }) }}
                    onAddNote={() => { setMenuOpenFor(null); setNoteForm({ open: true, date: key, note: undefined, scope: 'day' }) }}
                  />
                )}
              </div>

              <div className="space-y-1.5 overflow-y-auto flex-1 max-h-[320px] pr-0.5">
                {dayTasks.map((t) => (
                  <div
                    key={`task-${t.id}`}
                    draggable
                    onDragStart={() => setDragItem({ kind: 'task', id: t.id })}
                    className="rounded-lg px-2 py-1.5 text-[11.5px] cursor-grab flex items-start gap-1.5 hover:shadow-sm transition-shadow"
                    style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)' }}
                  >
                    <button onClick={() => handleToggleTask(t.id)} className="h-3.5 w-3.5 rounded-full border grid place-items-center shrink-0 mt-0.5" style={{ borderColor: t.completed ? 'var(--color-success)' : 'var(--color-border)', background: t.completed ? 'var(--color-success)' : 'transparent' }}>
                      {t.completed && <Check className="h-2 w-2" style={{ color: 'var(--color-bg)' }} />}
                    </button>
                    <span className={t.completed ? 'line-through opacity-60' : ''}>
                      {t.startTime && <span style={{ color: 'var(--color-text-secondary)' }}>{t.startTime} · </span>}
                      {t.title}
                    </span>
                  </div>
                ))}

                {notesForDay.map((n) => (
                  <div
                    key={`note-${n.id}`}
                    draggable
                    onDragStart={() => setDragItem({ kind: 'note', id: n.id })}
                    onClick={() => setViewingNote(n)}
                    className="rounded-lg px-2 py-1.5 text-[11.5px] cursor-pointer flex items-start gap-1.5 hover:shadow-sm transition-shadow"
                    style={{ background: `color-mix(in srgb, ${n.color} 22%, var(--color-card))`, border: `1px solid color-mix(in srgb, ${n.color} 45%, var(--color-border))` }}
                  >
                    <StickyNote className="h-3 w-3 shrink-0 mt-0.5" style={{ color: n.color }} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1">
                        {n.pinned && <Pin className="h-2.5 w-2.5 shrink-0" style={{ color: 'var(--color-secondary)' }} />}
                        <span className="truncate font-medium">{n.title}</span>
                      </span>
                      {n.description && <span className="block truncate opacity-70">{n.description}</span>}
                    </span>
                  </div>
                ))}

                {dayTasks.length === 0 && notesForDay.length === 0 && (
                  <p className="text-[11px] pt-1" style={{ color: 'var(--color-text-secondary)' }}>Nothing yet</p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <Card className="!p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[13.5px]" style={{ fontFamily: 'var(--font-display)' }}>Weekly Notes</p>
          <button
            onClick={() => setNoteForm({ open: true, date: weekStartKey, note: undefined, scope: 'week' })}
            className="text-[11.5px] inline-flex items-center gap-1"
            style={{ color: 'var(--color-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" /> Add weekly note
          </button>
        </div>
        {weeklyNotes.length === 0 ? (
          <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>No general notes for this week yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {weeklyNotes.map((n) => (
              <div
                key={n.id}
                onClick={() => setViewingNote(n)}
                className="rounded-lg px-2.5 py-2 cursor-pointer flex items-start gap-2 hover:shadow-sm transition-shadow"
                style={{ background: `color-mix(in srgb, ${n.color} 16%, var(--color-bg-secondary))`, border: `1px solid color-mix(in srgb, ${n.color} 40%, var(--color-border))` }}
              >
                <StickyNote className="h-3.5 w-3.5 shrink-0 mt-0.5" style={{ color: n.color }} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium flex items-center gap-1 truncate">
                    {n.pinned && <Pin className="h-3 w-3 shrink-0" style={{ color: 'var(--color-secondary)' }} />}
                    <span className="truncate">{n.title}</span>
                  </p>
                  {n.description && <p className="text-[11.5px] truncate opacity-70">{n.description}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="!p-4">
        <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>
          Drag tasks or notes between days to reschedule them.
        </p>
      </Card>

      <TaskFormModal
        open={taskForm.open}
        onClose={() => setTaskForm({ open: false })}
        task={taskForm.task}
        defaultDate={taskForm.date}
      />
      {noteForm.open && (
        <CalendarNoteFormModal
          open={noteForm.open}
          onClose={() => setNoteForm({ open: false, date: '', scope: 'day' })}
          date={noteForm.date}
          note={noteForm.note}
          scope={noteForm.scope}
          weekLabel={weekLabel}
        />
      )}
      <CalendarNoteDetailModal note={viewingNote} onClose={() => setViewingNote(null)} onEdit={openEditNote} />
    </div>
  )
}
