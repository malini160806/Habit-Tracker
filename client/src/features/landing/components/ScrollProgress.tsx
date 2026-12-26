import { motion, useScroll, useSpring } from 'framer-motion'

/** A thin gradient bar pinned to the very top of the viewport reflecting scroll
 *  position — `useScroll` tracks document scroll progress as a motion value (no
 *  React state, no per-scroll re-renders) and `useSpring` smooths it so it moves
 *  fluidly in both directions rather than jumping. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 40, mass: 0.3 })

  return (
    <motion.div
      aria-hidden
      className="fixed top-0 left-0 right-0 h-[3px] z-[60] origin-left"
      style={{ scaleX, background: 'linear-gradient(90deg, var(--color-primary), var(--color-blue), var(--color-success))' }}
    />
  )
}
