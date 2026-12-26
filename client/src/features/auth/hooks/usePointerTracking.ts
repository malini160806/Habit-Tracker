import { useEffect, useRef } from 'react'
import { useMotionValue, useReducedMotion, useSpring } from 'framer-motion'

/**
 * Tracks the pointer position as Framer Motion values (never React state) so the
 * mascot's eyes/head and the garden's parallax can react to every mousemove without
 * triggering a single React re-render — required by the performance section of this
 * feature's brief. Values are normalized to roughly [-1, 1] relative to `ref`'s own
 * bounding box center, already spring-smoothed.
 *
 * Paused (frozen at center) when the tab is hidden or the user prefers reduced
 * motion, and the listener is removed on unmount.
 */
export function usePointerTracking<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 120, damping: 18, mass: 0.4 })
  const y = useSpring(rawY, { stiffness: 120, damping: 18, mass: 0.4 })
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    if (prefersReducedMotion) return
    let visible = document.visibilityState === 'visible'

    function onMove(e: PointerEvent) {
      if (!visible) return
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / (rect.width / 2 || 1)))
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / (rect.height / 2 || 1)))
      rawX.set(nx)
      rawY.set(ny)
    }

    function onVisibility() {
      visible = document.visibilityState === 'visible'
      if (!visible) {
        rawX.set(0)
        rawY.set(0)
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [prefersReducedMotion, rawX, rawY])

  return { ref, x, y }
}
