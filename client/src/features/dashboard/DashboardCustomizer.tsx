import { Settings2, GripVertical, RotateCcw } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { WIDGET_REGISTRY, resolveWidgetOrder } from './widgetRegistry'
import { DEFAULT_ONBOARDING } from '@/features/onboarding/onboardingTypes'
import type { AppSettings } from '@/lib/db/types'
import { db } from '@/lib/db/db'
import { useState } from 'react'

/** The three fixed-position hero sections above the widget grid — not part of the
 *  draggable/resizable widget grid itself, so they get their own simple show/hide
 *  toggles rather than living in the reorderable list. Their ids are namespaced so
 *  they can never collide with a real WIDGET_REGISTRY id. */
export const HERO_SECTIONS = [
  { id: 'hero-greeting', label: 'Greeting & motivational quote' },
  { id: 'hero-stats', label: 'Streak & XP display' },
  { id: 'hero-garden', label: 'Garden preview' },
]

export function DashboardCustomizer({
  open,
  onClose,
  settings,
}: {
  open: boolean
  onClose: () => void
  settings: AppSettings
}) {
  const [dragId, setDragId] = useState<string | null>(null)
  const order = resolveWidgetOrder(settings.dashboardWidgetOrder)

  async function toggleWidget(id: string) {
    const hidden = settings.hiddenWidgets.includes(id)
    const nextHidden = hidden
      ? settings.hiddenWidgets.filter((h) => h !== id)
      : [...settings.hiddenWidgets, id]
    // Turning a widget on that was never part of the saved order (see
    // resolveWidgetOrder) must also add it there — otherwise unhiding it here still
    // leaves it absent from the list the dashboard itself renders from.
    const nextOrder = hidden && !settings.dashboardWidgetOrder.includes(id)
      ? [...settings.dashboardWidgetOrder, id]
      : settings.dashboardWidgetOrder
    await db.appSettings.update(settings.id, { hiddenWidgets: nextHidden, dashboardWidgetOrder: nextOrder })
  }

  async function toggleSection(id: string) {
    const hidden = settings.hiddenWidgets.includes(id)
      ? settings.hiddenWidgets.filter((h) => h !== id)
      : [...settings.hiddenWidgets, id]
    await db.appSettings.update(settings.id, { hiddenWidgets: hidden })
  }

  async function reorder(targetId: string) {
    if (!dragId || dragId === targetId) return
    const next = [...order]
    const from = next.indexOf(dragId)
    const to = next.indexOf(targetId)
    next.splice(from, 1)
    next.splice(to, 0, dragId)
    await db.appSettings.update(settings.id, { dashboardWidgetOrder: next })
    setDragId(null)
  }

  async function toggleSize(id: string) {
    const current = settings.widgetSizes[id] ?? WIDGET_REGISTRY.find((w) => w.id === id)?.defaultSize ?? 'normal'
    await db.appSettings.update(settings.id, { widgetSizes: { ...settings.widgetSizes, [id]: current === 'wide' ? 'normal' : 'wide' } })
  }

  async function resetLayout() {
    await db.appSettings.update(settings.id, {
      dashboardWidgetOrder: DEFAULT_ONBOARDING.widgets,
      hiddenWidgets: [],
      widgetSizes: {},
    })
  }

  return (
    <Modal open={open} onClose={onClose} title="Customize dashboard" maxWidth="440px">
      <p className="text-[11.5px] uppercase tracking-wide mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Page sections</p>
      <div className="space-y-1.5 mb-4">
        {HERO_SECTIONS.map((s) => {
          const hidden = settings.hiddenWidgets.includes(s.id)
          return (
            <label key={s.id} className="flex items-center gap-2 rounded-lg px-2 py-2 cursor-pointer" style={{ background: 'var(--color-bg-secondary)', opacity: hidden ? 0.6 : 1 }}>
              <span className="text-[12.5px] flex-1">{s.label}</span>
              <input type="checkbox" checked={!hidden} onChange={() => toggleSection(s.id)} />
            </label>
          )
        })}
      </div>

      <p className="text-[11.5px] uppercase tracking-wide mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Widgets</p>
      <p className="text-[12px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>
        Drag to reorder, toggle visibility, or set a widget to span two columns. Every widget stays listed here even
        while hidden, so nothing is ever permanently lost.
      </p>
      <div className="space-y-1.5 max-h-[320px] overflow-y-auto">
        {order.map((id) => {
          const def = WIDGET_REGISTRY.find((w) => w.id === id)
          if (!def) return null
          const hidden = settings.hiddenWidgets.includes(id)
          const size = settings.widgetSizes[id] ?? def.defaultSize
          return (
            <div
              key={id}
              draggable
              onDragStart={() => setDragId(id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => reorder(id)}
              className="flex items-center gap-2 rounded-lg px-2 py-2"
              style={{ background: 'var(--color-bg-secondary)', opacity: hidden ? 0.5 : 1 }}
            >
              <GripVertical className="h-4 w-4 cursor-grab shrink-0" style={{ color: 'var(--color-text-secondary)' }} />
              <span className="text-[12.5px] flex-1 truncate">{def.label}</span>
              <button onClick={() => toggleSize(id)} className="text-[10.5px] px-2 py-1 rounded-md" style={{ background: 'var(--color-hover)' }}>
                {size === 'wide' ? 'Wide' : 'Normal'}
              </button>
              <input type="checkbox" checked={!hidden} onChange={() => toggleWidget(id)} />
            </div>
          )
        })}
      </div>
      <div className="flex justify-between pt-4">
        <Button variant="ghost" size="sm" onClick={resetLayout}>
          <RotateCcw className="h-3.5 w-3.5" /> Reset layout
        </Button>
        <Button size="sm" onClick={onClose}>Done</Button>
      </div>
    </Modal>
  )
}

export function CustomizeTrigger({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="secondary" size="sm" onClick={onClick}>
      <Settings2 className="h-3.5 w-3.5" /> Customize
    </Button>
  )
}
