import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash2, Users } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input, Label, Select } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { createId } from '@/lib/utils/id'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useSettings } from '@/lib/hooks/useCurrentUser'
import type { FreelanceProject } from '@/lib/db/types'

export default function FreelancingPage() {
  const userId = useCurrentUserId()
  const settings = useSettings()
  const currency = settings?.currency ?? 'INR'
  const [clientFormOpen, setClientFormOpen] = useState(false)
  const [projectFormOpen, setProjectFormOpen] = useState(false)
  const [clientName, setClientName] = useState('')
  const [projectForm, setProjectForm] = useState({ clientId: '', title: '', totalAmount: '' })

  const clients = useLiveQuery(() => (userId ? db.freelanceClients.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const projects = useLiveQuery(() => (userId ? db.freelanceProjects.where('userId').equals(userId).toArray() : []), [userId]) ?? []

  const totalRevenue = projects.reduce((s, p) => s + p.amountPaid, 0)
  const pending = projects.reduce((s, p) => s + (p.totalAmount - p.amountPaid), 0)

  async function addClient() {
    if (!userId || !clientName.trim()) return
    await db.freelanceClients.add({ id: createId(), userId, name: clientName, createdAt: new Date().toISOString() })
    setClientName(''); setClientFormOpen(false)
  }

  async function addProject() {
    if (!userId || !projectForm.title.trim() || !projectForm.clientId) return
    await db.freelanceProjects.add({
      id: createId(), userId, clientId: projectForm.clientId, title: projectForm.title, status: 'planning',
      milestones: [], totalAmount: Number(projectForm.totalAmount) || 0, amountPaid: 0, currency, createdAt: new Date().toISOString(),
    })
    setProjectForm({ clientId: '', title: '', totalAmount: '' }); setProjectFormOpen(false)
  }

  async function logPayment(p: FreelanceProject, amount: number) {
    await db.freelanceProjects.update(p.id, { amountPaid: Math.min(p.totalAmount, p.amountPaid + amount) })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Freelancing</h2>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setClientFormOpen(true)}><Plus className="h-4 w-4" /> Client</Button>
          <Button size="sm" onClick={() => setProjectFormOpen(true)}><Plus className="h-4 w-4" /> Project</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
        <Card className="!p-4 text-center"><p className="text-[18px] font-[var(--font-mono)]" style={{ color: 'var(--color-success)' }}>{currency} {totalRevenue.toLocaleString()}</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>revenue collected</p></Card>
        <Card className="!p-4 text-center"><p className="text-[18px] font-[var(--font-mono)]" style={{ color: 'var(--color-secondary)' }}>{currency} {pending.toLocaleString()}</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>pending payment</p></Card>
        <Card className="!p-4 text-center"><p className="text-[18px] font-[var(--font-mono)]">{clients.length}</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>clients</p></Card>
      </div>

      {projects.length === 0 ? (
        <Card><EmptyState icon={Users} title="No projects yet" description="Add a client, then a project, to start tracking freelance work." /></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => {
            const client = clients.find((c) => c.id === p.clientId)
            const pct = p.totalAmount ? Math.min(100, (p.amountPaid / p.totalAmount) * 100) : 0
            return (
              <Card key={p.id} className="!p-4">
                <p className="text-[13.5px] font-medium truncate">{p.title}</p>
                <p className="text-[11.5px] mb-2.5" style={{ color: 'var(--color-text-secondary)' }}>{client?.name ?? 'Unknown client'} · {p.status}</p>
                <div className="h-1.5 rounded-full overflow-hidden mb-1.5" style={{ background: 'var(--color-border)' }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--color-success)' }} />
                </div>
                <p className="text-[11px] mb-2.5" style={{ color: 'var(--color-text-secondary)' }}>{p.currency} {p.amountPaid.toLocaleString()} / {p.totalAmount.toLocaleString()}</p>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => logPayment(p, p.totalAmount * 0.25)}>+25%</Button>
                  <Button size="sm" variant="secondary" onClick={() => db.freelanceProjects.update(p.id, { status: 'completed' })}>Mark done</Button>
                  <button onClick={() => db.freelanceProjects.delete(p.id)} className="ml-auto"><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} /></button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal open={clientFormOpen} onClose={() => setClientFormOpen(false)} title="Add client">
        <div className="space-y-3">
          <div><Label>Name</Label><Input autoFocus value={clientName} onChange={(e) => setClientName(e.target.value)} /></div>
          <div className="flex justify-end gap-2.5"><Button variant="ghost" onClick={() => setClientFormOpen(false)}>Cancel</Button><Button onClick={addClient} disabled={!clientName.trim()}>Add</Button></div>
        </div>
      </Modal>

      <Modal open={projectFormOpen} onClose={() => setProjectFormOpen(false)} title="Add project">
        <div className="space-y-3">
          <div>
            <Label>Client</Label>
            <Select value={projectForm.clientId} onChange={(e) => setProjectForm({ ...projectForm, clientId: e.target.value })}>
              <option value="">Select a client</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div><Label>Project title</Label><Input value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} /></div>
          <div><Label>Total amount ({currency})</Label><Input type="number" value={projectForm.totalAmount} onChange={(e) => setProjectForm({ ...projectForm, totalAmount: e.target.value })} /></div>
          <div className="flex justify-end gap-2.5"><Button variant="ghost" onClick={() => setProjectFormOpen(false)}>Cancel</Button><Button onClick={addProject} disabled={!projectForm.title.trim() || !projectForm.clientId}>Add</Button></div>
        </div>
      </Modal>
    </div>
  )
}
