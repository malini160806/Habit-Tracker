import { useLiveQuery } from 'dexie-react-hooks'
import { Smile, Frown, Meh, Laugh, Angry } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { upsertTodayJournalField } from '@/lib/actions/journalActions'
import { useUiStore } from '@/lib/stores/uiStore'
import { todayKey } from '@/lib/utils/dates'
import type { MoodLevel } from '@/lib/db/types'

const MOODS: { level: MoodLevel; icon: typeof Smile; label: string; color: string }[] = [
  { level: 1, icon: Angry, label: 'Awful', color: 'var(--color-danger)' },
  { level: 2, icon: Frown, label: 'Low', color: 'var(--color-blue)' },
  { level: 3, icon: Meh, label: 'Okay', color: 'var(--color-secondary)' },
  { level: 4, icon: Smile, label: 'Good', color: 'var(--color-success)' },
  { level: 5, icon: Laugh, label: 'Great', color: 'var(--color-pink)' },
]

export function MoodWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const pushToast = useUiStore((s) => s.pushToast)
  const entry = useLiveQuery(() => (userId ? db.journalEntries.where({ userId, date: today }).first() : undefined), [userId, today])

  async function setMood(level: MoodLevel) {
    if (!userId) return
    await upsertTodayJournalField(userId, { mood: level })
    pushToast({ message: 'Mood logged', variant: 'success' })
  }

  return (
    <WidgetCard title="Mood check-in" icon={Smile} accent="var(--color-pink)">
      <div className="flex justify-between">
        {MOODS.map((m) => (
          <button
            key={m.level}
            onClick={() => setMood(m.level)}
            className="flex flex-col items-center gap-1 rounded-lg p-1.5 transition-transform active:scale-90"
            style={{ opacity: entry?.mood && entry.mood !== m.level ? 0.4 : 1 }}
          >
            <m.icon className="h-6 w-6" style={{ color: entry?.mood === m.level ? m.color : 'var(--color-text-secondary)' }} />
            <span className="text-[9.5px]" style={{ color: 'var(--color-text-secondary)' }}>{m.label}</span>
          </button>
        ))}
      </div>
    </WidgetCard>
  )
}
