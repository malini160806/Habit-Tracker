import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { dayKey } from '@/lib/utils/dates'
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, format, isSameMonth, isSameDay, addMonths,
} from 'date-fns'

export default function CalendarPage() {
  const userId = useCurrentUserId()
  const [month, setMonth] = useState(new Date())
  const [selected, setSelected] = useState(new Date())

  const tasks = useLiveQuery(() => (userId ? db.tasks.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const habitCompletions = useLiveQuery(() => (userId ? db.habitCompletions.where('userId').equals(userId).toArray() : []), [userId]) ?? []

  const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
  const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd })

  const tasksByDay = useMemo(() => {
    const map = new Map<string, number>()
    tasks.forEach((t) => {
      const k = t.scheduledDate ?? t.dueDate
      if (k) map.set(k, (map.get(k) ?? 0) + 1)
    })
    return map
  }, [tasks])

  const habitsByDay = useMemo(() => {
    const map = new Map<string, number>()
    habitCompletions.forEach((c) => map.set(c.date, (map.get(c.date) ?? 0) + 1))
    return map
  }, [habitCompletions])

  const selectedKey = dayKey(selected)
  const selectedTasks = tasks.filter((t) => t.scheduledDate === selectedKey || t.dueDate === selectedKey)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Calendar</h2>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setMonth((m) => addMonths(m, -1))}><ChevronLeft className="h-4 w-4" /></Button>
          <p className="text-[14px] min-w-[120px] text-center" style={{ fontFamily: 'var(--font-display)' }}>{format(month, 'MMMM yyyy')}</p>
          <Button variant="secondary" size="sm" onClick={() => setMonth((m) => addMonths(m, 1))}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
        <Card className="!p-3">
          <div className="grid grid-cols-7 text-center text-[11px] mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const key = dayKey(d)
              const taskCount = tasksByDay.get(key) ?? 0
              const habitCount = habitsByDay.get(key) ?? 0
              const inMonth = isSameMonth(d, month)
              const isSelected = isSameDay(d, selected)
              return (
                <button
                  key={key}
                  onClick={() => setSelected(d)}
                  className="aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 text-[12px]"
                  style={{
                    background: isSelected ? 'var(--color-primary)' : isSameDay(d, new Date()) ? 'var(--color-hover)' : 'transparent',
                    color: isSelected ? 'var(--color-bg)' : inMonth ? 'var(--color-text)' : 'var(--color-text-secondary)',
                    opacity: inMonth ? 1 : 0.4,
                  }}
                >
                  <span>{format(d, 'd')}</span>
                  <span className="flex gap-0.5">
                    {taskCount > 0 && <span className="h-1 w-1 rounded-full" style={{ background: isSelected ? 'var(--color-bg)' : 'var(--color-secondary)' }} />}
                    {habitCount > 0 && <span className="h-1 w-1 rounded-full" style={{ background: isSelected ? 'var(--color-bg)' : 'var(--color-success)' }} />}
                  </span>
                </button>
              )
            })}
          </div>
        </Card>

        <Card className="!p-4">
          <p className="text-[13.5px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>{format(selected, 'EEEE, d MMMM')}</p>
          {selectedTasks.length === 0 ? (
            <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>Nothing scheduled.</p>
          ) : (
            <div className="space-y-2">
              {selectedTasks.map((t) => (
                <div key={t.id} className="text-[12.5px] flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${t.completed ? 'opacity-40' : ''}`} style={{ background: 'var(--color-secondary)' }} />
                  <span className={t.completed ? 'line-through opacity-50' : ''}>{t.title}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
