import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Textarea, Label, ErrorText } from '@/components/ui/Field'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { upsertTodayJournalField } from '@/lib/actions/journalActions'

const schema = z.object({
  oneLineMemory: z.string().trim().min(1, 'Write at least a few words').max(280),
})
type FormValues = z.infer<typeof schema>

export function QuickAddJournalModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { oneLineMemory: '' },
  })

  const onSubmit = async (values: FormValues) => {
    if (!userId) return
    const { xpAwarded } = await upsertTodayJournalField(userId, { oneLineMemory: values.oneLineMemory })
    pushToast({ message: 'Today, in one line — saved', variant: 'success' })
    if (xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
    reset({ oneLineMemory: '' })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Today, in one line">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>What will you remember about today?</Label>
          <Textarea autoFocus rows={3} placeholder="A tiny moment worth keeping..." {...register('oneLineMemory')} />
          <ErrorText>{errors.oneLineMemory?.message}</ErrorText>
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>Save</Button>
        </div>
      </form>
    </Modal>
  )
}
