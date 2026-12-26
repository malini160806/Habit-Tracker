import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronsLeft, ChevronsRight, Sparkles, Plus, FolderPlus } from 'lucide-react'
import { resolveNavGroups } from './navConfig'
import { useUiStore } from '@/lib/stores/uiStore'
import { useCurrentUser, useSettings } from '@/lib/hooks/useCurrentUser'
import { useWorkspace } from '@/lib/hooks/useWorkspace'
import { xpProgress } from '@/lib/xp'
import { resolveModuleIcon } from '@/lib/moduleEngine/icons'
import { ModuleContextMenu } from '@/features/moduleBuilder/ModuleContextMenu'
import { SectionContextMenu } from '@/features/moduleBuilder/SectionContextMenu'
import { EditModuleModal } from '@/features/moduleBuilder/EditModuleModal'
import type { ModuleDefinition } from '@/lib/db/types'
import clsx from 'clsx'

export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useUiStore((s) => s.toggleSidebar)
  const openCreateModule = useUiStore((s) => s.openCreateModule)
  const openCreateSection = useUiStore((s) => s.openCreateSection)
  const user = useCurrentUser()
  const settings = useSettings()
  const progress = xpProgress(user?.xp ?? 0)
  const navGroups = resolveNavGroups(settings ?? {})
  const { sections, modulesBySection } = useWorkspace()
  const [editingModule, setEditingModule] = useState<ModuleDefinition | null>(null)
  const unsectioned = modulesBySection.get(null) ?? []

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

        {sections.map((section) => {
          const items = modulesBySection.get(section.id) ?? []
          const SectionIcon = section.icon ? resolveModuleIcon(section.icon) : null
          return (
            <div key={section.id}>
              {!collapsed && (
                <div className="group flex items-center justify-between px-2.5 mb-1.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider truncate" style={{ color: section.color ?? 'var(--color-text-secondary)' }}>
                    {SectionIcon && <SectionIcon className="h-3 w-3" />}
                    {section.title}
                  </p>
                  <SectionContextMenu section={section} />
                </div>
              )}
              <div className="space-y-0.5">
                {items.map((m) => (
                  <ModuleNavRow key={m.id} module={m} collapsed={collapsed} onEdit={() => setEditingModule(m)} />
                ))}
              </div>
            </div>
          )
        })}

        {unsectioned.length > 0 && (
          <div>
            {!collapsed && (
              <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>
                My Modules
              </p>
            )}
            <div className="space-y-0.5">
              {unsectioned.map((m) => (
                <ModuleNavRow key={m.id} module={m} collapsed={collapsed} onEdit={() => setEditingModule(m)} />
              ))}
            </div>
          </div>
        )}

        <div className="space-y-0.5 pt-1">
          <button
            type="button"
            onClick={() => openCreateModule(null)}
            className="flex items-center gap-3 w-full rounded-lg px-2.5 py-2 text-[13.5px] hover:bg-[var(--color-hover)] transition-colors"
            style={{ color: 'var(--color-primary)' }}
          >
            <Plus className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>Create Module</span>}
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={openCreateSection}
              className="flex items-center gap-3 w-full rounded-lg px-2.5 py-2 text-[12.5px] hover:bg-[var(--color-hover)] transition-colors"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              <FolderPlus className="h-4 w-4 shrink-0" />
              <span>Create Section</span>
            </button>
          )}
        </div>
      </nav>

      <EditModuleModal module={editingModule} onClose={() => setEditingModule(null)} />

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

function ModuleNavRow({ module, collapsed, onEdit }: { module: ModuleDefinition; collapsed: boolean; onEdit: () => void }) {
  const Icon = resolveModuleIcon(module.icon)
  return (
    <div className="group relative flex items-center">
      <NavLink
        to={`/m/${module.id}`}
        title={collapsed ? module.name : undefined}
        className={({ isActive }) =>
          clsx(
            'flex-1 min-w-0 flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13.5px] transition-colors',
            isActive ? 'font-medium' : 'hover:bg-[var(--color-hover)]',
          )
        }
        style={({ isActive }) => ({
          background: isActive ? 'var(--color-hover)' : undefined,
          color: isActive ? module.color : 'var(--color-text)',
        })}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" />
        {!collapsed && <span className="truncate">{module.name}</span>}
      </NavLink>
      {!collapsed && <ModuleContextMenu module={module} onEdit={onEdit} />}
    </div>
  )
}
