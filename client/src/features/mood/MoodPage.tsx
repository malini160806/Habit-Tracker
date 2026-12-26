import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Smile, Frown, Meh, Laugh, Angry } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Card } from '@/components/ui/Card'
import { TagListEditor } from '@/components/ui/TagListEditor'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { upsertTodayJournalField } from '@/lib/actions/journalActions'
import { daysAgoKey, todayKey } from '@/lib/utils/dates'
import { format, parseISO, eachDayOfInterval, startOfMonth, endOfMonth } from 'date-fns'
import type { MoodLevel } from '@/lib/db/types'

const MOODS: { level: MoodLevel; icon: typeof Smile; label: string; color: string }[] = [
  { level: 1, icon: Angry, label: 'Awful', color: 'var(--color-danger)' },
  { level: 2, icon: Frown, label: 'Low', color: 'var(--color-blue)' },
  { level: 3, icon: Meh, label: 'Okay', color: 'var(--color-secondary)' },
  { level: 4, icon: Smile, label: 'Good', color: 'var(--color-success)' },
  { level: 5, icon: Laugh, label: 'Great', color: 'var(--color-pink)' },
]

export default function MoodPage() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const entry = useLiveQuery(() => (userId ? db.journalEntries.where({ userId, date: today }).first() : undefined), [userId, today])
  const allEntries = useLiveQuery(() => (userId ? db.journalEntries.where('userId').equals(userId).toArray() : []), [userId]) ?? []

  const trend = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const key = daysAgoKey(13 - i)
      const e = allEntries.find((x) => x.date === key)
      return { date: format(parseISO(key), 'd MMM'), mood: e?.mood ?? null }
    })
  }, [allEntries])

  const monthDays = eachDayOfInterval({ start: startOfMonth(new Date()), end: endOfMonth(new Date()) })
  const moodByDate = new Map(allEntries.map((e) => [e.date, e.mood]))

  async function set(patch: Partial<{ mood: MoodLevel; energy: number; stress: number }>) {
    if (!userId) return
    await upsertTodayJournalField(userId, patch, today)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>How are you, really?</h2>
        <p className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>A quiet moment to check in with yourself.</p>
      </div>

      <Card className="!p-5">
        <p className="text-[12.5px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>How's your mood right now?</p>
        <div className="flex flex-wrap justify-center gap-2 max-w-[420px]">
          {MOODS.map((m) => (
            <button key={m.level} onClick={() => set({ mood: m.level })} className="flex flex-col items-center gap-1.5 p-2" style={{ opacity: entry?.mood && entry.mood !== m.level ? 0.4 : 1 }}>
              <m.icon className="h-8 w-8" style={{ color: entry?.mood === m.level ? m.color : 'var(--color-text-secondary)' }} />
              <span className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>{m.label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-5 mt-5">
          <div>
            <p className="text-[12px] mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Energy: {entry?.energy ?? 5}/10</p>
            <input type="range" min={0} max={10} value={entry?.energy ?? 5} onChange={(e) => set({ energy: Number(e.target.value) })} className="w-full accent-[var(--color-secondary)]" />
          </div>
          <div>
            <p className="text-[12px] mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Stress: {entry?.stress ?? 5}/10</p>
            <input type="range" min={0} max={10} value={entry?.stress ?? 5} onChange={(e) => set({ stress: Number(e.target.value) })} className="w-full accent-[var(--color-pink)]" />
          </div>
        </div>
      </Card>

      <Card className="!p-5">
        <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Gratitude journal</p>
        <TagListEditor values={entry?.gratitude ?? []} onChange={(next) => userId && upsertTodayJournalField(userId, { gratitude: next }, today)} placeholder="I'm grateful for..." max={5} />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="!p-5">
          <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>14-day mood trend</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <YAxis domain={[1, 5]} tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <Tooltip contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', fontSize: 12 }} />
              <Line type="monotone" dataKey="mood" stroke="var(--color-pink)" strokeWidth={2} dot={{ r: 3 }} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card className="!p-5">
          <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>{format(new Date(), 'MMMM')} mood calendar</p>
          <div className="grid grid-cols-7 gap-1.5">
            {monthDays.map((d) => {
              const key = format(d, 'yyyy-MM-dd')
              const mood = moodByDate.get(key)
              const moodColor = mood ? MOODS.find((m) => m.level === mood)?.color : 'var(--color-hover)'
              return <div key={key} title={format(d, 'd MMM')} className="aspect-square rounded-md" style={{ background: moodColor }} />
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}
