import { useLiveQuery } from 'dexie-react-hooks'
import { BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { logReadingProgress } from '@/lib/actions/bookActions'

export function ReadingWidget() {
  const userId = useCurrentUserId()
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const book = useLiveQuery(
    () => (userId ? db.books.where('userId').equals(userId).and((b) => b.status === 'reading').first() : undefined),
    [userId],
  )

  async function addPages(n: number) {
    if (!book) return
    const { xpAwarded } = await logReadingProgress(book, n)
    if (xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
  }

  return (
    <WidgetCard title="Reading" icon={BookOpen}>
      {book ? (
        <div>
          <p className="text-[13px] font-medium truncate">{book.title}</p>
          <p className="text-[11px] mb-2" style={{ color: 'var(--color-text-secondary)' }}>{book.pagesRead} / {book.totalPages} pages</p>
          <div className="h-1.5 rounded-full overflow-hidden mb-2.5" style={{ background: 'var(--color-border)' }}>
            <div className="h-full rounded-full" style={{ width: `${Math.min(100, (book.pagesRead / book.totalPages) * 100)}%`, background: 'var(--color-primary)' }} />
          </div>
          <div className="flex gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => addPages(10)}>+10 pages</Button>
            <Button size="sm" variant="secondary" onClick={() => addPages(20)}>+20 pages</Button>
          </div>
        </div>
      ) : (
        <EmptyState icon={BookOpen} title="No book in progress" action={<Link to="/bookshelf" className="text-[12px]" style={{ color: 'var(--color-primary)' }}>Open bookshelf →</Link>} />
      )}
    </WidgetCard>
  )
}
