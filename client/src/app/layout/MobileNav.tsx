import { NavLink } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Sparkles, Plus, FolderPlus } from 'lucide-react'
import { createPortal } from 'react-dom'
import { resolveNavGroups } from './navConfig'
import { useUiStore } from '@/lib/stores/uiStore'
import { useSettings } from '@/lib/hooks/useCurrentUser'
import { useWorkspace } from '@/lib/hooks/useWorkspace'
import { resolveModuleIcon } from '@/lib/moduleEngine/icons'

export function MobileNav() {
  const open = useUiStore((s) => s.mobileNavOpen)
  const setOpen = useUiStore((s) => s.setMobileNavOpen)
  const openCreateModule = useUiStore((s) => s.openCreateModule)
  const openCreateSection = useUiStore((s) => s.openCreateSection)
  const settings = useSettings()
  const navGroups = resolveNavGroups(settings ?? {})
  const { sections, modulesBySection } = useWorkspace()
  const unsectioned = modulesBySection.get(null) ?? []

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

              {sections.map((section) => {
                const items = modulesBySection.get(section.id) ?? []
                return (
                  <div key={section.id}>
                    <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: section.color ?? 'var(--color-text-secondary)' }}>
                      {section.title}
                    </p>
                    <div className="space-y-0.5">
                      {items.map((m) => {
                        const Icon = resolveModuleIcon(m.icon)
                        return (
                          <NavLink
                            key={m.id}
                            to={`/m/${m.id}`}
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13.5px] hover:bg-[var(--color-hover)]"
                            style={({ isActive }) => ({ background: isActive ? 'var(--color-hover)' : undefined, color: isActive ? m.color : 'var(--color-text)' })}
                          >
                            <Icon className="h-[18px] w-[18px]" />
                            <span>{m.name}</span>
                          </NavLink>
                        )
                      })}
                    </div>
                  </div>
                )
              })}

              {unsectioned.length > 0 && (
                <div>
                  <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
                    My Modules
                  </p>
                  <div className="space-y-0.5">
                    {unsectioned.map((m) => {
                      const Icon = resolveModuleIcon(m.icon)
                      return (
                        <NavLink
                          key={m.id}
                          to={`/m/${m.id}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13.5px] hover:bg-[var(--color-hover)]"
                          style={({ isActive }) => ({ background: isActive ? 'var(--color-hover)' : undefined, color: isActive ? m.color : 'var(--color-text)' })}
                        >
                          <Icon className="h-[18px] w-[18px]" />
                          <span>{m.name}</span>
                        </NavLink>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-0.5 pt-1 border-t" style={{ borderColor: 'var(--color-border)' }}>
                <button
                  type="button"
                  onClick={() => { setOpen(false); openCreateModule(null) }}
                  className="flex items-center gap-3 w-full rounded-lg px-2.5 py-2 text-[13.5px] hover:bg-[var(--color-hover)] mt-1"
                  style={{ color: 'var(--color-primary)' }}
                >
                  <Plus className="h-[18px] w-[18px]" />
                  <span>Create Module</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setOpen(false); openCreateSection() }}
                  className="flex items-center gap-3 w-full rounded-lg px-2.5 py-2 text-[12.5px] hover:bg-[var(--color-hover)]"
                  style={{ color: 'var(--color-text-secondary)' }}
                >
                  <FolderPlus className="h-4 w-4" />
                  <span>Create Section</span>
                </button>
              </div>
            </nav>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
