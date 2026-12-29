import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Pin, Plus, StickyNote } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { todayKey } from '@/lib/utils/dates'
import { calendarNotesInRange } from '@/lib/actions/calendarNoteActions'
import { CalendarNoteFormModal } from '@/features/calendar/CalendarNoteFormModal'
import { CalendarNoteDetailModal } from '@/features/calendar/CalendarNoteDetailModal'
import type { CalendarNote } from '@/lib/db/types'

/** Same CalendarNote rows the Calendar and My Week modules read — a note added
 *  from either place shows up here the moment it's created, with no separate
 *  "today" record of its own. */
export function TodayNotesWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const [formOpen, setFormOpen] = useState(false)
  const [editingNote, setEditingNote] = useState<CalendarNote | undefined>(undefined)
  const [viewingNote, setViewingNote] = useState<CalendarNote | null>(null)

  const notes = (useLiveQuery(() => (userId ? calendarNotesInRange(userId, today, today) : []), [userId, today]) ?? [])
    .filter((n) => n.scope !== 'week')
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))

  function openEdit(note: CalendarNote) {
    setViewingNote(null)
    setEditingNote(note)
    setFormOpen(true)
  }

  return (
    <WidgetCard
      title="Today's notes"
      icon={StickyNote}
      action={
        <button onClick={() => { setEditingNote(undefined); setFormOpen(true) }} className="p-1 rounded-md hover:bg-[var(--color-hover)]" aria-label="Add note">
          <Plus className="h-3.5 w-3.5" style={{ color: 'var(--color-text-secondary)' }} />
        </button>
      }
    >
      {notes.length === 0 ? (
        <EmptyState icon={StickyNote} title="No notes today" description="Add one here or from My Week." />
      ) : (
        <div className="space-y-1.5">
          {notes.map((n) => (
            <button
              key={n.id}
              onClick={() => setViewingNote(n)}
              className="w-full text-left rounded-lg px-2 py-1.5 text-[12px] flex items-start gap-1.5 hover:shadow-sm transition-shadow"
              style={{ background: `color-mix(in srgb, ${n.color} 18%, var(--color-bg-secondary))`, border: `1px solid color-mix(in srgb, ${n.color} 40%, var(--color-border))` }}
            >
              <StickyNote className="h-3 w-3 shrink-0 mt-0.5" style={{ color: n.color }} />
              <span className="min-w-0 flex-1 flex items-center gap-1">
                {n.pinned && <Pin className="h-2.5 w-2.5 shrink-0" style={{ color: 'var(--color-secondary)' }} />}
                <span className="truncate">{n.title}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {formOpen && (
        <CalendarNoteFormModal open={formOpen} onClose={() => setFormOpen(false)} date={today} note={editingNote} />
      )}
      <CalendarNoteDetailModal note={viewingNote} onClose={() => setViewingNote(null)} onEdit={openEdit} />
    </WidgetCard>
  )
}
