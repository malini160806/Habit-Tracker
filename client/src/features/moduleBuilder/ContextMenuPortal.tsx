import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** A three-dot menu trigger + its dropdown, portaled to `document.body` and
 *  positioned by the trigger's own bounding rect. Sidebar nav rows live inside
 *  a scrolling `overflow-y-auto` container — a plain CSS `absolute` dropdown
 *  gets clipped by that container's bounds the moment it would render near
 *  the bottom of the visible scroll area (confirmed live: the menu was cut
 *  off after its first two items). Portaling to body sidesteps that clipping
 *  entirely, the same way Modal.tsx and MobileNav.tsx already do for their
 *  own overlays. */
export function ContextMenuTrigger({
  label,
  icon,
  menu,
}: {
  label: string
  icon: ReactNode
  menu: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  // The dropdown itself is portaled to document.body (see the big comment
  // below) so it sits OUTSIDE triggerRef's own DOM subtree — the outside-click
  // check below must also exempt clicks inside this ref, or a mousedown on any
  // menu item closes the menu (unmounting it) before that item's own onClick
  // ever fires, silently no-op'ing every action. Caught live: Delete appeared
  // to do nothing because of exactly this race.
  const menuRef = useRef<HTMLDivElement>(null)

  function toggle(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setPos({ top: rect.bottom + 4, left: rect.left })
    }
    setOpen((o) => !o)
  }

  useEffect(() => {
    if (!open) return
    function onDocClick(e: MouseEvent) {
      const target = e.target as Node
      if (triggerRef.current?.contains(target)) return
      if (menuRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        className="p-1 rounded-md hover:bg-[var(--color-hover)] opacity-0 group-hover:opacity-100 focus:opacity-100"
        aria-label={label}
      >
        {icon}
      </button>

      {open && pos && createPortal(
        <div
          ref={menuRef}
          className="fixed w-48 rounded-xl border p-1.5 text-[12.5px] z-50"
          style={{ top: pos.top, left: pos.left, background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
        >
          {menu(() => setOpen(false))}
        </div>,
        document.body,
      )}
    </>
  )
}

export function MenuItem({ icon, label, onClick, danger }: { icon: ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-[var(--color-hover)]"
      style={{ color: danger ? 'var(--color-danger)' : 'var(--color-text)' }}
    >
      {icon} {label}
    </button>
  )
}
