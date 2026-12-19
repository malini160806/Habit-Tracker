import { useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Lock, Check } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { TreeSvg } from './TreeSvg'
import { useCurrentUser, useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { TREE_LEVELS, xpProgress } from '@/lib/xp'
import { db } from '@/lib/db/db'
import { checkAndUnlockAchievements } from '@/lib/achievements'

export default function ForestPage() {
  const user = useCurrentUser()
  const userId = useCurrentUserId()
  const progress = xpProgress(user?.xp ?? 0)
  const xpHistory = useLiveQuery(
    () => (userId ? db.xpTransactions.where('userId').equals(userId).reverse().sortBy('createdAt') : []),
    [userId],
  )

  useEffect(() => {
    if (userId) void checkAndUnlockAchievements(userId)
  }, [userId])

  if (!user) return null

  return (
    <div className="space-y-6">
      <Card className="flex flex-col md:flex-row items-center gap-6 md:gap-10 !p-7">
        <TreeSvg level={progress.current.level} size={200} />
        <div className="flex-1 w-full">
          <p className="text-[12px] uppercase tracking-widest mb-1" style={{ color: 'var(--color-primary)' }}>
            Level {progress.current.level} of {TREE_LEVELS.length}
          </p>
          <h2 className="text-[26px] mb-2" style={{ fontFamily: 'var(--font-display)' }}>{progress.current.name}</h2>
          <p className="text-[13px] mb-4" style={{ color: 'var(--color-text-secondary)' }}>
            Your forest grows with every habit, task, and focused session. Keep nurturing it.
          </p>
          <div className="h-2.5 rounded-full overflow-hidden mb-1.5" style={{ background: 'var(--color-border)' }}>
            <div className="h-full rounded-full" style={{ width: `${progress.pct}%`, background: 'linear-gradient(90deg, var(--color-primary), var(--color-secondary))' }} />
          </div>
          <div className="flex justify-between text-[12px] font-[var(--font-mono)]" style={{ color: 'var(--color-text-secondary)' }}>
            <span>{user.xp} XP</span>
            <span>{progress.next ? `${progress.next.xpRequired} XP for ${progress.next.name}` : 'Max level reached'}</span>
          </div>
        </div>
      </Card>

      <div>
        <h3 className="text-[16px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Forest collection</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {TREE_LEVELS.map((l) => {
            const unlocked = progress.current.level >= l.level
            return (
              <Card key={l.level} className={`!p-3.5 flex flex-col items-center text-center ${unlocked ? '' : 'opacity-50'}`}>
                <div className="h-[86px] flex items-end justify-center">
                  {unlocked ? <TreeSvg level={l.level} size={84} falling={false} /> : <Lock className="h-6 w-6 mb-6" style={{ color: 'var(--color-text-secondary)' }} />}
                </div>
                <p className="text-[12px] font-medium mt-1">{l.name}</p>
                <p className="text-[10.5px] font-[var(--font-mono)]" style={{ color: 'var(--color-text-secondary)' }}>Lv.{l.level}</p>
              </Card>
            )
          })}
        </div>
      </div>

      <div>
        <h3 className="text-[16px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Recent XP activity</h3>
        <Card className="!p-0 divide-y" style={{ borderColor: 'var(--color-border)' }}>
          {(xpHistory ?? []).slice(0, 12).map((tx) => (
            <div key={tx.id} className="flex items-center justify-between px-4 py-3" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-2.5">
                <Check className="h-3.5 w-3.5" style={{ color: 'var(--color-success)' }} />
                <span className="text-[12.5px]">{tx.reason}</span>
              </div>
              <span className="text-[12.5px] font-[var(--font-mono)]" style={{ color: 'var(--color-secondary)' }}>+{tx.amount} XP</span>
            </div>
          ))}
          {(xpHistory ?? []).length === 0 && (
            <p className="text-[12.5px] px-4 py-6 text-center" style={{ color: 'var(--color-text-secondary)' }}>
              No XP earned yet — complete a habit or task to get started.
            </p>
          )}
        </Card>
      </div>
    </div>
  )
}
