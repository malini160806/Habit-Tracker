import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label, ErrorText, Select } from '@/components/ui/Field'
import { createTask } from '@/lib/actions/taskActions'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { todayKey } from '@/lib/utils/dates'

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(140),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  dueDate: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

export function QuickAddTaskModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', priority: 'medium', dueDate: todayKey() },
  })

  const onSubmit = async (values: FormValues) => {
    if (!userId) return
    await createTask({ userId, title: values.title, priority: values.priority, dueDate: values.dueDate, scheduledDate: todayKey() })
    pushToast({ message: 'Task added', variant: 'success' })
    reset({ title: '', priority: 'medium', dueDate: todayKey() })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="New task">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Title</Label>
          <Input autoFocus placeholder="What needs to get done?" {...register('title')} />
          <ErrorText>{errors.title?.message}</ErrorText>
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
            <Label>Due date</Label>
            <Input type="date" {...register('dueDate')} />
          </div>
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>Add task</Button>
        </div>
      </form>
    </Modal>
  )
}
