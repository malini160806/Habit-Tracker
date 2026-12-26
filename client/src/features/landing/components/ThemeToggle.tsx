import { Sun, Moon } from 'lucide-react'
import { db } from '@/lib/db/db'
import { useSettings } from '@/lib/hooks/useCurrentUser'
import { isLightTheme } from '@/app/theme/themes'

/** Quick binary light/dark toggle for the public landing page. Reuses the exact same
 *  per-profile `appSettings.theme` field the authenticated Settings page writes to
 *  (see SettingsPage.tsx's `updateSettings`) rather than a separate local-only
 *  mechanism — Bootstrap always has a local profile ready (guest or not) before
 *  anything renders, so this works pre-signup and the choice carries over if the
 *  visitor later registers or continues as guest.
 *
 *  This is a convenience switch, not the real picker — it recognizes any of the ten
 *  themes as light/dark (see themes.ts) but only ever flips between the two default
 *  palettes. Settings → Customize Theme is where a specific mood/palette is chosen. */
export function ThemeToggle({ className }: { className?: string }) {
  const settings = useSettings()
  const isLight = isLightTheme(settings?.theme)

  async function toggle() {
    if (!settings) return
    await db.appSettings.update(settings.id, { theme: isLight ? 'midnight-garden' : 'warm-light' })
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      className={`h-9 w-9 rounded-full grid place-items-center border transition-colors hover:bg-[var(--color-hover)] ${className ?? ''}`}
      style={{ borderColor: 'var(--color-border)' }}
    >
      {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
    </button>
  )
}
