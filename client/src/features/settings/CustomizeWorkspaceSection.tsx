import { useState } from 'react'
import { GripVertical, Pin, RotateCcw, Eye, Pencil, Check } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { db } from '@/lib/db/db'
import { resolveNavItems, allNavItems, type ResolvedNavItem } from '@/app/layout/navConfig'
import type { AppSettings } from '@/lib/db/types'

/**
 * "Customize Workspace" — Settings → control which modules appear in the sidebar
 * and mobile nav, their order, labels and pinned (quick-access/bottom-bar) status.
 * Hiding a module only ever changes navigation visibility; it never touches that
 * module's data (see navConfig.ts's resolveNavItems/resolveNavGroups, which every
 * nav surface reads from).
 */
export function CustomizeWorkspaceSection({ settings }: { settings: AppSettings }) {
  const [renamingPath, setRenamingPath] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [dragPath, setDragPath] = useState<string | null>(null)

  const items = resolveNavItems({
    navHiddenItems: settings.navHiddenItems,
    navOrder: settings.navOrder,
    navPinned: settings.navPinned,
    navCustomLabels: settings.navCustomLabels,
  })
  const groups = Array.from(new Set(items.map((i) => i.group)))

  async function toggleHidden(item: ResolvedNavItem) {
    if (item.to === '/settings') return
    const hidden = settings.navHiddenItems ?? []
    const next = item.hidden ? hidden.filter((h) => h !== item.to) : [...hidden, item.to]
    await db.appSettings.update(settings.id, { navHiddenItems: next })
  }

  async function togglePinned(item: ResolvedNavItem) {
    const pinned = settings.navPinned ?? []
    const next = item.pinned ? pinned.filter((h) => h !== item.to) : [...pinned, item.to]
    await db.appSettings.update(settings.id, { navPinned: next })
  }

  function startRename(item: ResolvedNavItem) {
    setRenamingPath(item.to)
    setRenameValue(item.label)
  }

  async function commitRename() {
    if (!renamingPath) return
    const labels = { ...(settings.navCustomLabels ?? {}) }
    const trimmed = renameValue.trim()
    if (trimmed) labels[renamingPath] = trimmed
    else delete labels[renamingPath]
    await db.appSettings.update(settings.id, { navCustomLabels: labels })
    setRenamingPath(null)
  }

  async function reorder(targetPath: string) {
    if (!dragPath || dragPath === targetPath) return
    const order = items.map((i) => i.to)
    const from = order.indexOf(dragPath)
    const to = order.indexOf(targetPath)
    order.splice(from, 1)
    order.splice(to, 0, dragPath)
    await db.appSettings.update(settings.id, { navOrder: order })
    setDragPath(null)
  }

  async function restoreDefaults() {
    await db.appSettings.update(settings.id, { navHiddenItems: [], navOrder: [], navPinned: [], navCustomLabels: {} })
  }

  async function showAll() {
    await db.appSettings.update(settings.id, { navHiddenItems: [] })
  }

  const anyHidden = items.some((i) => i.hidden)

  return (
    <Card className="!p-5">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
        <p className="text-[14px]" style={{ fontFamily: 'var(--font-display)' }}>Customize Workspace</p>
        <div className="flex gap-2">
          {anyHidden && <Button variant="ghost" size="sm" onClick={showAll}><Eye className="h-3.5 w-3.5" /> Show all</Button>}
          <Button variant="ghost" size="sm" onClick={restoreDefaults}><RotateCcw className="h-3.5 w-3.5" /> Restore defaults</Button>
        </div>
      </div>
      <p className="text-[12px] mb-4" style={{ color: 'var(--color-text-secondary)' }}>
        Choose which modules appear in your sidebar and mobile navigation, reorder them, rename them, or pin your
        favorites for quick access. Hiding a module never deletes its data — everything is still here if you bring it back.
      </p>

      <div className="space-y-4 max-h-[440px] overflow-y-auto pr-1">
        {groups.map((group) => (
          <div key={group}>
            <p className="text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>{group}</p>
            <div className="space-y-1">
              {items.filter((i) => i.group === group).map((item) => {
                const locked = item.to === '/settings'
                return (
                  <div
                    key={item.to}
                    draggable={!locked}
                    onDragStart={() => setDragPath(item.to)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => reorder(item.to)}
                    className="flex items-center gap-2 rounded-lg px-2 py-2"
                    style={{ background: 'var(--color-bg-secondary)', opacity: item.hidden ? 0.55 : 1 }}
                  >
                    <GripVertical className="h-3.5 w-3.5 shrink-0" style={{ color: locked ? 'transparent' : 'var(--color-text-secondary)' }} />
                    <item.icon className="h-4 w-4 shrink-0" style={{ color: 'var(--color-text-secondary)' }} />
                    {renamingPath === item.to ? (
                      <div className="flex-1 flex items-center gap-1.5">
                        <Input
                          autoFocus
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') commitRename() }}
                          className="!py-1 text-[12.5px]"
                        />
                        <button onClick={commitRename}><Check className="h-3.5 w-3.5" style={{ color: 'var(--color-success)' }} /></button>
                      </div>
                    ) : (
                      <span className="text-[12.5px] flex-1 truncate">{item.label}</span>
                    )}
                    {!locked && renamingPath !== item.to && (
                      <button onClick={() => startRename(item)} aria-label="Rename" style={{ color: 'var(--color-text-secondary)' }}>
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {!locked && (
                      <button onClick={() => togglePinned(item)} aria-label={item.pinned ? 'Unpin' : 'Pin'}>
                        <Pin className="h-3.5 w-3.5" style={{ color: item.pinned ? 'var(--color-secondary)' : 'var(--color-text-secondary)' }} />
                      </button>
                    )}
                    <input type="checkbox" checked={!item.hidden} disabled={locked} onChange={() => toggleHidden(item)} title={locked ? 'Settings is always visible' : undefined} />
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="text-[11px] mt-3" style={{ color: 'var(--color-text-secondary)' }}>
        {allNavItems().length} modules total · applies across desktop, mobile and the installed app.
      </p>
    </Card>
  )
}
