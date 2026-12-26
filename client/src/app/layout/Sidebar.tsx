import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronsLeft, ChevronsRight, Sparkles } from 'lucide-react'
import { resolveNavGroups } from './navConfig'
import { useUiStore } from '@/lib/stores/uiStore'
import { useCurrentUser, useSettings } from '@/lib/hooks/useCurrentUser'
import { xpProgress } from '@/lib/xp'
import clsx from 'clsx'

export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useUiStore((s) => s.toggleSidebar)
  const user = useCurrentUser()
  const settings = useSettings()
  const progress = xpProgress(user?.xp ?? 0)
  const navGroups = resolveNavGroups(settings ?? {})

  return (
    <motion.aside
      animate={{ width: collapsed ? 76 : 264 }}
      transition={{ type: 'spring', stiffness: 260, damping: 32 }}
      className="hidden md:flex h-screen sticky top-0 flex-col border-r shrink-0 overflow-hidden"
      style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}
    >
      <div className="flex items-center gap-2.5 px-4 py-5 shrink-0">
        <div
          className="h-9 w-9 rounded-xl grid place-items-center shrink-0"
          style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))' }}
        >
          <Sparkles className="h-5 w-5" style={{ color: 'var(--color-bg)' }} />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="font-[var(--font-display)] text-[17px] leading-tight truncate" style={{ fontFamily: 'var(--font-display)' }}>
              Life OS
            </p>
            <p className="text-[11px] tracking-wide uppercase" style={{ color: 'var(--color-text-secondary)' }}>
              2027
            </p>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <p
                className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                {group.title}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    clsx(
                      'group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13.5px] transition-colors',
                      isActive ? 'font-medium' : 'hover:bg-[var(--color-hover)]',
                    )
                  }
                  style={({ isActive }) => ({
                    background: isActive ? 'var(--color-hover)' : undefined,
                    color: isActive ? 'var(--color-primary)' : 'var(--color-text)',
                  })}
                >
                  <item.icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-3 py-3 border-t shrink-0" style={{ borderColor: 'var(--color-border)' }}>
        {!collapsed && user && (
          <div className="mb-2 px-1">
            <div className="flex items-center justify-between text-[11px] mb-1" style={{ color: 'var(--color-text-secondary)' }}>
              <span>Lvl {progress.current.level} · {progress.current.name}</span>
              <span className="font-[var(--font-mono)]">{user.xp} XP</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${progress.pct}%`, background: 'linear-gradient(90deg, var(--color-primary), var(--color-secondary))' }}
              />
            </div>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="flex items-center gap-2 w-full rounded-lg px-2.5 py-2 text-[13px] hover:bg-[var(--color-hover)] transition-colors"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </motion.aside>
  )
}
