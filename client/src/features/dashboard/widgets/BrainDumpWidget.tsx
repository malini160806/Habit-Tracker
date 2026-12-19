import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Brain } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { Textarea } from '@/components/ui/Field'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { upsertTodayJournalField } from '@/lib/actions/journalActions'
import { todayKey } from '@/lib/utils/dates'

export function BrainDumpWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const entry = useLiveQuery(() => (userId ? db.journalEntries.where({ userId, date: today }).first() : undefined), [userId, today])
  const [draft, setDraft] = useState('')

  useEffect(() => {
    setDraft(entry?.freeWriting ?? '')
  }, [entry?.id])

  useEffect(() => {
    if (!userId) return
    const t = setTimeout(() => {
      if (draft !== (entry?.freeWriting ?? '')) {
        void upsertTodayJournalField(userId, { freeWriting: draft })
      }
    }, 700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft])

  return (
    <WidgetCard title="Brain dump" icon={Brain}>
      <Textarea rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Clear your mind — nothing here is judged." />
    </WidgetCard>
  )
}
