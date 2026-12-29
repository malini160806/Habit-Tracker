import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label, Select, ErrorText } from '@/components/ui/Field'
import { createBook, updateBook } from '@/lib/actions/bookActions'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import type { Book } from '@/lib/db/types'

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(140),
  author: z.string().trim().min(1, 'Author is required').max(100),
  totalPages: z.number({ error: 'Total pages must be a number' }).min(1, 'Must be at least 1'),
  status: z.enum(['want-to-read', 'reading', 'completed', 'paused']),
  coverColor: z.string(),
})
type FormValues = z.infer<typeof schema>

const COVER_COLORS = ['#B9A0F5', '#F2CB75', '#91CEAA', '#EBA8C4', '#91B8ED', '#E38B9F']

export function BookFormModal({ open, onClose, book }: { open: boolean; onClose: () => void; book?: Book }) {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: book
      ? { title: book.title, author: book.author, totalPages: book.totalPages, status: book.status, coverColor: book.coverColor }
      : { title: '', author: '', totalPages: 200, status: 'want-to-read', coverColor: COVER_COLORS[0] },
  })

  const onSubmit = async (values: FormValues) => {
    if (!userId) return
    if (book) {
      await updateBook(book.id, values)
      pushToast({ message: 'Book updated', variant: 'success' })
    } else {
      await createBook({ userId, ...values })
      pushToast({ message: 'Added to your bookshelf', variant: 'success' })
    }
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={book ? 'Edit book' : 'Add a book'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Title</Label>
          <Input autoFocus {...register('title')} />
          <ErrorText>{errors.title?.message}</ErrorText>
        </div>
        <div>
          <Label>Author</Label>
          <Input {...register('author')} />
          <ErrorText>{errors.author?.message}</ErrorText>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Total pages</Label>
            <Input type="number" min={1} {...register('totalPages', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })} />
            <ErrorText>{errors.totalPages?.message}</ErrorText>
          </div>
          <div>
            <Label>Status</Label>
            <Select {...register('status')}>
              <option value="want-to-read">Want to read</option>
              <option value="reading">Currently reading</option>
              <option value="completed">Completed</option>
              <option value="paused">Paused</option>
            </Select>
          </div>
        </div>
        <div>
          <Label>Cover color</Label>
          <div className="flex gap-2">
            {COVER_COLORS.map((c) => (
              <label key={c} className="h-8 w-8 rounded-md cursor-pointer" style={{ background: c }}>
                <input type="radio" value={c} {...register('coverColor')} className="sr-only" />
              </label>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>{book ? 'Save changes' : 'Add book'}</Button>
        </div>
      </form>
    </Modal>
  )
}
