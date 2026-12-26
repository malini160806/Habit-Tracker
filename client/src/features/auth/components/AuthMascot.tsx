import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useTransform, type MotionValue } from 'framer-motion'
import type { MascotPose } from '../hooks/useMascotAnimation'

const MOUTH_PATHS: Record<string, string> = {
  neutral: 'M 86 128 Q 100 136 114 128',
  smile: 'M 84 126 Q 100 142 116 126',
  bigSmile: 'M 80 122 Q 100 150 120 122 Q 100 136 80 122 Z',
  concerned: 'M 86 132 Q 100 124 114 132',
  shy: 'M 90 128 Q 100 134 110 128',
}

interface AuthMascotProps {
  pose: MascotPose
  bubble: string | null
  size?: number
  /** Spring-smoothed pointer offsets in roughly [-1, 1], from usePointerTracking. */
  pointerX: MotionValue<number>
  pointerY: MotionValue<number>
}

/**
 * Life OS's signature garden companion — an original layered-SVG character (not an
 * emoji). Pose is driven entirely by form *state* passed in from useMascotAnimation;
 * this component never receives password values, only booleans/labels that are
 * already safe to render (see that hook's doc comment).
 */
export function AuthMascot({ pose, bubble, size = 200, pointerX, pointerY }: AuthMascotProps) {
  const prefersReducedMotion = useReducedMotion()
  const [blink, setBlink] = useState(false)
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const eyesCovered = pose === 'shy'
  const celebrating = pose === 'celebrating-login' || pose === 'celebrating-register'

  // Idle blinking: a rare, lightweight setState (every ~3.5-6.5s) — not a per-frame
  // loop — paused for reduced motion and while the tab is hidden.
  useEffect(() => {
    if (prefersReducedMotion || eyesCovered || celebrating) return
    function scheduleBlink() {
      const delay = 3500 + Math.random() * 3000
      idleTimer.current = setTimeout(() => {
        if (document.visibilityState !== 'visible') return scheduleBlink()
        setBlink(true)
        setTimeout(() => setBlink(false), 140)
        scheduleBlink()
      }, delay)
    }
    scheduleBlink()
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current)
    }
  }, [prefersReducedMotion, eyesCovered, celebrating])

  const pupilX = useTransform(pointerX, (v) => v * 3.5)
  const pupilY = useTransform(pointerY, (v) => v * 2.5)
  const headRotate = useTransform(pointerX, (v) => v * 4)

  const mouthKey =
    pose === 'celebrating-login' || pose === 'celebrating-register' ? 'bigSmile'
    : pose === 'greeting' ? 'smile'
    : pose === 'concerned' ? 'concerned'
    : pose === 'shy' ? 'shy'
    : 'neutral'

  const browVariant =
    pose === 'concerned' ? 'concerned'
    : pose === 'curious' || pose === 'thinking' ? 'raised'
    : pose === 'greeting' || celebrating ? 'happy'
    : 'neutral'

  return (
    <div className="relative select-none" style={{ width: size, height: size * 1.1 }} aria-hidden>
      <AnimatePresence>
        {bubble && (
          <motion.div
            key={bubble}
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.94 }}
            transition={{ duration: 0.25 }}
            className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full max-w-[220px] text-center rounded-xl px-3 py-1.5 text-[12.5px] font-medium z-10"
            style={{ background: 'var(--color-card)', color: 'var(--color-text)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
          >
            {bubble}
            <span
              className="absolute left-1/2 -bottom-[5px] -translate-x-1/2 h-2.5 w-2.5 rotate-45"
              style={{ background: 'var(--color-card)', borderRight: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.svg
        viewBox="0 0 200 220"
        width={size}
        height={size * 1.1}
        style={{ rotate: prefersReducedMotion ? 0 : headRotate }}
        animate={prefersReducedMotion ? undefined : { y: [0, -4, 0] }}
        transition={prefersReducedMotion ? undefined : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <defs>
          <linearGradient id="mascot-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--color-success)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--color-primary-dim)' }} />
          </linearGradient>
        </defs>

        <ellipse cx="100" cy="206" rx="46" ry="8" fill="rgba(0,0,0,0.18)" />

        {/* Leaves */}
        <motion.path
          d="M 78 48 C 55 38 48 12 58 2 C 70 14 74 36 78 48 Z"
          fill="var(--color-success)"
          animate={prefersReducedMotion ? undefined : { rotate: celebrating ? -18 : [-6, -12, -6] }}
          style={{ transformOrigin: '78px 48px' }}
          transition={prefersReducedMotion ? undefined : { duration: celebrating ? 0.5 : 4.2, repeat: celebrating ? 0 : Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M 122 48 C 145 38 152 12 142 2 C 130 14 126 36 122 48 Z"
          fill="var(--color-primary)"
          animate={prefersReducedMotion ? undefined : { rotate: celebrating ? 18 : [6, 12, 6] }}
          style={{ transformOrigin: '122px 48px' }}
          transition={prefersReducedMotion ? undefined : { duration: celebrating ? 0.5 : 4.0, repeat: celebrating ? 0 : Infinity, ease: 'easeInOut', delay: 0.2 }}
        />

        {/* Body */}
        <motion.path
          d="M 100 44
             C 142 44 168 78 166 118
             C 164 162 136 196 100 196
             C 64 196 36 162 34 118
             C 32 78 58 44 100 44 Z"
          fill="url(#mascot-body)"
          animate={prefersReducedMotion ? undefined : { scaleY: [1, 1.018, 1] }}
          style={{ transformOrigin: '100px 196px' }}
          transition={prefersReducedMotion ? undefined : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Cheeks */}
        {(pose === 'greeting' || celebrating) && (
          <>
            <circle cx="68" cy="128" r="9" fill="var(--color-pink)" opacity="0.45" />
            <circle cx="132" cy="128" r="9" fill="var(--color-pink)" opacity="0.45" />
          </>
        )}

        {/* Eyebrows */}
        <motion.path
          d="M 72 96 Q 80 90 88 96"
          stroke="var(--color-bg)" strokeWidth="3.2" strokeLinecap="round" fill="none"
          animate={{
            d: browVariant === 'concerned' ? 'M 72 92 Q 80 98 88 94'
              : browVariant === 'raised' ? 'M 72 88 Q 80 82 88 88'
              : browVariant === 'happy' ? 'M 72 90 Q 80 84 88 90'
              : 'M 72 96 Q 80 90 88 96',
          }}
          transition={{ duration: 0.3 }}
        />
        <motion.path
          d="M 112 96 Q 120 90 128 96"
          stroke="var(--color-bg)" strokeWidth="3.2" strokeLinecap="round" fill="none"
          animate={{
            d: browVariant === 'concerned' ? 'M 112 94 Q 120 98 128 92'
              : browVariant === 'raised' ? 'M 112 88 Q 120 82 128 88'
              : browVariant === 'happy' ? 'M 112 90 Q 120 84 128 90'
              : 'M 112 96 Q 120 90 128 96',
          }}
          transition={{ duration: 0.3 }}
        />

        {/* Eyes */}
        {!eyesCovered && (
          <g>
            <ellipse cx="80" cy="112" rx="11" ry={blink ? 1 : 13} fill="var(--color-bg)" style={{ transition: 'ry 0.1s' }} />
            <ellipse cx="120" cy="112" rx="11" ry={blink ? 1 : 13} fill="var(--color-bg)" style={{ transition: 'ry 0.1s' }} />
            {!blink && (
              <>
                <motion.circle cx="80" cy="112" r="5" fill="var(--color-card)" style={{ x: pupilX, y: pupilY }} />
                <motion.circle cx="120" cy="112" r="5" fill="var(--color-card)" style={{ x: pupilX, y: pupilY }} />
                <circle cx="82.5" cy="109.5" r="1.6" fill="var(--color-text)" opacity="0.8" />
                <circle cx="122.5" cy="109.5" r="1.6" fill="var(--color-text)" opacity="0.8" />
              </>
            )}
          </g>
        )}

        {/* Mouth */}
        <AnimatePresence mode="wait">
          <motion.path
            key={mouthKey}
            d={MOUTH_PATHS[mouthKey]}
            stroke="var(--color-bg)"
            strokeWidth="3"
            strokeLinecap="round"
            fill={mouthKey === 'bigSmile' ? 'var(--color-bg)' : 'none'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          />
        </AnimatePresence>

        {/* Hands — rest at the sides, rise to meet over the eyes for the 'shy' pose */}
        <motion.g
          animate={eyesCovered ? { x: 28, y: -38, rotate: -18 } : { x: 0, y: 0, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        >
          <ellipse cx="46" cy="148" rx="14" ry="17" fill="var(--color-success)" />
        </motion.g>
        <motion.g
          animate={eyesCovered ? { x: -28, y: -38, rotate: 18 } : { x: 0, y: 0, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.03 }}
        >
          <ellipse cx="154" cy="148" rx="14" ry="17" fill="var(--color-primary)" />
        </motion.g>

        {/* Celebration sparkles */}
        <AnimatePresence>
          {celebrating && (
            <motion.g initial="hidden" animate="show" exit="hidden">
              {[
                { x: 40, y: 60 }, { x: 160, y: 55 }, { x: 30, y: 150 }, { x: 172, y: 140 }, { x: 100, y: 20 },
              ].map((p, i) => (
                <motion.path
                  key={i}
                  d={`M ${p.x} ${p.y - 6} L ${p.x + 2} ${p.y - 2} L ${p.x + 6} ${p.y} L ${p.x + 2} ${p.y + 2} L ${p.x} ${p.y + 6} L ${p.x - 2} ${p.y + 2} L ${p.x - 6} ${p.y} L ${p.x - 2} ${p.y - 2} Z`}
                  fill="var(--color-secondary)"
                  initial={{ opacity: 0, scale: 0, y: p.y + 6 }}
                  animate={{ opacity: [0, 1, 0], scale: [0, 1, 0.8], y: p.y - 10 }}
                  transition={{ duration: 1.1, delay: i * 0.08, repeat: Infinity, repeatDelay: 0.6 }}
                />
              ))}
            </motion.g>
          )}
        </AnimatePresence>
      </motion.svg>
    </div>
  )
}
