import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Moon } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { db } from '@/lib/db/db'
import { useCurrentUserId, useCurrentUser } from '@/lib/hooks/useCurrentUser'
import { logSleep } from '@/lib/actions/wellnessActions'
import { todayKey } from '@/lib/utils/dates'

export function SleepWidget() {
  const userId = useCurrentUserId()
  const user = useCurrentUser()
  const today = todayKey()
  const log = useLiveQuery(() => (userId ? db.sleepLogs.where({ userId, date: today }).first() : undefined), [userId, today])
  const [hours, setHours] = useState('')

  async function save() {
    if (!userId || !hours) return
    await logSleep(userId, {
      bedtime: user?.sleepTime,
      wakeTime: user?.wakeTime,
      durationMinutes: Math.round(Number(hours) * 60),
    })
    setHours('')
  }

  const h = log ? (log.durationMinutes / 60).toFixed(1) : null

  return (
    <WidgetCard title="Sleep" icon={Moon} accent="var(--color-blue)">
      {h ? (
        <div>
          <p className="text-[22px] font-[var(--font-mono)]">{h}<span className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}> hrs</span></p>
          <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>
            {log?.bedtime ?? '—'} → {log?.wakeTime ?? '—'}
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Input type="number" min={0} max={14} step={0.5} placeholder="Hours slept" value={hours} onChange={(e) => setHours(e.target.value)} />
          <Button size="sm" onClick={save} disabled={!hours}>Log</Button>
        </div>
      )}
    </WidgetCard>
  )
}
