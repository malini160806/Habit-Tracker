import { useState } from 'react'
import { Menu, Cloud, CloudOff, Settings, LogOut, LogIn, UserPlus } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useUiStore } from '@/lib/stores/uiStore'
import { useCurrentUser } from '@/lib/hooks/useCurrentUser'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { apiEnabled } from '@/lib/api/client'
import { useLogout } from '@/lib/auth/useLogout'
import { NAV_GROUPS } from './navConfig'
import { QuickAddButton } from '@/components/widgets/QuickAddButton'
import { ThemeMenu } from './ThemeMenu'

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
        <ThemeMenu />
        <AccountMenu name={user?.name} avatarColor={user?.avatarColor} />
      </div>
    </header>
  )
}

/** The Topbar avatar used to be purely decorative — no indication of guest vs signed-in
 *  state, and the only way to log in/out or even tell which account you're on was to
 *  first navigate into Settings. This makes both visible and actionable from anywhere
 *  in the app. */
function AccountMenu({ name, avatarColor }: { name?: string; avatarColor?: string }) {
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated)
  const email = useSessionStore((s) => s.email)
  const { handleLogout, loggingOut } = useLogout()
  const requestConfirm = useUiStore((s) => s.requestConfirm)
  const [open, setOpen] = useState(false)

  return (
    <div
      className="relative"
      // Closes when focus leaves the whole menu (button + panel) — covers both a
      // click elsewhere on the page and Tab-ing away, without a separate
      // document-level click-outside listener.
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false)
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Account menu"
        aria-expanded={open}
        className="h-9 w-9 rounded-full grid place-items-center text-[13px] font-semibold"
        style={{ background: avatarColor ?? 'var(--color-primary)', color: 'var(--color-bg)' }}
        title={name}
      >
        {(name ?? '?').slice(0, 1).toUpperCase()}
      </button>

      {open && (
        <div
          className="absolute right-0 top-[calc(100%+8px)] w-56 rounded-xl border p-1.5 text-[13px] z-40"
          style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
        >
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 mb-1" style={{ color: 'var(--color-text-secondary)' }}>
            {isAuthenticated ? <Cloud className="h-3.5 w-3.5 shrink-0" /> : <CloudOff className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate text-[11.5px]">{isAuthenticated ? email : 'Guest — data stays on this device'}</span>
          </div>

          <Link
            to="/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-[var(--color-hover)]"
          >
            <Settings className="h-3.5 w-3.5" /> Settings
          </Link>

          {apiEnabled && !isAuthenticated && (
            <>
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-[var(--color-hover)]"
              >
                <LogIn className="h-3.5 w-3.5" /> Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-[var(--color-hover)]"
              >
                <UserPlus className="h-3.5 w-3.5" /> Create account
              </Link>
            </>
          )}

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                requestConfirm({
                  title: 'Log out of Life OS?',
                  description: 'You will need to sign in again to access your workspace.',
                  confirmLabel: 'Log out',
                  danger: true,
                  onConfirm: () => handleLogout(),
                })
              }}
              disabled={loggingOut}
              className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-[var(--color-hover)] disabled:opacity-50"
              style={{ color: 'var(--color-danger)' }}
            >
              <LogOut className="h-3.5 w-3.5" /> {loggingOut ? 'Logging out…' : 'Log out'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
