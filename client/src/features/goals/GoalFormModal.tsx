import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label, Select, Textarea, ErrorText } from '@/components/ui/Field'
import { createGoal, updateGoal } from '@/lib/actions/goalActions'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import type { Goal } from '@/lib/db/types'

const CATEGORIES = ['health', 'career', 'education', 'money', 'mind', 'personal-growth', 'relationships', 'travel', 'spirituality', 'creativity'] as const
const TIMEFRAMES = ['yearly', 'quarterly', 'monthly', 'weekly', 'daily'] as const

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  description: z.string().optional(),
  category: z.enum(CATEGORIES),
  timeframe: z.enum(TIMEFRAMES),
  targetValue: z.number({ error: 'Target value must be a number' }).min(1, 'Must be at least 1'),
  unit: z.string().min(1, 'Unit is required'),
  deadline: z.string().min(1, 'Deadline is required'),
  priority: z.enum(['low', 'medium', 'high']),
})
type FormValues = z.infer<typeof schema>

export function GoalFormModal({ open, onClose, goal }: { open: boolean; onClose: () => void; goal?: Goal }) {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: goal
      ? { title: goal.title, description: goal.description, category: goal.category, timeframe: goal.timeframe, targetValue: goal.targetValue, unit: goal.unit, deadline: goal.deadline, priority: goal.priority }
      : { title: '', category: 'personal-growth', timeframe: 'yearly', targetValue: 100, unit: '%', priority: 'medium', deadline: `${new Date().getFullYear()}-12-31` },
  })

  const onSubmit = async (values: FormValues) => {
    if (!userId) return
    if (goal) {
      await updateGoal(goal.id, values)
      pushToast({ message: 'Goal updated', variant: 'success' })
    } else {
      const now = new Date()
      await createGoal({ userId, startDate: now.toISOString().slice(0, 10), year: now.getFullYear(), ...values })
      pushToast({ message: 'Goal created', variant: 'success' })
    }
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={goal ? 'Edit goal' : 'New goal'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Title</Label>
          <Input autoFocus {...register('title')} />
          <ErrorText>{errors.title?.message}</ErrorText>
        </div>
        <div>
          <Label>Description</Label>
          <Textarea rows={2} {...register('description')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Category</Label>
            <Select {...register('category')}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace('-', ' ')}</option>)}
            </Select>
          </div>
          <div>
            <Label>Timeframe</Label>
            <Select {...register('timeframe')}>
              {TIMEFRAMES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Target value</Label>
            <Input type="number" min={1} {...register('targetValue', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })} />
            <ErrorText>{errors.targetValue?.message}</ErrorText>
          </div>
          <div>
            <Label>Unit</Label>
            <Input placeholder="%, pages, kg..." {...register('unit')} />
            <ErrorText>{errors.unit?.message}</ErrorText>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Deadline</Label>
            <Input type="date" {...register('deadline')} />
            <ErrorText>{errors.deadline?.message}</ErrorText>
          </div>
          <div>
            <Label>Priority</Label>
            <Select {...register('priority')}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </div>
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>{goal ? 'Save changes' : 'Create goal'}</Button>
        </div>
      </form>
    </Modal>
  )
}
