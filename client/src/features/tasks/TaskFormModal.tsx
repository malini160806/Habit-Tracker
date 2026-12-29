import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label, Select, Textarea, ErrorText } from '@/components/ui/Field'
import { createTask, updateTask } from '@/lib/actions/taskActions'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { todayKey } from '@/lib/utils/dates'
import type { Task } from '@/lib/db/types'

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(140),
  notes: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  dueDate: z.string().optional(),
  scheduledDate: z.string().optional(),
  category: z.string().optional(),
  recurrence: z.enum(['none', 'daily', 'weekly', 'monthly']),
})
type FormValues = z.infer<typeof schema>

export function TaskFormModal({
  open, onClose, task, defaultDate,
}: { open: boolean; onClose: () => void; task?: Task; defaultDate?: string }) {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: task
      ? { title: task.title, notes: task.notes, priority: task.priority, dueDate: task.dueDate, scheduledDate: task.scheduledDate, category: task.category, recurrence: task.recurrence ?? 'none' }
      : { title: '', priority: 'medium', scheduledDate: defaultDate ?? todayKey(), recurrence: 'none' },
  })

  const onSubmit = async (values: FormValues) => {
    if (!userId) return
    if (task) {
      await updateTask(task.id, values)
      pushToast({ message: 'Task updated', variant: 'success' })
    } else {
      await createTask({ userId, ...values })
      pushToast({ message: 'Task added', variant: 'success' })
    }
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={task ? 'Edit task' : 'New task'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Title</Label>
          <Input autoFocus {...register('title')} />
          <ErrorText>{errors.title?.message}</ErrorText>
        </div>
        <div>
          <Label>Notes</Label>
          <Textarea rows={2} {...register('notes')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Priority</Label>
            <Select {...register('priority')}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
          </div>
          <div>
            <Label>Category</Label>
            <Input placeholder="Optional" {...register('category')} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Scheduled date</Label>
            <Input type="date" {...register('scheduledDate')} />
          </div>
          <div>
            <Label>Due date</Label>
            <Input type="date" {...register('dueDate')} />
          </div>
        </div>
        <div>
          <Label>Recurrence</Label>
          <Select {...register('recurrence')}>
            <option value="none">None</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </Select>
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>{task ? 'Save changes' : 'Add task'}</Button>
        </div>
      </form>
    </Modal>
  )
}
