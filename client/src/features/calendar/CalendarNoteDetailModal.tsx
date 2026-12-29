import { useState, type ChangeEvent } from 'react'
import { Pin, PinOff, Pencil, Trash2, CalendarClock, Bell, Clock, Copy, ListChecks } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label } from '@/components/ui/Field'
import { useUiStore } from '@/lib/stores/uiStore'
import {
  deleteCalendarNote, moveCalendarNoteToDate, toggleCalendarNotePin, duplicateCalendarNote, convertCalendarNoteToTask,
} from '@/lib/actions/calendarNoteActions'
import type { CalendarNote } from '@/lib/db/types'
import { format } from 'date-fns'

export function CalendarNoteDetailModal({
  note, onClose, onEdit,
}: { note: CalendarNote | null; onClose: () => void; onEdit: (note: CalendarNote) => void }) {
  const [moving, setMoving] = useState(false)
  const pushToast = useUiStore((s) => s.pushToast)
  const requestConfirm = useUiStore((s) => s.requestConfirm)

  if (!note) return null
  const isWeekly = note.scope === 'week'

  async function handleMove(e: ChangeEvent<HTMLInputElement>) {
    if (!note) return
    const newDate = e.target.value
    if (!newDate || newDate === note.date) return
    await moveCalendarNoteToDate(note, newDate)
    pushToast({ message: 'Note moved', variant: 'success' })
    setMoving(false)
    onClose()
  }

  function handleDelete() {
    if (!note) return
    requestConfirm({
      title: 'Delete this note?',
      description: `"${note.title}" will be permanently removed.`,
      danger: true,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteCalendarNote(note.id)
        pushToast({ message: 'Note deleted', variant: 'success' })
        onClose()
      },
    })
  }

  async function handleTogglePin() {
    if (!note) return
    await toggleCalendarNotePin(note)
  }

  async function handleDuplicate() {
    if (!note) return
    await duplicateCalendarNote(note)
    pushToast({ message: 'Note duplicated', variant: 'success' })
    onClose()
  }

  async function handleConvertToTask() {
    if (!note) return
    await convertCalendarNoteToTask(note)
    pushToast({ message: 'Converted to task', variant: 'success' })
    onClose()
  }

  return (
    <Modal open={!!note} onClose={onClose} title={note.title} maxWidth="440px">
      <div className="flex items-center gap-2 mb-3">
        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: note.color }} />
        <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>
          {isWeekly ? 'Weekly note' : (
            <>
              {format(new Date(`${note.date}T12:00:00`), 'EEEE, d MMMM yyyy')}
              {note.time && ` · ${note.time}`}
            </>
          )}
        </p>
      </div>

      {note.description && (
        <p className="text-[13.5px] whitespace-pre-wrap mb-4" style={{ color: 'var(--color-text)' }}>{note.description}</p>
      )}

      {note.reminder && (
        <div className="flex items-center gap-1.5 text-[12px] mb-4" style={{ color: 'var(--color-text-secondary)' }}>
          <Bell className="h-3.5 w-3.5" /> Reminder at {note.reminder}
        </div>
      )}

      {moving && !isWeekly && (
        <div className="mb-4">
          <Label>Move to date</Label>
          <Input type="date" defaultValue={note.date} onChange={handleMove} autoFocus />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1 border-t" style={{ borderColor: 'var(--color-border)' }}>
        <Button variant="secondary" size="sm" onClick={handleTogglePin}>
          {note.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />} {note.pinned ? 'Unpin' : 'Pin'}
        </Button>
        {!isWeekly && (
          <Button variant="secondary" size="sm" onClick={() => setMoving((m) => !m)}><CalendarClock className="h-3.5 w-3.5" /> Move</Button>
        )}
        <Button variant="secondary" size="sm" onClick={() => onEdit(note)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
        <Button variant="secondary" size="sm" onClick={handleDuplicate}><Copy className="h-3.5 w-3.5" /> Duplicate</Button>
        <Button variant="secondary" size="sm" onClick={handleConvertToTask}><ListChecks className="h-3.5 w-3.5" /> To task</Button>
        <Button variant="ghost" size="sm" onClick={handleDelete}><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} /></Button>
      </div>
      <p className="text-[10.5px] mt-3 flex items-center gap-1" style={{ color: 'var(--color-text-secondary)' }}>
        <Clock className="h-3 w-3" /> Last updated {format(new Date(note.updatedAt), 'd MMM yyyy, h:mm a')}
      </p>
    </Modal>
  )
}
