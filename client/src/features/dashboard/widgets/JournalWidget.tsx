import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { NotebookPen } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { Textarea } from '@/components/ui/Field'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { upsertTodayJournalField } from '@/lib/actions/journalActions'
import { todayKey } from '@/lib/utils/dates'

const PROMPT = 'What went well today?'

export function JournalWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const entry = useLiveQuery(() => (userId ? db.journalEntries.where({ userId, date: today }).first() : undefined), [userId, today])
  const [draft, setDraft] = useState('')

  useEffect(() => {
    setDraft(entry?.reflection ?? '')
  }, [entry?.id])

  useEffect(() => {
    if (!userId) return
    const t = setTimeout(async () => {
      if (draft !== (entry?.reflection ?? '')) {
        const { xpAwarded } = await upsertTodayJournalField(userId, { reflection: draft })
        if (xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
      }
    }, 700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft])

  return (
    <WidgetCard title="Daily journal" icon={NotebookPen}>
      <p className="text-[11px] mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>{PROMPT}</p>
      <Textarea rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a few lines..." />
    </WidgetCard>
  )
}
