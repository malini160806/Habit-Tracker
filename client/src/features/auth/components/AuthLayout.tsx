import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useMotionValue } from 'framer-motion'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { ThemeToggle } from '@/features/landing/components/ThemeToggle'
import { AuthGarden } from './AuthGarden'
import { AuthMascot } from './AuthMascot'
import { AuthFloatingWidgets } from './AuthFloatingWidgets'
import { usePointerTracking } from '../hooks/usePointerTracking'
import type { MascotPose } from '../hooks/useMascotAnimation'

interface AuthLayoutProps {
  stage: 'login' | 'register' | 'celebrate'
  headline: string
  mascotPose: MascotPose
  mascotBubble: string | null
  onMascotHappy?: () => void
  children: ReactNode
}

/**
 * The full-screen split shell shared by /login and /register: an immersive
 * illustrated left panel (garden + mascot + floating widgets) and a focused form
 * panel on the right. Collapses to a single compact column on mobile rather than
 * naively shrinking the split layout (see the `lg:` breakpoint below).
 */
export function AuthLayout({ stage, headline, mascotPose, mascotBubble, onMascotHappy, children }: AuthLayoutProps) {
  const navigate = useNavigate()
  const { ref: pointerRef, x: pointerX, y: pointerY } = usePointerTracking<HTMLDivElement>()

  return (
    <div className="min-h-screen flex flex-col lg:flex-row" style={{ background: 'var(--color-bg)' }}>
      {/* Left: illustration panel — hidden on small screens in favor of the compact mobile header below */}
      <div
        ref={pointerRef}
        className="hidden lg:flex relative lg:w-[55%] min-h-[50vh] lg:min-h-screen flex-col justify-between overflow-hidden p-10 xl:p-14"
      >
        <AuthGarden stage={stage} pointerX={pointerX} pointerY={pointerY} />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl grid place-items-center" style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))' }}>
            <Sparkles className="h-5 w-5" style={{ color: 'var(--color-bg)' }} />
          </div>
          <span className="text-[15px]" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}>Life OS 2027</span>
        </div>

        <div className="relative z-10 flex-1 flex items-center justify-center">
          <AuthMascot pose={mascotPose} bubble={mascotBubble} size={190} pointerX={pointerX} pointerY={pointerY} />
          <AuthFloatingWidgets onSampleWin={onMascotHappy} />
        </div>

        <motion.div
          key={headline}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative z-10 max-w-[420px]"
        >
          <p className="text-[26px] xl:text-[30px] font-semibold tracking-tight" style={{ color: 'var(--color-text)' }}>{headline}</p>
          <p className="mt-2 text-[14px]" style={{ color: 'var(--color-text-secondary)' }}>
            A calm, gamified home for your habits, goals and everyday growth.
          </p>
        </motion.div>
      </div>

      {/* Right: form panel (and the whole page, on mobile) */}
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 lg:px-10 lg:py-6">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-[13px]"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            <ArrowLeft className="h-4 w-4" /> Back to home
          </button>
          <div className="flex items-center gap-3">
            {/* Compact mascot + logo for mobile, where the full illustration panel is hidden */}
            <div className="lg:hidden flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg grid place-items-center" style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))' }}>
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--color-bg)' }} />
              </div>
            </div>
            <ThemeToggle />
          </div>
        </div>

        {/* Compact mobile illustration strip */}
        <div className="lg:hidden relative h-[150px] mx-5 mb-2 rounded-2xl overflow-hidden" style={{ background: 'var(--color-bg-secondary)' }}>
          <AuthGardenMobile stage={stage} />
          <div className="absolute inset-0 grid place-items-center">
            <AuthMascotMobile pose={mascotPose} bubble={mascotBubble} />
          </div>
        </div>

        <div className="flex-1 flex items-start lg:items-center justify-center px-5 pb-10 lg:p-10">
          <div className="w-full max-w-[440px]">{children}</div>
        </div>
      </div>
    </div>
  )
}

// Mobile illustration is deliberately simpler (no parallax, no floating widgets) to
// keep the keyboard-open viewport light, per the mobile-specific design requirement.
function AuthGardenMobile({ stage }: { stage: 'login' | 'register' | 'celebrate' }) {
  const bloom = stage !== 'login'
  return (
    <svg viewBox="0 0 400 150" className="absolute inset-0 h-full w-full" aria-hidden>
      <rect width="400" height="150" fill="var(--color-bg-secondary)" />
      <path d="M 0 110 Q 200 90 400 112 L 400 150 L 0 150 Z" fill="var(--color-hover)" />
      {[60, 140, 260, 340].map((x, i) => (
        <g key={x}>
          <path d={`M ${x} 130 L ${x} 108`} stroke="var(--color-success)" strokeWidth="2.5" />
          {bloom && i % 2 === 0 ? (
            <circle cx={x} cy="104" r="6" fill="var(--color-pink)" />
          ) : (
            <ellipse cx={x} cy="106" rx="7" ry="4" fill="var(--color-success)" />
          )}
        </g>
      ))}
    </svg>
  )
}

function AuthMascotMobile({ pose, bubble }: { pose: MascotPose; bubble: string | null }) {
  // Reuses the exact same mascot at a smaller size; pointer tracking is meaningless
  // on touch devices, so it's just given static (zero) motion values and keeps its
  // eyes centered instead.
  const zeroX = useMotionValue(0)
  const zeroY = useMotionValue(0)
  return <AuthMascot pose={pose} bubble={bubble} size={110} pointerX={zeroX} pointerY={zeroY} />
}
