import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Modal } from '@/components/ui/Modal'
import { db } from '@/lib/db/db'
import { longestStreak, computeStreak } from '@/lib/actions/habitActions'
import { todayKey, daysAgoKey } from '@/lib/utils/dates'
import type { Habit } from '@/lib/db/types'
import { format } from 'date-fns'

export function HabitDetailModal({ habit, onClose }: { habit: Habit | null; onClose: () => void }) {
  const completions = useLiveQuery(() => (habit ? db.habitCompletions.where('habitId').equals(habit.id).toArray() : []), [habit?.id]) ?? []
  const [longest, setLongest] = useState(0)
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    if (!habit) return
    longestStreak(habit).then(setLongest)
    computeStreak(habit, todayKey()).then(setCurrent)
  }, [habit, completions.length])

  if (!habit) return null

  const days = Array.from({ length: 35 }, (_, i) => daysAgoKey(34 - i))
  const completedSet = new Set(completions.map((c) => c.date))
  const completionPct = days.length ? Math.round((days.filter((d) => completedSet.has(d)).length / days.length) * 100) : 0

  return (
    <Modal open={!!habit} onClose={onClose} title={habit.name} maxWidth="520px">
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="text-center">
          <p className="text-[20px] font-[var(--font-mono)]" style={{ color: 'var(--color-secondary)' }}>{current}</p>
          <p className="text-[10.5px]" style={{ color: 'var(--color-text-secondary)' }}>current streak</p>
        </div>
        <div className="text-center">
          <p className="text-[20px] font-[var(--font-mono)]" style={{ color: 'var(--color-primary)' }}>{longest}</p>
          <p className="text-[10.5px]" style={{ color: 'var(--color-text-secondary)' }}>longest streak</p>
        </div>
        <div className="text-center">
          <p className="text-[20px] font-[var(--font-mono)]" style={{ color: 'var(--color-success)' }}>{completionPct}%</p>
          <p className="text-[10.5px]" style={{ color: 'var(--color-text-secondary)' }}>last 35 days</p>
        </div>
      </div>
      <p className="text-[11px] mb-2" style={{ color: 'var(--color-text-secondary)' }}>Last 5 weeks</p>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((d) => (
          <div
            key={d}
            title={format(new Date(`${d}T12:00:00`), 'd MMM yyyy')}
            className="aspect-square rounded-md"
            style={{ background: completedSet.has(d) ? habit.color : 'var(--color-hover)' }}
          />
        ))}
      </div>
    </Modal>
  )
}
