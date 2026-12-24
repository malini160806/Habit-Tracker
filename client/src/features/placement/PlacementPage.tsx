import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input, Label, Textarea } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { createPlacementApplication, updatePlacementApplication, deletePlacementApplication } from '@/lib/actions/placementActions'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import type { PipelineStage, PlacementApplication } from '@/lib/db/types'
import { Briefcase } from 'lucide-react'

const STAGES: { key: PipelineStage; label: string }[] = [
  { key: 'applied', label: 'Applied' },
  { key: 'online-assessment', label: 'Online Assessment' },
  { key: 'technical-interview', label: 'Technical' },
  { key: 'hr-interview', label: 'HR' },
  { key: 'offer', label: 'Offer' },
  { key: 'rejected', label: 'Rejected' },
]

export default function PlacementPage() {
  const userId = useCurrentUserId()
  const [formOpen, setFormOpen] = useState(false)
  const [detail, setDetail] = useState<PlacementApplication | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [form, setForm] = useState({ company: '', role: '', salaryPackage: '', jobUrl: '' })

  const apps = useLiveQuery(() => (userId ? db.placementApplications.where('userId').equals(userId).toArray() : []), [userId]) ?? []

  async function create() {
    if (!userId || !form.company.trim()) return
    await createPlacementApplication({
      userId, company: form.company, role: form.role, appliedAt: new Date().toISOString().slice(0, 10),
      salaryPackage: form.salaryPackage, jobUrl: form.jobUrl, referral: false, stage: 'applied',
    })
    setForm({ company: '', role: '', salaryPackage: '', jobUrl: '' })
    setFormOpen(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Placement Tracker</h2>
        <Button size="sm" onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" /> Add application</Button>
      </div>

      {apps.length === 0 ? (
        <Card><EmptyState icon={Briefcase} title="No applications yet" description="Track your job applications through every stage." action={<Button size="sm" onClick={() => setFormOpen(true)}>Add application</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {STAGES.map((stage) => (
            <div
              key={stage.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { if (dragId) { updatePlacementApplication(dragId, { stage: stage.key }); setDragId(null) } }}
              className="rounded-2xl border p-2.5 min-h-[160px]"
              style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}
            >
              <p className="text-[10.5px] uppercase tracking-wide font-medium mb-2 px-1" style={{ color: 'var(--color-text-secondary)' }}>{stage.label}</p>
              <div className="space-y-1.5">
                {apps.filter((a) => a.stage === stage.key).map((a) => (
                  <div key={a.id} draggable onDragStart={() => setDragId(a.id)} onClick={() => setDetail(a)} className="rounded-lg px-2.5 py-2 text-[12px] cursor-grab" style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)' }}>
                    <p className="font-medium truncate">{a.company}</p>
                    <p className="truncate" style={{ color: 'var(--color-text-secondary)' }}>{a.role}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Add application">
        <div className="space-y-3">
          <div><Label>Company</Label><Input autoFocus value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></div>
          <div><Label>Role</Label><Input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Package</Label><Input value={form.salaryPackage} onChange={(e) => setForm({ ...form, salaryPackage: e.target.value })} /></div>
            <div><Label>Job URL</Label><Input value={form.jobUrl} onChange={(e) => setForm({ ...form, jobUrl: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2.5"><Button variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button><Button onClick={create} disabled={!form.company.trim()}>Add</Button></div>
        </div>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.company}>
        {detail && (
          <div className="space-y-3">
            <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>{detail.role} · {detail.salaryPackage || 'No package listed'}</p>
            <div>
              <Label>Notes</Label>
              <Textarea
                rows={4}
                defaultValue={detail.notes}
                onBlur={(e) => updatePlacementApplication(detail.id, { notes: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-[12.5px]">
              <input type="checkbox" checked={detail.referral} onChange={(e) => { updatePlacementApplication(detail.id, { referral: e.target.checked }); setDetail({ ...detail, referral: e.target.checked }) }} />
              Referral
            </label>
            <div className="flex justify-end">
              <button onClick={() => { deletePlacementApplication(detail.id); setDetail(null) }} className="flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--color-danger)' }}>
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
