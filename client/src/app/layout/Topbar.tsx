import { Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useUiStore } from '@/lib/stores/uiStore'
import { useCurrentUser } from '@/lib/hooks/useCurrentUser'
import { NAV_GROUPS } from './navConfig'
import { QuickAddButton } from '@/components/widgets/QuickAddButton'

function pageTitle(pathname: string): string {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (pathname.startsWith(item.to)) return item.label
    }
  }
  if (pathname.startsWith('/onboarding')) return 'Welcome'
  return 'Life OS'
}

export function Topbar() {
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen)
  const user = useCurrentUser()
  const location = useLocation()

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 md:px-7 py-3.5 border-b backdrop-blur-sm"
      style={{ borderColor: 'var(--color-border)', background: 'color-mix(in srgb, var(--color-bg) 85%, transparent)' }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          className="md:hidden rounded-lg p-2 hover:bg-[var(--color-hover)]"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-[17px] md:text-[19px] truncate" style={{ fontFamily: 'var(--font-display)' }}>
          {pageTitle(location.pathname)}
        </h1>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <QuickAddButton />
        <div
          className="h-9 w-9 rounded-full grid place-items-center text-[13px] font-semibold"
          style={{ background: user?.avatarColor ?? 'var(--color-primary)', color: 'var(--color-bg)' }}
          title={user?.name}
        >
          {(user?.name ?? '?').slice(0, 1).toUpperCase()}
        </div>
      </div>
    </header>
  )
}
