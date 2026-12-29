import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Plus, Pin, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { dayKey } from '@/lib/utils/dates'
import { isHabitDueOn } from '@/lib/actions/habitActions'
import { calendarNotesInRange, toggleCalendarNotePin, deleteCalendarNote } from '@/lib/actions/calendarNoteActions'
import { useUiStore } from '@/lib/stores/uiStore'
import { CalendarNoteFormModal } from './CalendarNoteFormModal'
import { CalendarNoteDetailModal } from './CalendarNoteDetailModal'
import type { CalendarNote } from '@/lib/db/types'
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, format, isSameMonth, isSameDay, addMonths,
} from 'date-fns'

const NOTES_PER_CELL = 3

export default function CalendarPage() {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const requestConfirm = useUiStore((s) => s.requestConfirm)
  const [month, setMonth] = useState(new Date())
  const [selected, setSelected] = useState(new Date())
  const [formDate, setFormDate] = useState<string | null>(null)
  const [editingNote, setEditingNote] = useState<CalendarNote | undefined>(undefined)
  const [viewingNote, setViewingNote] = useState<CalendarNote | null>(null)

  const tasks = useLiveQuery(() => (userId ? db.tasks.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const habits = useLiveQuery(() => (userId ? db.habits.where('userId').equals(userId).and((h) => !h.archived).toArray() : []), [userId]) ?? []
  const habitCompletions = useLiveQuery(() => (userId ? db.habitCompletions.where('userId').equals(userId).toArray() : []), [userId]) ?? []

  const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
  const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd })
  const gridStartKey = dayKey(gridStart)
  const gridEndKey = dayKey(gridEnd)

  // Range-scoped: only the currently visible weeks are fetched, not the user's entire
  // note history (see calendarNoteActions.calendarNotesInRange).
  const calendarNotes = useLiveQuery(
    () => (userId ? calendarNotesInRange(userId, gridStartKey, gridEndKey) : []),
    [userId, gridStartKey, gridEndKey],
  ) ?? []

  const tasksByDay = useMemo(() => {
    const map = new Map<string, number>()
    tasks.forEach((t) => {
      const k = t.scheduledDate ?? t.dueDate
      if (k) map.set(k, (map.get(k) ?? 0) + 1)
    })
    return map
  }, [tasks])

  const habitsByDay = useMemo(() => {
    const map = new Map<string, number>()
    habitCompletions.forEach((c) => map.set(c.date, (map.get(c.date) ?? 0) + 1))
    return map
  }, [habitCompletions])

  const notesByDay = useMemo(() => {
    const map = new Map<string, CalendarNote[]>()
    // My Week "weekly notes" (scope 'week') aren't tied to a single day, so they
    // never surface in a Calendar day cell — only in My Week's Weekly Notes section.
    calendarNotes.filter((n) => n.scope !== 'week').forEach((n) => {
      const list = map.get(n.date) ?? []
      list.push(n)
      map.set(n.date, list)
    })
    for (const list of map.values()) list.sort((a, b) => Number(b.pinned) - Number(a.pinned))
    return map
  }, [calendarNotes])

  const selectedKey = dayKey(selected)
  const selectedTasks = tasks.filter((t) => t.scheduledDate === selectedKey || t.dueDate === selectedKey)
  const selectedHabits = habits.filter((h) => isHabitDueOn(h, selected))
  const selectedNotes = (notesByDay.get(selectedKey) ?? [])

  function openAddNote(date: string) {
    setEditingNote(undefined)
    setFormDate(date)
  }

  function openEditNote(note: CalendarNote) {
    setViewingNote(null)
    setEditingNote(note)
    setFormDate(note.date)
  }

  function closeForm() {
    setFormDate(null)
    setEditingNote(undefined)
  }

  function confirmDeleteNote(note: CalendarNote) {
    requestConfirm({
      title: 'Delete this note?',
      description: `"${note.title}" will be permanently removed.`,
      danger: true,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteCalendarNote(note.id)
        pushToast({ message: 'Note deleted', variant: 'success' })
      },
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Calendar</h2>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setMonth((m) => addMonths(m, -1))}><ChevronLeft className="h-4 w-4" /></Button>
          <p className="text-[14px] min-w-[120px] text-center" style={{ fontFamily: 'var(--font-display)' }}>{format(month, 'MMMM yyyy')}</p>
          <Button variant="secondary" size="sm" onClick={() => setMonth((m) => addMonths(m, 1))}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
        <Card className="!p-3">
          <div className="grid grid-cols-7 text-center text-[11px] mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const key = dayKey(d)
              const taskCount = tasksByDay.get(key) ?? 0
              const habitCount = habitsByDay.get(key) ?? 0
              const dayNotes = notesByDay.get(key) ?? []
              const inMonth = isSameMonth(d, month)
              const isSelected = isSameDay(d, selected)
              const isToday = isSameDay(d, new Date())
              return (
                <div
                  key={key}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelected(d)}
                  onDoubleClick={() => { setSelected(d); openAddNote(key) }}
                  onKeyDown={(e) => { if (e.key === 'Enter') setSelected(d) }}
                  className="min-h-[88px] rounded-lg flex flex-col gap-0.5 p-1 text-[12px] cursor-pointer"
                  style={{
                    background: isSelected ? 'var(--color-primary)' : isToday ? 'var(--color-hover)' : 'transparent',
                    color: isSelected ? 'var(--color-bg)' : inMonth ? 'var(--color-text)' : 'var(--color-text-secondary)',
                    opacity: inMonth ? 1 : 0.4,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span>{format(d, 'd')}</span>
                    <span className="flex gap-0.5">
                      {taskCount > 0 && <span className="h-1 w-1 rounded-full" style={{ background: isSelected ? 'var(--color-bg)' : 'var(--color-secondary)' }} title={`${taskCount} task(s)`} />}
                      {habitCount > 0 && <span className="h-1 w-1 rounded-full" style={{ background: isSelected ? 'var(--color-bg)' : 'var(--color-success)' }} title={`${habitCount} habit(s) logged`} />}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 overflow-hidden">
                    {dayNotes.slice(0, NOTES_PER_CELL).map((n) => (
                      <button
                        key={n.id}
                        onClick={(e) => { e.stopPropagation(); setViewingNote(n) }}
                        className="text-left truncate rounded px-1 text-[10px] leading-[14px]"
                        style={{ background: isSelected ? 'color-mix(in srgb, var(--color-bg) 70%, transparent)' : `color-mix(in srgb, ${n.color} 25%, transparent)`, color: isSelected ? 'var(--color-bg)' : 'var(--color-text)' }}
                        title={n.title}
                      >
                        {n.title}
                      </button>
                    ))}
                    {dayNotes.length > NOTES_PER_CELL && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setSelected(d) }}
                        className="text-left text-[10px] px-1"
                        style={{ color: isSelected ? 'var(--color-bg)' : 'var(--color-text-secondary)' }}
                      >
                        +{dayNotes.length - NOTES_PER_CELL} more
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="!p-4">
            <p className="text-[13.5px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>{format(selected, 'EEEE, d MMMM')}</p>

            <p className="text-[11px] uppercase tracking-wide mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Tasks</p>
            {selectedTasks.length === 0 ? (
              <p className="text-[12.5px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>Nothing scheduled.</p>
            ) : (
              <div className="space-y-1.5 mb-3">
                {selectedTasks.map((t) => (
                  <div key={t.id} className="text-[12.5px] flex items-center gap-2">
                    <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${t.completed ? 'opacity-40' : ''}`} style={{ background: 'var(--color-secondary)' }} />
                    <span className={`truncate ${t.completed ? 'line-through opacity-50' : ''}`}>{t.title}</span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-[11px] uppercase tracking-wide mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Habits</p>
            {selectedHabits.length === 0 ? (
              <p className="text-[12.5px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>None scheduled.</p>
            ) : (
              <div className="space-y-1.5 mb-3">
                {selectedHabits.map((h) => {
                  const done = habitCompletions.some((c) => c.habitId === h.id && c.date === selectedKey)
                  return (
                    <div key={h.id} className="text-[12.5px] flex items-center gap-2">
                      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${done ? '' : 'opacity-40'}`} style={{ background: h.color }} />
                      <span className={`truncate ${done ? 'line-through opacity-50' : ''}`}>{h.name}</span>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="flex items-center justify-between mb-1.5">
              <p className="text-[11px] uppercase tracking-wide" style={{ color: 'var(--color-text-secondary)' }}>Notes</p>
              <button onClick={() => openAddNote(selectedKey)} className="text-[11px] inline-flex items-center gap-1" style={{ color: 'var(--color-primary)' }}>
                <Plus className="h-3 w-3" /> Add Note
              </button>
            </div>
            {selectedNotes.length === 0 ? (
              <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>No notes for this day.</p>
            ) : (
              <div className="space-y-1.5">
                {selectedNotes.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => setViewingNote(n)}
                    className="rounded-lg px-2.5 py-2 cursor-pointer flex items-start gap-2"
                    style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}
                  >
                    <span className="h-2 w-2 rounded-full shrink-0 mt-1" style={{ background: n.color }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-[12.5px] truncate">{n.title}</p>
                      {n.time && <p className="text-[10.5px]" style={{ color: 'var(--color-text-secondary)' }}>{n.time}</p>}
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); toggleCalendarNotePin(n) }} className="shrink-0 p-0.5">
                      <Pin className="h-3.5 w-3.5" style={{ color: n.pinned ? 'var(--color-secondary)' : 'var(--color-text-secondary)' }} />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); confirmDeleteNote(n) }} className="shrink-0 p-0.5">
                      <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {formDate && (
        <CalendarNoteFormModal open={!!formDate} onClose={closeForm} date={formDate} note={editingNote} />
      )}
      <CalendarNoteDetailModal note={viewingNote} onClose={() => setViewingNote(null)} onEdit={openEditNote} />
    </div>
  )
}
