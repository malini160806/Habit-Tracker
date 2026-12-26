import { motion, useReducedMotion, useTransform, type MotionValue } from 'framer-motion'
import { useSettings } from '@/lib/hooks/useCurrentUser'

interface AuthGardenProps {
  /** Subtle compositional variation: 'register' leans on fresh seedlings, 'celebrate'
   *  blooms extra flowers — purely decorative, independent of real garden/XP data. */
  stage: 'login' | 'register' | 'celebrate'
  pointerX: MotionValue<number>
  pointerY: MotionValue<number>
}

/**
 * The illustrated environment behind the mascot — layered SVG shapes only (no raster
 * images), theme-aware (a warm daytime scene in light mode, a moonlit one in dark —
 * see useSettings for which is active) with gentle pointer-driven parallax between
 * the sky/cloud layer and the ground/plant layer.
 */
export function AuthGarden({ stage, pointerX, pointerY }: AuthGardenProps) {
  const settings = useSettings()
  const isLight = settings?.theme === 'warm-light'
  const prefersReducedMotion = useReducedMotion()

  const skyX = useTransform(pointerX, (v) => v * -6)
  const skyY = useTransform(pointerY, (v) => v * -4)
  const groundX = useTransform(pointerX, (v) => v * 3)

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <svg viewBox="0 0 800 900" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
        <defs>
          <linearGradient id="auth-sky" x1="0" y1="0" x2="0" y2="1">
            {isLight ? (
              <>
                <stop offset="0%" stopColor="#FDF2E9" />
                <stop offset="100%" stopColor="#F1EDFF" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#15112A" />
                <stop offset="100%" stopColor="#0E0D18" />
              </>
            )}
          </linearGradient>
          <linearGradient id="auth-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isLight ? '#E4F3E6' : '#1B1A30'} />
            <stop offset="100%" stopColor={isLight ? '#D3ECD8' : '#171526'} />
          </linearGradient>
        </defs>

        <rect width="800" height="900" fill="url(#auth-sky)" />

        {/* Sky layer: sun/moon + stars/clouds — parallaxes opposite to the ground */}
        <motion.g style={prefersReducedMotion ? undefined : { x: skyX, y: skyY }}>
          {isLight ? (
            <>
              <circle cx="640" cy="160" r="70" fill="#FFE8B8" opacity="0.8" />
              {[
                { x: 120, y: 120, r: 30 }, { x: 180, y: 110, r: 38 }, { x: 240, y: 130, r: 26 },
                { x: 520, y: 90, r: 24 }, { x: 570, y: 100, r: 32 },
              ].map((c, i) => (
                <ellipse key={i} cx={c.x} cy={c.y} rx={c.r} ry={c.r * 0.6} fill="#FFFFFF" opacity="0.85" />
              ))}
            </>
          ) : (
            <>
              <path d="M 600 100 A 60 60 0 1 0 600 220 A 46 46 0 1 1 600 100 Z" fill="#F3E9C9" opacity="0.9" />
              {Array.from({ length: 28 }, (_, i) => {
                const x = (i * 97) % 800
                const y = (i * 53) % 320
                return <circle key={i} cx={x} cy={y + 20} r={i % 5 === 0 ? 2 : 1} fill="#F8F7FF" opacity={0.5 + (i % 3) * 0.15} />
              })}
            </>
          )}
        </motion.g>

        {/* Ground + plants layer */}
        <motion.g style={prefersReducedMotion ? undefined : { x: groundX }}>
          <path d="M 0 620 Q 400 560 800 630 L 800 900 L 0 900 Z" fill="url(#auth-ground)" />

          {/* Garden stones */}
          <ellipse cx="110" cy="760" rx="34" ry="14" fill={isLight ? '#DDD6C6' : '#2A2740'} />
          <ellipse cx="690" cy="800" rx="42" ry="16" fill={isLight ? '#DDD6C6' : '#2A2740'} />

          {/* Grass tufts */}
          {Array.from({ length: 14 }, (_, i) => {
            const x = 20 + i * 58
            const y = 650 + ((i * 37) % 60)
            const color = i % 2 === 0 ? 'var(--color-success)' : 'var(--color-primary)'
            return (
              <path
                key={i}
                d={`M ${x} ${y + 24} Q ${x - 6} ${y} ${x} ${y - 14} Q ${x + 6} ${y} ${x} ${y + 24} Z`}
                fill={color}
                opacity={0.55}
              />
            )
          })}

          {/* Plants: more seedlings for 'register', more blooms for 'celebrate' */}
          {Array.from({ length: stage === 'register' ? 7 : 5 }, (_, i) => {
            const x = 70 + i * 100
            const y = 700 + ((i * 41) % 50)
            const bloom = stage === 'celebrate' || (stage === 'login' && i % 2 === 0)
            return (
              <g key={i}>
                <path d={`M ${x} ${y + 30} Q ${x} ${y} ${x} ${y - 30}`} stroke="var(--color-success)" strokeWidth="3" fill="none" strokeLinecap="round" />
                {bloom ? (
                  <g transform={`translate(${x} ${y - 36})`}>
                    {[0, 72, 144, 216, 288].map((a) => (
                      <ellipse key={a} rx="7" ry="4" fill="var(--color-pink)" opacity="0.85" transform={`rotate(${a}) translate(8 0)`} />
                    ))}
                    <circle r="4.5" fill="var(--color-secondary)" />
                  </g>
                ) : (
                  <ellipse cx={x} cy={y - 32} rx="10" ry="6" fill="var(--color-success)" />
                )}
              </g>
            )
          })}

          {/* Fireflies (dark theme only) */}
          {!isLight && (
            <>
              {[{ x: 150, y: 560 }, { x: 420, y: 520 }, { x: 650, y: 600 }].map((f, i) => (
                <motion.circle
                  key={i}
                  cx={f.x}
                  cy={f.y}
                  r="3"
                  fill="var(--color-secondary)"
                  animate={prefersReducedMotion ? undefined : { opacity: [0.2, 1, 0.2], y: [f.y, f.y - 14, f.y] }}
                  transition={prefersReducedMotion ? undefined : { duration: 3 + i, repeat: Infinity, ease: 'easeInOut', delay: i * 0.6 }}
                />
              ))}
            </>
          )}

          {/* Butterflies (light theme only) */}
          {isLight && (
            <motion.g
              animate={prefersReducedMotion ? undefined : { x: [0, 18, 0], y: [0, -10, 0] }}
              transition={prefersReducedMotion ? undefined : { duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path d="M 520 660 Q 508 648 498 656 Q 508 662 520 660 Z" fill="var(--color-pink)" opacity="0.8" />
              <path d="M 520 660 Q 532 648 542 656 Q 532 662 520 660 Z" fill="var(--color-primary)" opacity="0.8" />
            </motion.g>
          )}
        </motion.g>
      </svg>
    </div>
  )
}
