import { useLiveQuery } from 'dexie-react-hooks'
import { Zap } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { upsertTodayJournalField } from '@/lib/actions/journalActions'
import { todayKey } from '@/lib/utils/dates'

export function EnergyWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const entry = useLiveQuery(() => (userId ? db.journalEntries.where({ userId, date: today }).first() : undefined), [userId, today])
  const value = entry?.energy ?? 5

  async function setEnergy(v: number) {
    if (!userId) return
    await upsertTodayJournalField(userId, { energy: v })
  }

  return (
    <WidgetCard title="Energy level" icon={Zap} accent="var(--color-secondary)">
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={10}
          value={value}
          onChange={(e) => setEnergy(Number(e.target.value))}
          className="flex-1 accent-[var(--color-secondary)]"
        />
        <span className="text-[16px] font-[var(--font-mono)] w-7 text-right">{value}</span>
      </div>
    </WidgetCard>
  )
}
