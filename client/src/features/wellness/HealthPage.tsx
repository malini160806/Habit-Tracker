import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Card } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { WaterTracker } from '@/features/water/WaterTracker'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { logScreenTime, logWeight } from '@/lib/actions/wellnessActions'
import { daysAgoKey, todayKey } from '@/lib/utils/dates'
import { format, parseISO } from 'date-fns'

export default function HealthPage() {
  const userId = useCurrentUserId()
  const [screenTime, setScreenTime] = useState('')
  const [weight, setWeight] = useState('')

  const last7 = Array.from({ length: 7 }, (_, i) => daysAgoKey(6 - i))

  const waterLogs = useLiveQuery(() => (userId ? db.waterLogs.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const exerciseLogs = useLiveQuery(() => (userId ? db.exerciseLogs.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const sleepLogs = useLiveQuery(() => (userId ? db.sleepLogs.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const wellnessLogs = useLiveQuery(() => (userId ? db.wellnessLogs.where('userId').equals(userId).toArray() : []), [userId]) ?? []

  const waterChart = useMemo(() => last7.map((d) => ({
    date: format(parseISO(d), 'EEE'),
    ml: waterLogs.filter((l) => l.date === d).reduce((s, l) => s + l.amountMl, 0),
  })), [waterLogs, last7])

  const exerciseChart = useMemo(() => last7.map((d) => ({
    date: format(parseISO(d), 'EEE'),
    minutes: exerciseLogs.filter((l) => l.date === d).reduce((s, l) => s + l.durationMinutes, 0),
  })), [exerciseLogs, last7])

  const sleepChart = useMemo(() => last7.map((d) => ({
    date: format(parseISO(d), 'EEE'),
    hours: Math.round(((sleepLogs.find((l) => l.date === d)?.durationMinutes ?? 0) / 60) * 10) / 10,
  })), [sleepLogs, last7])

  const today = todayKey()
  const todayWellness = wellnessLogs.find((w) => w.date === today)

  return (
    <div className="space-y-6">
      <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Health</h2>

      <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-5">
        <Card className="!p-5 flex items-center justify-center">
          <WaterTracker />
        </Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="!p-4">
            <Label>Screen time today (minutes)</Label>
            <div className="flex gap-2">
              <Input type="number" value={screenTime} onChange={(e) => setScreenTime(e.target.value)} placeholder={String(todayWellness?.screenTimeMinutes ?? '')} />
              <Button size="sm" onClick={() => { if (userId && screenTime) { logScreenTime(userId, Number(screenTime)); setScreenTime('') } }}>Save</Button>
            </div>
          </Card>
          <Card className="!p-4">
            <Label>Weight (kg)</Label>
            <div className="flex gap-2">
              <Input type="number" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder={String(todayWellness?.weightKg ?? '')} />
              <Button size="sm" onClick={() => { if (userId && weight) { logWeight(userId, Number(weight)); setWeight('') } }}>Save</Button>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="!p-4">
          <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Water (7 days)</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={waterChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <Tooltip contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', fontSize: 12 }} />
              <Bar dataKey="ml" fill="var(--color-blue)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card className="!p-4">
          <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Exercise (7 days)</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={exerciseChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <Tooltip contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', fontSize: 12 }} />
              <Bar dataKey="minutes" fill="var(--color-pink)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card className="!p-4">
          <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Sleep (7 days)</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={sleepChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <Tooltip contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', fontSize: 12 }} />
              <Bar dataKey="hours" fill="var(--color-success)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  )
}
