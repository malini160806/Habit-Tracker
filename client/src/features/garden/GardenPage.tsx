import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Flower2, Sparkles, Flame } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { GardenScene } from './GardenScene'
import { useGardenPlants } from './useGardenPlants'
import { seasonForDate, timeOfDayNow } from './gardenLogic'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { toggleHabitCompletion } from '@/lib/actions/habitActions'
import { todayKey, daysAgoKey, parseDayKey } from '@/lib/utils/dates'
import { format } from 'date-fns'
import { Link } from 'react-router-dom'

export default function GardenPage() {
  const userId = useCurrentUserId()
  const [offset, setOffset] = useState(0) // days ago
  const dateKey = offset === 0 ? todayKey() : daysAgoKey(offset)
  const date = parseDayKey(dateKey)
  const season = seasonForDate(date)
  const timeOfDay = offset === 0 ? timeOfDayNow() : 'afternoon'
  const { plants, loading } = useGardenPlants(userId, dateKey)
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const pushToast = useUiStore((s) => s.pushToast)

  const label = useMemo(() => {
    if (offset === 0) return 'Today'
    if (offset === 1) return 'Yesterday'
    return format(date, 'EEEE, d MMM yyyy')
  }, [offset, date])

  async function handlePlantClick(habitId: string) {
    if (offset !== 0) {
      pushToast({ message: "You're viewing a past day — head to Today to water this plant.", variant: 'info' })
      return
    }
    const plant = plants.find((p) => p.habit.id === habitId)
    if (!plant) return
    const result = await toggleHabitCompletion(plant.habit, dateKey)
    if (result.xpAwarded > 0) {
      pushCelebration({ kind: 'xp', payload: { amount: result.xpAwarded } })
      pushToast({ message: `${plant.habit.name} watered`, variant: 'success' })
    }
    if (result.allHabitsBonus > 0) {
      pushCelebration({ kind: 'confetti' })
      pushToast({ message: 'All daily habits complete! +50 XP', variant: 'xp' })
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>My Garden</h2>
          <p className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>
            {label} · <span className="capitalize">{season}</span> · <span className="capitalize">{timeOfDay}</span>
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => setOffset((o) => o + 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setOffset(0)} disabled={offset === 0}>
            Today
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setOffset((o) => Math.max(0, o - 1))} disabled={offset === 0}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {!loading && plants.length === 0 ? (
        <Card>
          <EmptyState
            icon={Flower2}
            title="Your garden is waiting"
            description="Create your first habit and plant its seed here."
            action={<Link to="/habits"><Button size="sm">Create a habit</Button></Link>}
          />
        </Card>
      ) : (
        <GardenScene plants={plants} timeOfDay={timeOfDay} season={season} height={340} onPlantClick={handlePlantClick} />
      )}

      {plants.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {plants.map((p) => (
            <Card key={p.habit.id} className="!p-3.5 flex items-center gap-3">
              <div
                className="h-9 w-9 rounded-full grid place-items-center shrink-0"
                style={{ background: p.completedOnDate ? 'var(--color-success)' : 'var(--color-hover)' }}
              >
                <Sparkles className="h-4 w-4" style={{ color: p.completedOnDate ? 'var(--color-bg)' : 'var(--color-text-secondary)' }} />
              </div>
              <div className="min-w-0">
                <p className="text-[12.5px] font-medium truncate">{p.habit.name}</p>
                <p className="text-[11px] capitalize flex items-center gap-1" style={{ color: 'var(--color-text-secondary)' }}>
                  {p.stage.replace('-', ' ')} · <Flame className="h-3 w-3" style={{ color: 'var(--color-secondary)' }} /> {p.streak}d
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
