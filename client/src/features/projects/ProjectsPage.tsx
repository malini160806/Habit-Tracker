import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash2, Check } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input, Label, Textarea } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/EmptyState'
import { TagListEditor } from '@/components/ui/TagListEditor'
import { db } from '@/lib/db/db'
import { createId } from '@/lib/utils/id'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import type { Project } from '@/lib/db/types'
import { FolderKanban } from 'lucide-react'

const STATUSES: Project['status'][] = ['planning', 'in-progress', 'review', 'done']
const COLORS = ['#B9A0F5', '#F2CB75', '#91CEAA', '#EBA8C4', '#91B8ED']

export default function ProjectsPage() {
  const userId = useCurrentUserId()
  const [formOpen, setFormOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [detail, setDetail] = useState<Project | null>(null)
  const requestConfirm = useUiStore((s) => s.requestConfirm)

  const projects = useLiveQuery(() => (userId ? db.projects.where('userId').equals(userId).toArray() : []), [userId]) ?? []

  async function create() {
    if (!userId || !title.trim()) return
    await db.projects.add({
      id: createId(), userId, title: title.trim(), description, color: COLORS[projects.length % COLORS.length],
      status: 'planning', tasks: [], createdAt: new Date().toISOString(),
    })
    setTitle(''); setDescription(''); setFormOpen(false)
  }

  function confirmDelete(p: Project) {
    requestConfirm({ title: 'Delete this project?', description: `"${p.title}" will be removed.`, danger: true, confirmLabel: 'Delete', onConfirm: () => db.projects.delete(p.id) })
  }

  async function setStatus(p: Project, status: Project['status']) {
    await db.projects.update(p.id, { status })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Projects</h2>
        <Button size="sm" onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" /> New project</Button>
      </div>

      {projects.length === 0 ? (
        <Card><EmptyState icon={FolderKanban} title="No projects yet" description="Group related tasks and milestones into a project." action={<Button size="sm" onClick={() => setFormOpen(true)}>Create a project</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {STATUSES.map((status) => (
            <div key={status} className="rounded-2xl border p-2.5" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
              <p className="text-[11.5px] uppercase tracking-wide font-medium mb-2 px-1 capitalize" style={{ color: 'var(--color-text-secondary)' }}>{status.replace('-', ' ')}</p>
              <div className="space-y-2">
                {projects.filter((p) => p.status === status).map((p) => {
                  const doneCount = p.tasks.filter((t) => t.done).length
                  return (
                    <Card key={p.id} className="!p-3 cursor-pointer" onClick={() => setDetail(p)} style={{ borderLeft: `3px solid ${p.color}` }}>
                      <p className="text-[12.5px] font-medium truncate">{p.title}</p>
                      {p.tasks.length > 0 && <p className="text-[10.5px] mt-1" style={{ color: 'var(--color-text-secondary)' }}>{doneCount}/{p.tasks.length} tasks</p>}
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="New project">
        <div className="space-y-4">
          <div><Label>Title</Label><Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div><Label>Description</Label><Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div className="flex justify-end gap-2.5"><Button variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button><Button onClick={create} disabled={!title.trim()}>Create</Button></div>
        </div>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.title}>
        {detail && (
          <div className="space-y-4">
            <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>{detail.description}</p>
            <div>
              <Label>Status</Label>
              <div className="flex gap-1.5 flex-wrap">
                {STATUSES.map((s) => (
                  <button key={s} onClick={() => setStatus(detail, s)} className="px-2.5 py-1 rounded-full text-[11.5px] capitalize" style={{ background: detail.status === s ? 'var(--color-primary)' : 'var(--color-hover)', color: detail.status === s ? 'var(--color-bg)' : 'var(--color-text)' }}>
                    {s.replace('-', ' ')}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>Tasks</Label>
              <div className="space-y-1.5 mb-2">
                {detail.tasks.map((t) => (
                  <div key={t.id} className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        const tasks = detail.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x))
                        await db.projects.update(detail.id, { tasks })
                        setDetail({ ...detail, tasks })
                      }}
                      className="h-4 w-4 rounded-sm border grid place-items-center shrink-0"
                      style={{ borderColor: t.done ? 'var(--color-success)' : 'var(--color-border)', background: t.done ? 'var(--color-success)' : 'transparent' }}
                    >
                      {t.done && <Check className="h-2.5 w-2.5" style={{ color: 'var(--color-bg)' }} />}
                    </button>
                    <span className={`text-[12.5px] ${t.done ? 'line-through opacity-60' : ''}`}>{t.title}</span>
                  </div>
                ))}
              </div>
              <TagListEditor
                values={[]}
                placeholder="Add a task"
                onChange={async (next) => {
                  if (!next.length) return
                  const tasks = [...detail.tasks, { id: createId(), title: next[next.length - 1], done: false }]
                  await db.projects.update(detail.id, { tasks })
                  setDetail({ ...detail, tasks })
                }}
              />
            </div>
            <div className="flex justify-end">
              <button onClick={() => { confirmDelete(detail); setDetail(null) }} className="flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--color-danger)' }}>
                <Trash2 className="h-3.5 w-3.5" /> Delete project
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
