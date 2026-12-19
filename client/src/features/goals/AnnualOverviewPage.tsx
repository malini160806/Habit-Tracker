import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { db } from '@/lib/db/db'
import { useCurrentUser, useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { differenceInCalendarDays, startOfYear, endOfYear } from 'date-fns'
import { Target } from 'lucide-react'

export default function AnnualOverviewPage() {
  const userId = useCurrentUserId()
  const user = useCurrentUser()
  const [year, setYear] = useState(new Date().getFullYear())

  const goals = useLiveQuery(
    () => (userId ? db.goals.where('userId').equals(userId).and((g) => g.year === year && !g.archived).toArray() : []),
    [userId, year],
  ) ?? []

  const completed = goals.filter((g) => g.currentValue >= g.targetValue)
  const now = new Date()
  const yearStart = startOfYear(new Date(year, 0, 1))
  const yearEnd = endOfYear(new Date(year, 0, 1))
  const totalDays = differenceInCalendarDays(yearEnd, yearStart) + 1
  const dayOfYear = Math.min(totalDays, Math.max(0, differenceInCalendarDays(now, yearStart) + 1))
  const yearPct = Math.round((dayOfYear / totalDays) * 100)

  const atRisk = goals.filter((g) => {
    const daysLeft = differenceInCalendarDays(new Date(g.deadline), now)
    const pct = g.targetValue ? g.currentValue / g.targetValue : 0
    return daysLeft >= 0 && daysLeft < 30 && pct < 0.7
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Where you're headed</h2>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setYear((y) => y - 1)}><ChevronLeft className="h-4 w-4" /></Button>
          <p className="text-[15px] w-[60px] text-center font-[var(--font-mono)]">{year}</p>
          <Button variant="secondary" size="sm" onClick={() => setYear((y) => y + 1)}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      {user?.yearVision && (
        <Card className="!p-5" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--color-primary) 18%, var(--color-card)), var(--color-card))' }}>
          <p className="text-[11px] uppercase tracking-widest mb-1.5" style={{ color: 'var(--color-primary)' }}>Your vision for this year</p>
          <p className="text-[14px] italic">"{user.yearVision}"</p>
        </Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {[
          { label: 'Goals set', value: goals.length },
          { label: 'Completed', value: completed.length },
          { label: 'At risk', value: atRisk.length },
          { label: 'Year elapsed', value: `${yearPct}%` },
        ].map((s) => (
          <Card key={s.label} className="!p-4 text-center">
            <p className="text-[22px] font-[var(--font-mono)]">{s.value}</p>
            <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>{s.label}</p>
          </Card>
        ))}
      </div>

      {goals.length === 0 ? (
        <Card><EmptyState icon={Target} title={`No goals for ${year} yet`} description="Set your yearly goals to see them mapped out here." /></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map((g) => {
            const pct = Math.min(100, (g.currentValue / g.targetValue) * 100)
            const daysLeft = differenceInCalendarDays(new Date(g.deadline), now)
            const risky = atRisk.some((a) => a.id === g.id)
            return (
              <Card key={g.id} className="!p-4">
                <div className="flex items-center gap-3 mb-3">
                  <ProgressRing pct={pct} size={56} stroke={5} color={pct >= 100 ? 'var(--color-success)' : risky ? 'var(--color-danger)' : 'var(--color-primary)'}>
                    {pct >= 100 ? <Sparkles className="h-4 w-4" style={{ color: 'var(--color-success)' }} /> : <span className="text-[11px] font-[var(--font-mono)]">{Math.round(pct)}%</span>}
                  </ProgressRing>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-medium truncate">{g.title}</p>
                    <p className="text-[11px] capitalize" style={{ color: 'var(--color-text-secondary)' }}>{g.category.replace('-', ' ')}</p>
                  </div>
                </div>
                {g.milestones.length > 0 && (
                  <div className="space-y-1 mb-2">
                    {g.milestones.slice(0, 3).map((m) => (
                      <div key={m.id} className="flex items-center gap-1.5 text-[11.5px]">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.done ? 'var(--color-success)' : 'var(--color-border)' }} />
                        <span className={m.done ? 'line-through opacity-50' : ''}>{m.title}</span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-[11px]" style={{ color: risky ? 'var(--color-danger)' : 'var(--color-text-secondary)' }}>
                  {pct >= 100 ? 'Completed' : daysLeft < 0 ? 'Overdue' : `${daysLeft} days left`}
                </p>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
