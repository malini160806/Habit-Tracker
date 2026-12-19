import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts'
import { Card } from '@/components/ui/Card'
import { ContributionHeatmap } from '@/components/widgets/ContributionHeatmap'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { computeActivityWindow, computeLifeBalance, type DayActivity, type LifeBalanceScore } from '@/lib/analytics'
import { format, parseISO } from 'date-fns'

export default function AnalyticsPage() {
  const userId = useCurrentUserId()
  const [activity, setActivity] = useState<DayActivity[]>([])
  const [balance, setBalance] = useState<LifeBalanceScore[]>([])

  const xpTotal = useLiveQuery(async () => {
    if (!userId) return 0
    const tx = await db.xpTransactions.where('userId').equals(userId).toArray()
    return tx.reduce((s, t) => s + t.amount, 0)
  }, [userId]) ?? 0

  const taskCompletionRate = useLiveQuery(async () => {
    if (!userId) return 0
    const tasks = await db.tasks.where('userId').equals(userId).toArray()
    return tasks.length ? Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100) : 0
  }, [userId]) ?? 0

  const focusHours = useLiveQuery(async () => {
    if (!userId) return 0
    const sessions = await db.focusSessions.where('userId').equals(userId).and((s) => s.completed && s.type === 'focus').toArray()
    return Math.round((sessions.reduce((s, x) => s + x.durationMinutes, 0) / 60) * 10) / 10
  }, [userId]) ?? 0

  useEffect(() => {
    if (!userId) return
    computeActivityWindow(userId, 91).then(setActivity)
    computeLifeBalance(userId).then(setBalance)
  }, [userId])

  const heatmapData = activity.map((a) => ({ date: a.date, count: a.habitCompletions }))
  const trendData = activity.slice(-30).map((a) => ({ date: format(parseISO(a.date), 'd MMM'), xp: a.xp }))

  return (
    <div className="space-y-6">
      <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Analytics</h2>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <Card className="!p-4 text-center"><p className="text-[20px] font-[var(--font-mono)]" style={{ color: 'var(--color-secondary)' }}>{xpTotal}</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>total XP</p></Card>
        <Card className="!p-4 text-center"><p className="text-[20px] font-[var(--font-mono)]" style={{ color: 'var(--color-success)' }}>{taskCompletionRate}%</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>task completion</p></Card>
        <Card className="!p-4 text-center"><p className="text-[20px] font-[var(--font-mono)]" style={{ color: 'var(--color-primary)' }}>{focusHours}h</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>focus time</p></Card>
        <Card className="!p-4 text-center"><p className="text-[20px] font-[var(--font-mono)]">{activity.reduce((s, a) => s + a.habitCompletions, 0)}</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>habits completed</p></Card>
      </div>

      <Card className="!p-4">
        <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Habit consistency — last 13 weeks</p>
        <ContributionHeatmap data={heatmapData} />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="!p-4">
          <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Life balance</p>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={balance} outerRadius={95}>
              <PolarGrid stroke="var(--color-border)" />
              <PolarAngleAxis dataKey="category" tick={{ fontSize: 10.5, fill: 'var(--color-text-secondary)' }} />
              <Radar dataKey="score" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.35} />
            </RadarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="!p-4">
          <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Daily XP trend (30 days)</p>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'var(--color-text-secondary)' }} interval={4} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <Tooltip contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', fontSize: 12 }} />
              <Line type="monotone" dataKey="xp" stroke="var(--color-secondary)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  )
}
