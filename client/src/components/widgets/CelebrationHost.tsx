import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import confetti from 'canvas-confetti'
import { Trophy } from 'lucide-react'
import { useUiStore } from '@/lib/stores/uiStore'
import { useSettings } from '@/lib/hooks/useCurrentUser'

function fireConfetti(intensity: 'low' | 'medium' | 'high') {
  const particleCount = intensity === 'low' ? 40 : intensity === 'medium' ? 80 : 130
  confetti({
    particleCount,
    spread: 75,
    origin: { y: 0.3 },
    colors: ['#B9A0F5', '#F2CB75', '#91CEAA', '#EBA8C4', '#91B8ED'],
  })
}

export function CelebrationHost() {
  const celebrations = useUiStore((s) => s.celebrations)
  const popCelebration = useUiStore((s) => s.popCelebration)
  const settings = useSettings()
  const intensity = settings?.animationIntensity ?? 'high'
  const reduced = settings?.reducedMotion

  useEffect(() => {
    celebrations.forEach((c) => {
      if ((c.kind === 'confetti' || c.kind === 'level-up') && !reduced) {
        fireConfetti(intensity)
      }
      const timer = setTimeout(() => popCelebration(c.id), c.kind === 'level-up' ? 2600 : 1400)
      return () => clearTimeout(timer)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebrations.length])

  const xpPopups = celebrations.filter((c) => c.kind === 'xp')
  const levelUp = celebrations.find((c) => c.kind === 'level-up')
  const achievement = celebrations.find((c) => c.kind === 'achievement')

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] flex items-start justify-center">
      <AnimatePresence>
        {xpPopups.map((c, i) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 0, scale: 0.8 }}
            animate={{ opacity: 1, y: -60 - i * 6, scale: 1 }}
            exit={{ opacity: 0, y: -100 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            className="absolute top-24 font-[var(--font-mono)] text-[15px] font-semibold px-3 py-1.5 rounded-full border"
            style={{ color: 'var(--color-secondary)', background: 'var(--color-card)', borderColor: 'var(--color-border)' }}
          >
            +{String(c.payload?.amount ?? '')} XP
          </motion.div>
        ))}
      </AnimatePresence>

      <AnimatePresence>
        {levelUp && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute top-1/3 rounded-2xl border px-8 py-6 text-center"
            style={{ background: 'var(--color-card)', borderColor: 'var(--color-secondary)', boxShadow: 'var(--shadow-soft)' }}
          >
            <p className="text-[13px] uppercase tracking-widest mb-1" style={{ color: 'var(--color-secondary)' }}>Level Up!</p>
            <p className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>{String(levelUp.payload?.name ?? '')}</p>
            <p className="text-[12.5px] mt-1" style={{ color: 'var(--color-text-secondary)' }}>Level {String(levelUp.payload?.level ?? '')}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {achievement && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-20 rounded-xl border px-5 py-3 flex items-center gap-3"
            style={{ background: 'var(--color-card)', borderColor: 'var(--color-primary)' }}
          >
            <Trophy className="h-4 w-4 shrink-0" style={{ color: 'var(--color-secondary)' }} />
            <p className="text-[13.5px] font-medium">{String(achievement.payload?.title ?? 'Achievement unlocked')}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
