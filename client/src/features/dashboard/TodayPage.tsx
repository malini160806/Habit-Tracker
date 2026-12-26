import { useState } from 'react'
import { Flame, Sparkles } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { useCurrentUser, useCurrentUserId, useSettings } from '@/lib/hooks/useCurrentUser'
import { greeting, todayKey } from '@/lib/utils/dates'
import { quoteOfTheDay } from '@/lib/quotes'
import { xpProgress } from '@/lib/xp'
import { useTodayStats } from './useTodayStats'
import { GardenScene } from '@/features/garden/GardenScene'
import { useGardenPlants } from '@/features/garden/useGardenPlants'
import { timeOfDayNow, seasonForDate } from '@/features/garden/gardenLogic'
import { toggleHabitCompletion } from '@/lib/actions/habitActions'
import { useUiStore } from '@/lib/stores/uiStore'
import { WIDGET_MAP, resolveWidgetOrder } from './widgetRegistry'
import { DashboardCustomizer, CustomizeTrigger } from './DashboardCustomizer'
import { useWorkspace } from '@/lib/hooks/useWorkspace'
import { ModuleSummaryWidget } from '@/features/moduleBuilder/ModuleSummaryWidget'
import { format } from 'date-fns'

export default function TodayPage() {
  const user = useCurrentUser()
  const userId = useCurrentUserId()
  const settings = useSettings()
  const [customizeOpen, setCustomizeOpen] = useState(false)
  const stats = useTodayStats(userId)
  const progress = xpProgress(user?.xp ?? 0)
  const { plants } = useGardenPlants(userId, todayKey())
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const pushToast = useUiStore((s) => s.pushToast)
  const { allModules } = useWorkspace()
  const dashboardModules = allModules.filter((m) => m.showOnDashboard)

  async function handlePlantClick(habitId: string) {
    const plant = plants.find((p) => p.habit.id === habitId)
    if (!plant) return
    const result = await toggleHabitCompletion(plant.habit)
    if (result.xpAwarded > 0) {
      pushCelebration({ kind: 'xp', payload: { amount: result.xpAwarded } })
    }
    if (result.allHabitsBonus > 0) {
      pushCelebration({ kind: 'confetti' })
      pushToast({ message: 'All daily habits complete! +50 XP', variant: 'xp' })
    }
  }

  if (!user) return null

  const order = resolveWidgetOrder(settings?.dashboardWidgetOrder ?? [])
  const hidden = new Set(settings?.hiddenWidgets ?? [])
  const visibleWidgets = order.filter((id) => WIDGET_MAP.has(id) && !hidden.has(id))
  const showGreeting = !hidden.has('hero-greeting')
  const showStats = !hidden.has('hero-stats')
  const showGarden = !hidden.has('hero-garden')

  return (
    <div className="space-y-6">
      {(showGreeting || showStats) && (
        <Card className="relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            {showGreeting ? (
              <div className="min-w-0">
                <p className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>
                  {format(new Date(), 'EEEE, d MMMM yyyy · h:mm a')}
                </p>
                <h1 className="text-[26px] md:text-[30px] mt-0.5 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
                  {greeting()}, {user.name}
                </h1>
                <p className="text-[13.5px] italic max-w-[440px]" style={{ color: 'var(--color-text-secondary)' }}>
                  “{quoteOfTheDay()}”
                </p>
              </div>
            ) : <div />}

            {showStats && (
              <div className="flex items-center gap-5 shrink-0">
                <div className="text-center">
                  <div className="flex items-center gap-1.5 justify-center mb-0.5" style={{ color: 'var(--color-secondary)' }}>
                    <Flame className="h-4 w-4" />
                    <span className="text-[18px] font-[var(--font-mono)]">{stats.bestStreak}</span>
                  </div>
                  <p className="text-[10.5px]" style={{ color: 'var(--color-text-secondary)' }}>day streak</p>
                </div>

                <div className="text-center">
                  <div className="flex items-center gap-1.5 justify-center mb-0.5" style={{ color: 'var(--color-primary)' }}>
                    <Sparkles className="h-4 w-4" />
                    <span className="text-[18px] font-[var(--font-mono)]">Lv.{progress.current.level}</span>
                  </div>
                  <p className="text-[10.5px]" style={{ color: 'var(--color-text-secondary)' }}>{user.xp} XP</p>
                </div>

                <ProgressRing pct={stats.completionPct} size={76} stroke={7}>
                  <span className="text-[15px] font-[var(--font-mono)]">{stats.completionPct}%</span>
                </ProgressRing>
              </div>
            )}
          </div>
        </Card>
      )}

      {showGarden && (
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[15px]" style={{ fontFamily: 'var(--font-display)' }}>Your garden today</h2>
          </div>
          <GardenScene plants={plants} timeOfDay={timeOfDayNow()} season={seasonForDate(new Date())} height={260} onPlantClick={handlePlantClick} />
        </div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-[15px]" style={{ fontFamily: 'var(--font-display)' }}>Your dashboard</h2>
        <CustomizeTrigger onClick={() => setCustomizeOpen(true)} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-fr">
        {visibleWidgets.map((id) => {
          const def = WIDGET_MAP.get(id)!
          const size = settings?.widgetSizes[id] ?? def.defaultSize
          return (
            <div key={id} className={size === 'wide' ? 'sm:col-span-2' : ''}>
              <def.Component />
            </div>
          )
        })}
      </div>

      {dashboardModules.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-fr">
          {dashboardModules.map((m) => <ModuleSummaryWidget key={m.id} module={m} />)}
        </div>
      )}

      {settings && <DashboardCustomizer open={customizeOpen} onClose={() => setCustomizeOpen(false)} settings={settings} />}
    </div>
  )
}
