import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, BookOpen } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { BookFormModal } from './BookFormModal'
import { BookDetailModal } from './BookDetailModal'
import { db } from '@/lib/db/db'
import { useCurrentUser, useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import type { Book } from '@/lib/db/types'

const SHELVES: { status: Book['status']; label: string }[] = [
  { status: 'reading', label: 'Currently reading' },
  { status: 'want-to-read', label: 'Want to read' },
  { status: 'completed', label: 'Completed' },
  { status: 'paused', label: 'Paused' },
]

function BookSpine({ book, onClick }: { book: Book; onClick: () => void }) {
  const height = 120 + Math.min(60, book.totalPages / 10)
  return (
    <button
      onClick={onClick}
      className="relative shrink-0 rounded-t-md flex items-end justify-center pb-2 transition-transform hover:-translate-y-1.5"
      style={{ width: 34, height, background: `linear-gradient(180deg, ${book.coverColor}, color-mix(in srgb, ${book.coverColor} 60%, black))`, boxShadow: 'inset -3px 0 6px rgba(0,0,0,0.25)' }}
      title={book.title}
    >
      <span
        className="text-[10px] font-medium px-1 text-center"
        style={{ writingMode: 'vertical-rl', color: 'rgba(16,15,28,0.85)', maxHeight: height - 16, overflow: 'hidden' }}
      >
        {book.title}
      </span>
    </button>
  )
}

export default function BookshelfPage() {
  const userId = useCurrentUserId()
  const user = useCurrentUser()
  const [formOpen, setFormOpen] = useState(false)
  const [detail, setDetail] = useState<Book | null>(null)

  const books = useLiveQuery(() => (userId ? db.books.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const year = new Date().getFullYear()
  const completedThisYear = books.filter((b) => b.status === 'completed' && b.completedAt?.startsWith(String(year))).length
  const target = user?.bookTargetPerYear ?? 12

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Bookshelf</h2>
        <Button size="sm" onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" /> Add a book</Button>
      </div>

      <Card className="!p-5 flex items-center gap-5">
        <ProgressRing pct={(completedThisYear / target) * 100} size={70}>
          <span className="text-[13px] font-[var(--font-mono)]">{completedThisYear}/{target}</span>
        </ProgressRing>
        <div>
          <p className="text-[14px] font-medium">{year} reading challenge</p>
          <p className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>
            {completedThisYear >= target ? "You've hit your goal — incredible!" : `${Math.max(0, target - completedThisYear)} books to go this year.`}
          </p>
        </div>
      </Card>

      {books.length === 0 ? (
        <Card><EmptyState icon={BookOpen} title="Your shelf is empty" description="Add the book you're currently reading to get started." action={<Button size="sm" onClick={() => setFormOpen(true)}>Add a book</Button>} /></Card>
      ) : (
        SHELVES.map((shelf) => {
          const shelfBooks = books.filter((b) => b.status === shelf.status)
          if (shelfBooks.length === 0) return null
          return (
            <div key={shelf.status}>
              <p className="text-[13px] mb-2" style={{ fontFamily: 'var(--font-display)' }}>{shelf.label}</p>
              <div
                className="relative overflow-x-auto rounded-xl p-4 pb-0"
                style={{ background: 'linear-gradient(180deg, rgba(107,74,54,0.08), rgba(107,74,54,0.18))' }}
              >
                <div className="flex items-end gap-2 min-h-[140px]">
                  {shelfBooks.map((b) => <BookSpine key={b.id} book={b} onClick={() => setDetail(b)} />)}
                </div>
                <div className="h-3 rounded-b-sm" style={{ background: '#6b4a36' }} />
              </div>
            </div>
          )
        })
      )}

      <BookFormModal open={formOpen} onClose={() => setFormOpen(false)} />
      <BookDetailModal book={detail} onClose={() => setDetail(null)} />
    </div>
  )
}
