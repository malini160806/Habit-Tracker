import { useEffect } from 'react'
import { useSettings } from '@/lib/hooks/useCurrentUser'

/** Applies the active theme + motion preference to the document root. */
export function ThemeEffect() {
  const settings = useSettings()

  useEffect(() => {
    const root = document.documentElement
    const theme = settings?.theme ?? 'midnight-garden'
    if (theme === 'midnight-garden') {
      root.removeAttribute('data-theme')
    } else {
      root.setAttribute('data-theme', theme)
    }
  }, [settings?.theme])

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const shouldReduce = settings?.reducedMotion ?? prefersReduced
    document.documentElement.classList.toggle('reduce-motion', !!shouldReduce)
    document.documentElement.classList.toggle('force-motion', settings ? !settings.reducedMotion : false)
  }, [settings?.reducedMotion, settings])

  return null
}
