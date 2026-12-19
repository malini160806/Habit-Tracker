import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Minus, Plus, Droplets } from 'lucide-react'
import { WaterGlass } from './WaterGlass'
import { Button } from '@/components/ui/Button'
import { db } from '@/lib/db/db'
import { useCurrentUser, useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { logWater, removeLastWaterLog, GLASS_ML } from '@/lib/actions/waterActions'
import { todayKey } from '@/lib/utils/dates'

export function WaterTracker({ compact = false }: { compact?: boolean }) {
  const userId = useCurrentUserId()
  const user = useCurrentUser()
  const [pouring, setPouring] = useState(false)
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const pushToast = useUiStore((s) => s.pushToast)

  const total = useLiveQuery(async () => {
    if (!userId) return 0
    const logs = await db.waterLogs.where({ userId, date: todayKey() }).toArray()
    return logs.reduce((sum, l) => sum + l.amountMl, 0)
  }, [userId]) ?? 0

  const target = user?.waterTargetMl ?? 2000
  const pct = target > 0 ? (total / target) * 100 : 0
  const glasses = Math.round(total / GLASS_ML)

  async function pour() {
    if (!userId || pouring) return
    setPouring(true)
    setTimeout(async () => {
      const { xpAwarded } = await logWater(userId, GLASS_ML)
      if (xpAwarded > 0) {
        pushCelebration({ kind: 'confetti' })
        pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
        pushToast({ message: 'Daily water target reached!', variant: 'xp' })
      }
      setPouring(false)
    }, 650)
  }

  async function removeGlass() {
    if (!userId) return
    await removeLastWaterLog(userId)
  }

  return (
    <div className={compact ? 'flex items-center gap-4' : 'flex flex-col items-center'}>
      <WaterGlass pct={pct} pouring={pouring} size={compact ? 90 : 140} />
      <div className={compact ? '' : 'mt-3 text-center'}>
        <p className="text-[18px] font-[var(--font-mono)]" style={{ color: 'var(--color-blue)' }}>
          {total}<span className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}> / {target} ml</span>
        </p>
        <p className="text-[11px] mb-2" style={{ color: 'var(--color-text-secondary)' }}>{glasses} glasses today</p>
        <div className="flex items-center gap-2 justify-center">
          <Button size="sm" variant="secondary" onClick={removeGlass} disabled={total <= 0} aria-label="Remove a glass">
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" onClick={pour}>
            <Droplets className="h-3.5 w-3.5" /> Pour a glass
          </Button>
          <Button size="sm" variant="secondary" onClick={pour} aria-label="Add a glass">
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
