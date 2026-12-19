import { useLiveQuery } from 'dexie-react-hooks'
import {
  Trophy, Lock, Sprout, Flame, ListChecks, BookOpen, Timer, NotebookPen, Target, Flower2, Trees, Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { ACHIEVEMENTS } from '@/lib/achievements'
import { db } from '@/lib/db/db'
import { format } from 'date-fns'

const ICONS: Record<string, LucideIcon> = {
  sprout: Sprout, flame: Flame, 'list-checks': ListChecks, 'book-open': BookOpen, timer: Timer,
  'notebook-pen': NotebookPen, target: Target, 'flower-2': Flower2, trees: Trees, sparkles: Sparkles,
}

function iconFor(name: string): LucideIcon {
  return ICONS[name] ?? Trophy
}

export default function AchievementsPage() {
  const userId = useCurrentUserId()
  const unlocked = useLiveQuery(
    () => (userId ? db.achievements.where('userId').equals(userId).toArray() : []),
    [userId],
  )
  const unlockedMap = new Map((unlocked ?? []).map((a) => [a.key, a]))

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Achievements</h2>
        <p className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>
          {unlockedMap.size} of {ACHIEVEMENTS.length} unlocked
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {ACHIEVEMENTS.map((def) => {
          const entry = unlockedMap.get(def.key)
          const Icon = iconFor(def.icon)
          return (
            <Card key={def.key} className="flex items-start gap-3.5 !p-4" style={{ opacity: entry ? 1 : 0.55 }}>
              <div
                className="h-10 w-10 rounded-xl grid place-items-center shrink-0"
                style={{ background: entry ? 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))' : 'var(--color-hover)' }}
              >
                {entry ? <Icon className="h-5 w-5" style={{ color: 'var(--color-bg)' }} /> : <Lock className="h-4 w-4" style={{ color: 'var(--color-text-secondary)' }} />}
              </div>
              <div className="min-w-0">
                <p className="text-[13.5px] font-medium">{def.title}</p>
                <p className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>{def.description}</p>
                {entry && (
                  <p className="text-[10.5px] mt-1 font-[var(--font-mono)]" style={{ color: 'var(--color-success)' }}>
                    Unlocked {format(new Date(entry.unlockedAt), 'd MMM yyyy')}
                  </p>
                )}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
