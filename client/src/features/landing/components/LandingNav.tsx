import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, Menu, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ThemeToggle } from './ThemeToggle'

const SECTIONS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'explore', label: 'Explore' },
  { id: 'faq', label: 'FAQ' },
]

export function LandingNav() {
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('home')
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id)
        }
      },
      { rootMargin: '-40% 0px -55% 0px' },
    )
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])

  function goTo(id: string) {
    setMobileOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <header
      className="fixed top-0 inset-x-0 z-50 flex justify-center px-4"
      style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top))' }}
    >
      <nav
        className="w-full max-w-[1100px] flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 transition-all duration-300 border"
        style={{
          background: scrolled ? 'color-mix(in srgb, var(--color-card) 80%, transparent)' : 'transparent',
          borderColor: scrolled ? 'var(--color-border)' : 'transparent',
          backdropFilter: scrolled ? 'blur(14px)' : 'none',
          boxShadow: scrolled ? 'var(--shadow-soft)' : 'none',
        }}
      >
        <button type="button" onClick={() => goTo('home')} className="flex items-center gap-2 shrink-0">
          <div
            className="h-8 w-8 rounded-xl grid place-items-center"
            style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))' }}
          >
            <Sparkles className="h-4 w-4" style={{ color: 'var(--color-bg)' }} />
          </div>
          <span className="text-[14.5px] hidden sm:inline" style={{ fontFamily: 'var(--font-display)' }}>Life OS 2027</span>
        </button>

        <div className="hidden lg:flex items-center gap-1 text-[13px]">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => goTo(s.id)}
              className="relative px-3 py-1.5 rounded-lg transition-colors"
              style={{ color: active === s.id ? 'var(--color-text)' : 'var(--color-text-secondary)' }}
            >
              {s.label}
              {active === s.id && (
                <motion.span
                  layoutId="landing-nav-active"
                  className="absolute left-3 right-3 -bottom-0.5 h-[2px] rounded-full"
                  style={{ background: 'var(--color-primary)' }}
                />
              )}
            </button>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-2 shrink-0">
          <ThemeToggle />
          <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>Login</Button>
          <Button size="sm" onClick={() => navigate('/register')}>Get Started Free</Button>
        </div>

        <button
          type="button"
          className="md:hidden rounded-lg p-2"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="md:hidden fixed top-[calc(64px+env(safe-area-inset-top))] inset-x-4 z-50 rounded-2xl border p-3 flex flex-col gap-1"
            style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
          >
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => goTo(s.id)}
                className="text-left px-3 py-2.5 rounded-lg text-[14px]"
                style={{ color: active === s.id ? 'var(--color-primary)' : 'var(--color-text)' }}
              >
                {s.label}
              </button>
            ))}
            <div className="h-px my-1.5" style={{ background: 'var(--color-border)' }} />
            <div className="flex items-center justify-between px-1">
              <ThemeToggle />
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => { setMobileOpen(false); navigate('/login') }}>Login</Button>
                <Button size="sm" onClick={() => { setMobileOpen(false); navigate('/register') }}>Get Started</Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
