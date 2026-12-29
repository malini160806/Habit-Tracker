import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label, Select, ErrorText } from '@/components/ui/Field'
import { createHabit, updateHabit } from '@/lib/actions/habitActions'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import type { Habit, PlantType } from '@/lib/db/types'

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  category: z.string().trim().min(1).max(40),
  color: z.string(),
  plantType: z.enum(['lavender', 'sunflower', 'lotus', 'bluebell', 'cherry-blossom', 'moonflower', 'rose', 'fern']),
  frequency: z.enum(['daily', 'weekly', 'weekdays', 'custom']),
  targetType: z.enum(['boolean', 'numeric', 'time']),
  targetValue: z.number({ error: 'Must be a number' }).min(1, 'Must be at least 1').optional(),
  targetUnit: z.string().optional(),
  polarity: z.enum(['positive', 'negative']),
})
type FormValues = z.infer<typeof schema>

const PLANT_OPTIONS: { value: PlantType; label: string }[] = [
  { value: 'lavender', label: 'Lavender (reading/growth)' },
  { value: 'sunflower', label: 'Sunflower (exercise)' },
  { value: 'lotus', label: 'Lotus (meditation)' },
  { value: 'bluebell', label: 'Bluebell (water)' },
  { value: 'cherry-blossom', label: 'Cherry blossom (coding)' },
  { value: 'moonflower', label: 'Moonflower (sleep)' },
  { value: 'rose', label: 'Rose (journaling)' },
  { value: 'fern', label: 'Fern (custom)' },
]

const COLORS = ['#B9A0F5', '#F2CB75', '#91CEAA', '#EBA8C4', '#91B8ED']

export function HabitFormModal({ open, onClose, habit }: { open: boolean; onClose: () => void; habit?: Habit }) {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const { register, handleSubmit, watch, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: habit
      ? { ...habit, targetValue: habit.targetValue }
      : { name: '', category: 'Growth', color: COLORS[0], plantType: 'fern', frequency: 'daily', targetType: 'boolean', polarity: 'positive' },
  })
  const targetType = watch('targetType')

  const onSubmit = async (values: FormValues) => {
    if (!userId) return
    if (habit) {
      await updateHabit(habit.id, values)
      pushToast({ message: 'Habit updated', variant: 'success' })
    } else {
      await createHabit({
        userId, name: values.name, category: values.category, icon: 'sprout', color: values.color,
        plantType: values.plantType, frequency: values.frequency, targetType: values.targetType,
        targetValue: values.targetValue, targetUnit: values.targetUnit, polarity: values.polarity,
      })
      pushToast({ message: 'Habit created — seed planted in your garden', variant: 'success' })
    }
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={habit ? 'Edit habit' : 'New habit'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Name</Label>
          <Input autoFocus placeholder="e.g. Read 20 pages" {...register('name')} />
          <ErrorText>{errors.name?.message}</ErrorText>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Category</Label>
            <Input placeholder="Growth" {...register('category')} />
          </div>
          <div>
            <Label>Plant</Label>
            <Select {...register('plantType')}>
              {PLANT_OPTIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Frequency</Label>
            <Select {...register('frequency')}>
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays only</option>
              <option value="weekly">Specific weekdays</option>
              <option value="custom">Custom</option>
            </Select>
          </div>
          <div>
            <Label>Type</Label>
            <Select {...register('polarity')}>
              <option value="positive">Build (positive)</option>
              <option value="negative">Quit (negative)</option>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Target type</Label>
            <Select {...register('targetType')}>
              <option value="boolean">Simple done/not done</option>
              <option value="numeric">Numeric target</option>
              <option value="time">Time-based target</option>
            </Select>
          </div>
          {targetType !== 'boolean' && (
            <div>
              <Label>{targetType === 'time' ? 'Minutes' : 'Target value'}</Label>
              <Input type="number" min={1} {...register('targetValue', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })} />
              <ErrorText>{errors.targetValue?.message}</ErrorText>
            </div>
          )}
        </div>
        <div>
          <Label>Color</Label>
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <label key={c} className="h-8 w-8 rounded-full cursor-pointer ring-offset-2" style={{ background: c }}>
                <input type="radio" value={c} {...register('color')} className="sr-only" />
              </label>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>{habit ? 'Save changes' : 'Plant habit'}</Button>
        </div>
      </form>
    </Modal>
  )
}
