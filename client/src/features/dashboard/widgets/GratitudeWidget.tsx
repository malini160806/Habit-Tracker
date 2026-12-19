import { useLiveQuery } from 'dexie-react-hooks'
import { HeartHandshake } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { TagListEditor } from '@/components/ui/TagListEditor'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { upsertTodayJournalField } from '@/lib/actions/journalActions'
import { todayKey } from '@/lib/utils/dates'

export function GratitudeWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const entry = useLiveQuery(() => (userId ? db.journalEntries.where({ userId, date: today }).first() : undefined), [userId, today])

  async function update(next: string[]) {
    if (!userId) return
    const { xpAwarded } = await upsertTodayJournalField(userId, { gratitude: next })
    if (xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
  }

  return (
    <WidgetCard title="Daily gratitude" icon={HeartHandshake} accent="var(--color-pink)">
      <TagListEditor values={entry?.gratitude ?? []} onChange={update} placeholder="Grateful for..." max={5} />
    </WidgetCard>
  )
}
