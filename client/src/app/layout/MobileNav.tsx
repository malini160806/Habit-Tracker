import { NavLink } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Sparkles } from 'lucide-react'
import { createPortal } from 'react-dom'
import { resolveNavGroups } from './navConfig'
import { useUiStore } from '@/lib/stores/uiStore'
import { useSettings } from '@/lib/hooks/useCurrentUser'

export function MobileNav() {
  const open = useUiStore((s) => s.mobileNavOpen)
  const setOpen = useUiStore((s) => s.setMobileNavOpen)
  const settings = useSettings()
  const navGroups = resolveNavGroups(settings ?? {})

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="absolute inset-0" style={{ background: 'rgba(5,4,10,0.6)' }} onClick={() => setOpen(false)} />
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="absolute left-0 top-0 h-full w-[270px] overflow-y-auto border-r px-3"
            style={{
              background: 'var(--color-bg-secondary)',
              borderColor: 'var(--color-border)',
              paddingTop: 'calc(1rem + env(safe-area-inset-top))',
              paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))',
            }}
          >
            <div className="flex items-center justify-between px-1.5 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl grid place-items-center" style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))' }}>
                  <Sparkles className="h-4 w-4" style={{ color: 'var(--color-bg)' }} />
                </div>
                <p style={{ fontFamily: 'var(--font-display)' }}>Life OS 2027</p>
              </div>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-[var(--color-hover)]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="space-y-5">
              {navGroups.map((group) => (
                <div key={group.title}>
                  <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
                    {group.title}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13.5px] hover:bg-[var(--color-hover)]"
                        style={({ isActive }) => ({ background: isActive ? 'var(--color-hover)' : undefined, color: isActive ? 'var(--color-primary)' : 'var(--color-text)' })}
                      >
                        <item.icon className="h-[18px] w-[18px]" />
                        <span>{item.label}</span>
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
