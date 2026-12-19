import { useLiveQuery } from 'dexie-react-hooks'
import { Dumbbell } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { Button } from '@/components/ui/Button'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { logExercise } from '@/lib/actions/wellnessActions'
import { todayKey } from '@/lib/utils/dates'

const TARGET_MIN = 30

export function ExerciseWidget() {
  const userId = useCurrentUserId()
  const today = todayKey()
  const pushCelebration = useUiStore((s) => s.pushCelebration)

  const total = useLiveQuery(async () => {
    if (!userId) return 0
    const logs = await db.exerciseLogs.where({ userId, date: today }).toArray()
    return logs.reduce((s, l) => s + l.durationMinutes, 0)
  }, [userId, today]) ?? 0

  async function addMinutes(minutes: number) {
    if (!userId) return
    const { xpAwarded } = await logExercise(userId, 'General', minutes)
    if (xpAwarded > 0) {
      pushCelebration({ kind: 'confetti' })
      pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
    }
  }

  return (
    <WidgetCard title="Exercise" icon={Dumbbell} accent="var(--color-pink)">
      <div className="flex items-center gap-4">
        <ProgressRing pct={(total / TARGET_MIN) * 100} size={64} stroke={6} color="var(--color-pink)">
          <span className="text-[12px] font-[var(--font-mono)]">{total}m</span>
        </ProgressRing>
        <div className="flex flex-col gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => addMinutes(15)}>+15 min</Button>
          <Button size="sm" variant="secondary" onClick={() => addMinutes(30)}>+30 min</Button>
        </div>
      </div>
    </WidgetCard>
  )
}
