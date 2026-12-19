import { useLiveQuery } from 'dexie-react-hooks'
import { StickyNote, Pin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'

export function QuickNotesWidget() {
  const userId = useCurrentUserId()
  const notes = useLiveQuery(
    () => (userId ? db.notes.where('userId').equals(userId).reverse().sortBy('updatedAt') : []),
    [userId],
  ) ?? []
  const top = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned)).slice(0, 4)

  return (
    <WidgetCard title="Quick notes" icon={StickyNote}>
      {top.length === 0 ? (
        <EmptyState icon={StickyNote} title="No notes yet" description="Use Quick add to jot one down." />
      ) : (
        <div className="space-y-1.5">
          {top.map((n) => (
            <Link key={n.id} to="/notes" className="flex items-center gap-2 text-[12.5px] px-1.5 py-1 rounded-lg hover:bg-[var(--color-hover)]">
              {n.pinned && <Pin className="h-3 w-3 shrink-0" style={{ color: 'var(--color-secondary)' }} />}
              <span className="truncate">{n.title}</span>
            </Link>
          ))}
        </div>
      )}
    </WidgetCard>
  )
}
