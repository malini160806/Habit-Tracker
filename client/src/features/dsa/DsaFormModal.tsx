import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { addDays } from 'date-fns'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label, Select, Textarea, ErrorText } from '@/components/ui/Field'
import { db } from '@/lib/db/db'
import { createId } from '@/lib/utils/id'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import type { DsaProblem } from '@/lib/db/types'

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(140),
  url: z.string().optional(),
  platform: z.string().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  topic: z.string().min(1, 'Topic is required'),
  pattern: z.string().optional(),
  language: z.string().min(1),
  solved: z.boolean(),
  notes: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

export function DsaFormModal({ open, onClose, problem }: { open: boolean; onClose: () => void; problem?: DsaProblem }) {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: problem
      ? { ...problem }
      : { name: '', platform: 'LeetCode', difficulty: 'medium', topic: '', language: 'Python', solved: false },
  })

  const onSubmit = async (values: FormValues) => {
    if (!userId) return
    if (problem) {
      await db.dsaProblems.update(problem.id, values)
      pushToast({ message: 'Problem updated', variant: 'success' })
    } else {
      await db.dsaProblems.add({
        id: createId(), userId, attempts: values.solved ? 1 : 0, createdAt: new Date().toISOString(),
        nextRevisionAt: values.solved ? addDays(new Date(), 3).toISOString().slice(0, 10) : undefined,
        ...values,
      })
      pushToast({ message: 'Problem added', variant: 'success' })
    }
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={problem ? 'Edit problem' : 'Add DSA problem'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div><Label>Problem name</Label><Input autoFocus {...register('name')} /><ErrorText>{errors.name?.message}</ErrorText></div>
        <div><Label>URL</Label><Input placeholder="Optional" {...register('url')} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Platform</Label><Input {...register('platform')} /></div>
          <div><Label>Difficulty</Label><Select {...register('difficulty')}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></Select></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Topic</Label><Input placeholder="Arrays, DP..." {...register('topic')} /><ErrorText>{errors.topic?.message}</ErrorText></div>
          <div><Label>Pattern</Label><Input placeholder="Sliding window..." {...register('pattern')} /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Language</Label><Input {...register('language')} /></div>
          <div className="flex items-end pb-2.5"><label className="flex items-center gap-2 text-[12.5px]"><input type="checkbox" {...register('solved')} /> Solved</label></div>
        </div>
        <div><Label>Notes</Label><Textarea rows={2} {...register('notes')} /></div>
        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>{problem ? 'Save changes' : 'Add problem'}</Button>
        </div>
      </form>
    </Modal>
  )
}
