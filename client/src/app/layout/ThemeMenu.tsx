import { useState } from 'react'
import { Check, Palette } from 'lucide-react'
import { db } from '@/lib/db/db'
import { useSettings } from '@/lib/hooks/useCurrentUser'
import { THEMES } from '@/app/theme/themes'
import type { ThemeName } from '@/lib/db/types'

/** Quick theme switcher in the app toolbar — the full ten-palette picker (same data
 *  as Settings → Theme) in a compact popover, so switching doesn't require leaving
 *  whatever page you're on. Applies the same `appSettings.theme` field, so it stays
 *  in sync with Settings and across devices. */
export function ThemeMenu() {
  const settings = useSettings()
  const [open, setOpen] = useState(false)
  const active = settings?.theme ?? 'midnight-garden'

  async function select(value: ThemeName) {
    if (!settings) return
    await db.appSettings.update(settings.id, { theme: value })
    setOpen(false)
  }

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false)
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Change theme"
        aria-expanded={open}
        title="Change theme"
        className="h-9 w-9 rounded-full grid place-items-center border hover:bg-[var(--color-hover)] transition-colors"
        style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
      >
        <Palette className="h-4 w-4" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-[calc(100%+8px)] w-[260px] rounded-xl border p-2.5 z-40"
          style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
        >
          <p className="px-1 pb-1.5 text-[11px] uppercase tracking-wide" style={{ color: 'var(--color-text-secondary)' }}>
            Theme
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {THEMES.map((t) => {
              const isActive = active === t.value
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => select(t.value)}
                  aria-pressed={isActive}
                  title={`${t.label} — ${t.description}`}
                  className="relative h-9 rounded-lg grid place-items-center transition-transform hover:scale-105"
                  style={{ background: t.swatch.bg, border: isActive ? `2px solid ${t.swatch.primary}` : '1px solid var(--color-border)' }}
                >
                  <span className="h-3.5 w-3.5 rounded-full" style={{ background: t.swatch.primary }} />
                  {isActive && (
                    <span
                      className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full grid place-items-center"
                      style={{ background: t.swatch.primary }}
                    >
                      <Check className="h-2 w-2" style={{ color: t.swatch.bg }} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          <p className="mt-2 px-1 text-[11px] truncate" style={{ color: 'var(--color-text-secondary)' }}>
            {THEMES.find((t) => t.value === active)?.label ?? 'Midnight Garden'}
          </p>
        </div>
      )}
    </div>
  )
}
