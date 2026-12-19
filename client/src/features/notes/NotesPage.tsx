import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Pin, Trash2, Search, StickyNote } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { createId } from '@/lib/utils/id'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import type { Note } from '@/lib/db/types'

export default function NotesPage() {
  const userId = useCurrentUserId()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Note | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')

  const notes = useLiveQuery(() => (userId ? db.notes.where('userId').equals(userId).reverse().sortBy('updatedAt') : []), [userId]) ?? []
  const filtered = notes
    .filter((n) => (n.title + n.content).toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))

  function openNew() {
    setEditing(null); setTitle(''); setContent(''); setFormOpen(true)
  }
  function openEdit(n: Note) {
    setEditing(n); setTitle(n.title); setContent(n.content); setFormOpen(true)
  }

  async function save() {
    if (!userId || !title.trim()) return
    const now = new Date().toISOString()
    if (editing) {
      await db.notes.update(editing.id, { title, content, updatedAt: now })
    } else {
      await db.notes.add({ id: createId(), userId, title, content, tags: [], pinned: false, createdAt: now, updatedAt: now })
    }
    setFormOpen(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Notes</h2>
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> New note</Button>
      </div>

      <div className="relative max-w-[320px]">
        <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-secondary)' }} />
        <Input className="pl-8" placeholder="Search notes..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <Card><EmptyState icon={StickyNote} title="No notes yet" action={<Button size="sm" onClick={openNew}>Create a note</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((n) => (
            <Card key={n.id} className="!p-4 cursor-pointer" onClick={() => openEdit(n)}>
              <div className="flex items-start justify-between mb-1.5">
                <p className="text-[13.5px] font-medium truncate">{n.title}</p>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={(e) => { e.stopPropagation(); db.notes.update(n.id, { pinned: !n.pinned }) }}>
                    <Pin className="h-3.5 w-3.5" style={{ color: n.pinned ? 'var(--color-secondary)' : 'var(--color-text-secondary)' }} />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); db.notes.delete(n.id) }}><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} /></button>
                </div>
              </div>
              <p className="text-[12px] line-clamp-3" style={{ color: 'var(--color-text-secondary)' }}>{n.content || 'No content'}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit note' : 'New note'}>
        <div className="space-y-3">
          <Input autoFocus placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Textarea rows={6} placeholder="Write your note..." value={content} onChange={(e) => setContent(e.target.value)} />
          <div className="flex justify-end gap-2.5"><Button variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button><Button onClick={save} disabled={!title.trim()}>Save</Button></div>
        </div>
      </Modal>
    </div>
  )
}
