import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Moon } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { db } from '@/lib/db/db'
import { useCurrentUser, useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { logSleep } from '@/lib/actions/wellnessActions'
import { daysAgoKey, todayKey } from '@/lib/utils/dates'
import { format, parseISO } from 'date-fns'

export default function SleepPage() {
  const userId = useCurrentUserId()
  const user = useCurrentUser()
  const today = todayKey()
  const [bedtime, setBedtime] = useState(user?.sleepTime ?? '22:30')
  const [wakeTime, setWakeTime] = useState(user?.wakeTime ?? '06:30')
  const [hours, setHours] = useState('')

  useEffect(() => {
    if (user) {
      setBedtime(user.sleepTime ?? '22:30')
      setWakeTime(user.wakeTime ?? '06:30')
    }
  }, [user?.sleepTime, user?.wakeTime])

  const logs = useLiveQuery(() => (userId ? db.sleepLogs.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const last14 = Array.from({ length: 14 }, (_, i) => daysAgoKey(13 - i))
  const chart = last14.map((d) => ({ date: format(parseISO(d), 'd MMM'), hours: Math.round(((logs.find((l) => l.date === d)?.durationMinutes ?? 0) / 60) * 10) / 10 }))

  const avg = logs.length ? Math.round((logs.reduce((s, l) => s + l.durationMinutes, 0) / logs.length / 60) * 10) / 10 : 0
  const todayLog = logs.find((l) => l.date === today)

  async function save() {
    if (!userId || !hours) return
    await logSleep(userId, { bedtime, wakeTime, durationMinutes: Math.round(Number(hours) * 60) })
    setHours('')
  }

  return (
    <div className="space-y-6">
      <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Sleep</h2>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
        <Card className="!p-5">
          <div className="flex items-center gap-2 mb-4">
            <Moon className="h-5 w-5" style={{ color: 'var(--color-blue)' }} />
            <p className="text-[13px] font-medium">Log last night</p>
          </div>
          <div className="space-y-3">
            <div><Label>Bedtime</Label><Input type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)} /></div>
            <div><Label>Wake time</Label><Input type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} /></div>
            <div><Label>Hours slept</Label><Input type="number" step={0.5} value={hours} onChange={(e) => setHours(e.target.value)} placeholder={todayLog ? String(todayLog.durationMinutes / 60) : ''} /></div>
            <Button size="sm" onClick={save} disabled={!hours}>Save</Button>
          </div>
          <div className="mt-5 pt-4 border-t text-center" style={{ borderColor: 'var(--color-border)' }}>
            <p className="text-[20px] font-[var(--font-mono)]">{avg}h</p>
            <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>average sleep</p>
          </div>
        </Card>

        <Card className="!p-5">
          <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>14-day sleep trend</p>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <Tooltip contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', fontSize: 12 }} />
              <Line type="monotone" dataKey="hours" stroke="var(--color-blue)" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  )
}
