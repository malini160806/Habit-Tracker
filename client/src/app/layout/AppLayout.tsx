import { Outlet, NavLink } from 'react-router-dom'
import { Sun, ListChecks, Sprout, Flower2, Menu } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { MobileNav } from './MobileNav'
import { DemoBanner } from './DemoBanner'
import { resolveNavItems } from './navConfig'
import { useUiStore } from '@/lib/stores/uiStore'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { useSettings } from '@/lib/hooks/useCurrentUser'
import { CreateModuleModal } from '@/features/moduleBuilder/CreateModuleModal'
import { CreateSectionModal } from '@/features/moduleBuilder/CreateSectionModal'

const DEFAULT_MOBILE_TABS = [
  { label: 'Today', to: '/today', icon: Sun },
  { label: 'Tasks', to: '/tasks', icon: ListChecks },
  { label: 'Habits', to: '/habits', icon: Sprout },
  { label: 'Garden', to: '/garden', icon: Flower2 },
]

export function AppLayout() {
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen)
  const isDemo = useSessionStore((s) => s.isDemo)
  const settings = useSettings()

  // Pinning modules in Settings → Customize Workspace overrides the default bottom
  // tabs (capped at 4 so touch targets stay comfortable) — with nothing pinned, the
  // original fixed defaults are unchanged.
  const pinned = resolveNavItems(settings ?? {}).filter((i) => i.pinned && !i.hidden).slice(0, 4)
  const MOBILE_TABS = pinned.length > 0 ? pinned : DEFAULT_MOBILE_TABS

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      <Sidebar />
      <MobileNav />
      <div className="flex-1 min-w-0 flex flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        {isDemo && <DemoBanner />}
        <Topbar />
        <main className="flex-1 px-4 md:px-7 py-5 md:py-7 max-w-[1680px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t px-2 pt-2"
        style={{
          background: 'var(--color-bg-secondary)',
          borderColor: 'var(--color-border)',
          paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))',
        }}
      >
        {MOBILE_TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[10.5px]"
            style={({ isActive }) => ({ color: isActive ? 'var(--color-primary)' : 'var(--color-text-secondary)' })}
          >
            <tab.icon className="h-5 w-5" />
            {tab.label}
          </NavLink>
        ))}
        <button
          onClick={() => setMobileNavOpen(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[10.5px]"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          <Menu className="h-5 w-5" />
          More
        </button>
      </nav>

      <CreateModuleModal />
      <CreateSectionModal />
    </div>
  )
}
