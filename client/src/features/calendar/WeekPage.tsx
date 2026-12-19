import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { useCurrentUserId, useSettings } from '@/lib/hooks/useCurrentUser'
import { db } from '@/lib/db/db'
import { weekDays, dayKey } from '@/lib/utils/dates'
import { toggleTaskCompletion, updateTask } from '@/lib/actions/taskActions'
import { useUiStore } from '@/lib/stores/uiStore'
import { format } from 'date-fns'

export default function WeekPage() {
  const userId = useCurrentUserId()
  const settings = useSettings()
  const [dragId, setDragId] = useState<string | null>(null)
  const pushCelebration = useUiStore((s) => s.pushCelebration)

  const days = weekDays(settings?.startOfWeek ?? 1)
  const dayKeys = days.map(dayKey)

  const tasks = useLiveQuery(
    () => (userId ? db.tasks.where('userId').equals(userId).and((t) => !!t.scheduledDate && dayKeys.includes(t.scheduledDate)).toArray() : []),
    [userId, dayKeys.join(',')],
  ) ?? []

  const totalDone = tasks.filter((t) => t.completed).length
  const progress = tasks.length ? Math.round((totalDone / tasks.length) * 100) : 0

  async function handleToggle(id: string) {
    const task = await db.tasks.get(id)
    if (!task) return
    const { xpAwarded } = await toggleTaskCompletion(task)
    if (xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>My Week</h2>
          <p className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>
            {format(days[0], 'd MMM')} – {format(days[6], 'd MMM yyyy')}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[18px] font-[var(--font-mono)]" style={{ color: 'var(--color-success)' }}>{progress}%</p>
          <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>weekly progress</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
        {days.map((d) => {
          const key = dayKey(d)
          const dayTasks = tasks.filter((t) => t.scheduledDate === key).sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''))
          const isToday = key === dayKey(new Date())
          return (
            <div
              key={key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { if (dragId) { updateTask(dragId, { scheduledDate: key }); setDragId(null) } }}
              className="rounded-2xl border p-2.5 min-h-[220px]"
              style={{ borderColor: isToday ? 'var(--color-primary)' : 'var(--color-border)', background: 'var(--color-bg-secondary)' }}
            >
              <p className="text-[11px] uppercase tracking-wide mb-0.5" style={{ color: isToday ? 'var(--color-primary)' : 'var(--color-text-secondary)' }}>{format(d, 'EEE')}</p>
              <p className="text-[15px] mb-2" style={{ fontFamily: 'var(--font-display)' }}>{format(d, 'd')}</p>
              <div className="space-y-1.5">
                {dayTasks.map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={() => setDragId(t.id)}
                    className="rounded-lg px-2 py-1.5 text-[11.5px] cursor-grab flex items-start gap-1.5"
                    style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)' }}
                  >
                    <button onClick={() => handleToggle(t.id)} className="h-3.5 w-3.5 rounded-full border grid place-items-center shrink-0 mt-0.5" style={{ borderColor: t.completed ? 'var(--color-success)' : 'var(--color-border)', background: t.completed ? 'var(--color-success)' : 'transparent' }}>
                      {t.completed && <Check className="h-2 w-2" style={{ color: 'var(--color-bg)' }} />}
                    </button>
                    <span className={t.completed ? 'line-through opacity-60' : ''}>
                      {t.startTime && <span style={{ color: 'var(--color-text-secondary)' }}>{t.startTime} · </span>}
                      {t.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <Card className="!p-4">
        <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>
          Drag any task card between days to reschedule it instantly.
        </p>
      </Card>
    </div>
  )
}
