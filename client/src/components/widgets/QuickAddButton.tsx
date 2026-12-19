import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus, ListChecks, NotebookPen, StickyNote } from 'lucide-react'
import { useOnClickOutside } from '@/lib/hooks/useOnClickOutside'
import { QuickAddTaskModal } from './QuickAddTaskModal'
import { QuickAddNoteModal } from './QuickAddNoteModal'
import { QuickAddJournalModal } from './QuickAddJournalModal'

type ModalKind = 'task' | 'note' | 'journal' | null

export function QuickAddButton() {
  const [open, setOpen] = useState(false)
  const [modal, setModal] = useState<ModalKind>(null)
  const ref = useRef<HTMLDivElement>(null)
  useOnClickOutside(ref, () => setOpen(false))

  const options = [
    { key: 'task' as const, label: 'New Task', icon: ListChecks },
    { key: 'journal' as const, label: 'Journal Entry', icon: NotebookPen },
    { key: 'note' as const, label: 'Quick Note', icon: StickyNote },
  ]

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="h-9 w-9 md:h-auto md:w-auto rounded-full md:rounded-xl grid place-items-center md:inline-flex md:items-center md:gap-1.5 md:px-3.5 md:py-2 text-[13px] font-medium transition-transform active:scale-95"
        style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))', color: 'var(--color-bg)' }}
      >
        <Plus className="h-4 w-4" />
        <span className="hidden md:inline">Quick add</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-52 rounded-xl border p-1.5 z-40"
            style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
          >
            {options.map((opt) => (
              <button
                key={opt.key}
                onClick={() => {
                  setModal(opt.key)
                  setOpen(false)
                }}
                className="flex items-center gap-2.5 w-full rounded-lg px-2.5 py-2 text-[13px] hover:bg-[var(--color-hover)] text-left"
              >
                <opt.icon className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
                {opt.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <QuickAddTaskModal open={modal === 'task'} onClose={() => setModal(null)} />
      <QuickAddNoteModal open={modal === 'note'} onClose={() => setModal(null)} />
      <QuickAddJournalModal open={modal === 'journal'} onClose={() => setModal(null)} />
    </div>
  )
}
