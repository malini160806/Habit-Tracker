import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label, ErrorText, Textarea } from '@/components/ui/Field'
import { db } from '@/lib/db/db'
import { createId } from '@/lib/utils/id'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(100),
  content: z.string().trim().max(5000).optional(),
})
type FormValues = z.infer<typeof schema>

export function QuickAddNoteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', content: '' },
  })

  const onSubmit = async (values: FormValues) => {
    if (!userId) return
    const now = new Date().toISOString()
    await db.notes.add({
      id: createId(), userId, title: values.title, content: values.content ?? '', tags: [], pinned: false, createdAt: now, updatedAt: now,
    })
    pushToast({ message: 'Note saved', variant: 'success' })
    reset({ title: '', content: '' })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Quick note">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Title</Label>
          <Input autoFocus placeholder="Note title" {...register('title')} />
          <ErrorText>{errors.title?.message}</ErrorText>
        </div>
        <div>
          <Label>Content</Label>
          <Textarea rows={4} placeholder="Jot it down before you forget..." {...register('content')} />
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>Save note</Button>
        </div>
      </form>
    </Modal>
  )
}
