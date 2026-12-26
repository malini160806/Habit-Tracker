import { Check, Moon, Sun } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { db } from '@/lib/db/db'
import { THEMES } from '@/app/theme/themes'
import type { AppSettings } from '@/lib/db/types'

/**
 * The real theme picker — ten fully-designed palettes (not just one accent color
 * swapped in), each with its own background/card/primary/secondary/success tokens
 * defined in index.css. Grouped by dark/light so it reads as "pick your mode, then
 * pick what suits you" rather than one flat list. Applies instantly on click, same
 * as every other Settings control.
 */
export function ThemePickerSection({ settings }: { settings: AppSettings }) {
  const dark = THEMES.filter((t) => t.mode === 'dark')
  const light = THEMES.filter((t) => t.mode === 'light')

  async function select(value: AppSettings['theme']) {
    await db.appSettings.update(settings.id, { theme: value })
  }

  return (
    <Card className="!p-5">
      <p className="text-[14px] mb-1" style={{ fontFamily: 'var(--font-display)' }}>Theme</p>
      <p className="text-[12px] mb-4" style={{ color: 'var(--color-text-secondary)' }}>
        Pick whichever palette feels right — every page adapts instantly, and it syncs across your devices.
      </p>

      <ThemeGroup icon={Moon} title="Dark" themes={dark} active={settings.theme} onSelect={select} />
      <div className="h-4" />
      <ThemeGroup icon={Sun} title="Light" themes={light} active={settings.theme} onSelect={select} />
    </Card>
  )
}

function ThemeGroup({
  icon: Icon,
  title,
  themes,
  active,
  onSelect,
}: {
  icon: typeof Moon
  title: string
  themes: typeof THEMES
  active: AppSettings['theme']
  onSelect: (value: AppSettings['theme']) => void
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider mb-2" style={{ color: 'var(--color-text-secondary)' }}>
        <Icon className="h-3 w-3" /> {title}
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {themes.map((t) => {
          const isActive = active === t.value
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => onSelect(t.value)}
              aria-pressed={isActive}
              className="relative rounded-xl border p-3 text-left transition-transform hover:scale-[1.02]"
              style={{
                borderColor: isActive ? t.swatch.primary : 'var(--color-border)',
                borderWidth: isActive ? 2 : 1,
                background: t.swatch.bg,
              }}
              title={t.description}
            >
              {isActive && (
                <span
                  className="absolute top-2 right-2 h-4 w-4 rounded-full grid place-items-center"
                  style={{ background: t.swatch.primary }}
                >
                  <Check className="h-2.5 w-2.5" style={{ color: t.swatch.bg }} />
                </span>
              )}
              <div className="flex gap-1 mb-2">
                <span className="h-4 w-4 rounded-full border" style={{ background: t.swatch.primary, borderColor: t.swatch.bg }} />
                <span className="h-4 w-4 rounded-full border" style={{ background: t.swatch.secondary, borderColor: t.swatch.bg }} />
                <span className="h-4 w-4 rounded-full border" style={{ background: t.swatch.success, borderColor: t.swatch.bg }} />
              </div>
              <p className="text-[12px] font-medium" style={{ color: t.mode === 'light' ? '#1a1a1a' : '#f5f5f7' }}>{t.label}</p>
            </button>
          )
        })}
      </div>
    </div>
  )
}
