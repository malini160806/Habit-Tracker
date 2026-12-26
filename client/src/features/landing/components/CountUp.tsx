import { useEffect, useRef } from 'react'
import { useInView, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'

/** Animates a number counting up from 0 once it scrolls into view, using a spring
 *  motion value (not per-frame React state) — respects reduced motion by rendering
 *  the final value immediately instead of animating. */
export function CountUp({ value, suffix = '', duration = 1.1 }: { value: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const prefersReducedMotion = useReducedMotion()
  const motionVal = useMotionValue(0)
  const spring = useSpring(motionVal, { duration, bounce: 0 })

  useEffect(() => {
    if (inView) motionVal.set(value)
  }, [inView, value, motionVal])

  useEffect(() => {
    if (!ref.current) return
    if (prefersReducedMotion) {
      ref.current.textContent = `${value}${suffix}`
      return
    }
    const unsubscribe = spring.on('change', (v) => {
      if (ref.current) ref.current.textContent = `${Math.round(v)}${suffix}`
    })
    return unsubscribe
  }, [spring, prefersReducedMotion, value, suffix])

  return <span ref={ref}>0{suffix}</span>
}
