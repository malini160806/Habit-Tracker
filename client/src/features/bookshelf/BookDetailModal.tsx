import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Field'
import { TagListEditor } from '@/components/ui/TagListEditor'
import { Star, Trash2 } from 'lucide-react'
import { updateBook, deleteBook, logReadingProgress } from '@/lib/actions/bookActions'
import { useUiStore } from '@/lib/stores/uiStore'
import type { Book } from '@/lib/db/types'

export function BookDetailModal({ book, onClose }: { book: Book | null; onClose: () => void }) {
  const [notes, setNotes] = useState(book?.notes ?? '')
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const requestConfirm = useUiStore((s) => s.requestConfirm)

  useEffect(() => {
    setNotes(book?.notes ?? '')
  }, [book?.id])

  if (!book) return null

  async function saveNotes() {
    await updateBook(book!.id, { notes })
  }

  async function addPages(n: number) {
    const { xpAwarded } = await logReadingProgress(book!, n)
    if (xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
  }

  function confirmDelete() {
    requestConfirm({
      title: 'Remove this book?', description: `"${book!.title}" will be removed from your bookshelf.`, danger: true, confirmLabel: 'Remove',
      onConfirm: () => { deleteBook(book!.id); onClose() },
    })
  }

  return (
    <Modal open={!!book} onClose={onClose} title={book.title} maxWidth="500px">
      <div className="space-y-4">
        <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>by {book.author}</p>

        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} onClick={() => updateBook(book.id, { rating: n })}>
              <Star className="h-5 w-5" fill={(book.rating ?? 0) >= n ? 'var(--color-secondary)' : 'none'} style={{ color: 'var(--color-secondary)' }} />
            </button>
          ))}
        </div>

        <div>
          <p className="text-[11px] mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>{book.pagesRead} / {book.totalPages} pages</p>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
            <div className="h-full rounded-full" style={{ width: `${Math.min(100, (book.pagesRead / book.totalPages) * 100)}%`, background: book.coverColor }} />
          </div>
          {book.status !== 'completed' && (
            <div className="flex gap-1.5 mt-2.5">
              <Button size="sm" variant="secondary" onClick={() => addPages(10)}>+10 pages</Button>
              <Button size="sm" variant="secondary" onClick={() => addPages(25)}>+25 pages</Button>
              <Button size="sm" variant="secondary" onClick={() => addPages(book.totalPages - book.pagesRead)}>Finish</Button>
            </div>
          )}
        </div>

        <div>
          <p className="text-[12px] font-medium mb-1.5">Favorite quotes</p>
          <TagListEditor values={book.favoriteQuotes} onChange={(next) => updateBook(book.id, { favoriteQuotes: next })} placeholder="Add a quote" />
        </div>

        <div>
          <p className="text-[12px] font-medium mb-1.5">Notes</p>
          <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={saveNotes} />
        </div>

        <div className="flex justify-end">
          <button onClick={confirmDelete} className="flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--color-danger)' }}>
            <Trash2 className="h-3.5 w-3.5" /> Remove book
          </button>
        </div>
      </div>
    </Modal>
  )
}
