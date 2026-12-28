import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label, Textarea, ErrorText } from '@/components/ui/Field'
import { ColorPicker } from '@/features/moduleBuilder/IconColorPicker'
import { MODULE_COLOR_PALETTE } from '@/lib/moduleEngine/icons'
import { createCalendarNote, updateCalendarNote } from '@/lib/actions/calendarNoteActions'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import type { CalendarNote } from '@/lib/db/types'

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(140),
  description: z.string().optional(),
  date: z.string().min(1, 'Date is required'),
  time: z.string().optional(),
  color: z.string(),
  reminder: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

export function CalendarNoteFormModal({
  open, onClose, date, note,
}: { open: boolean; onClose: () => void; date: string; note?: CalendarNote }) {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const { register, handleSubmit, control, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: note
      ? { title: note.title, description: note.description, date: note.date, time: note.time, color: note.color, reminder: note.reminder }
      : { title: '', description: '', date, time: '', color: MODULE_COLOR_PALETTE[0], reminder: '' },
  })

  const onSubmit = async (values: FormValues) => {
    if (!userId) return
    const payload = {
      title: values.title,
      description: values.description || undefined,
      date: values.date,
      time: values.time || undefined,
      color: values.color,
      reminder: values.reminder || undefined,
    }
    if (note) {
      await updateCalendarNote(note.id, payload)
      pushToast({ message: 'Note updated', variant: 'success' })
    } else {
      await createCalendarNote({ userId, ...payload })
      pushToast({ message: 'Note added', variant: 'success' })
    }
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={note ? 'Edit note' : 'Add note'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Title</Label>
          <Input autoFocus {...register('title')} />
          <ErrorText>{errors.title?.message}</ErrorText>
        </div>
        <div>
          <Label>Description</Label>
          <Textarea rows={3} placeholder="Optional" {...register('description')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Date</Label>
            <Input type="date" {...register('date')} />
            <ErrorText>{errors.date?.message}</ErrorText>
          </div>
          <div>
            <Label>Time</Label>
            <Input type="time" {...register('time')} />
          </div>
        </div>
        <Controller
          name="color"
          control={control}
          render={({ field }) => <ColorPicker value={field.value} onChange={field.onChange} />}
        />
        <div>
          <Label>Reminder</Label>
          <Input type="time" placeholder="Optional" {...register('reminder')} />
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>{note ? 'Save changes' : 'Add note'}</Button>
        </div>
      </form>
    </Modal>
  )
}
