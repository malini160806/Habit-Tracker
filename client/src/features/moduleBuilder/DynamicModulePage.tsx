import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Pencil, Trash2, LayoutGrid, Table as TableIcon, PackageOpen, FileQuestion } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { deleteModuleRecord } from '@/lib/actions/moduleActions'
import { resolveModuleIcon } from '@/lib/moduleEngine/icons'
import { formatFieldValue } from '@/lib/moduleEngine/format'
import { DynamicRecordModal } from './DynamicRecordModal'
import { EditModuleModal } from './EditModuleModal'
import type { ModuleRecord } from '@/lib/db/types'

export default function DynamicModulePage() {
  const { moduleId } = useParams<{ moduleId: string }>()
  const navigate = useNavigate()
  const userId = useCurrentUserId()
  const requestConfirm = useUiStore((s) => s.requestConfirm)
  const pushToast = useUiStore((s) => s.pushToast)

  const [recordModalOpen, setRecordModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<ModuleRecord | undefined>(undefined)
  const [editingModule, setEditingModule] = useState(false)
  const [view, setView] = useState<'table' | 'card'>('table')

  const module = useLiveQuery(async () => {
    if (!moduleId) return undefined
    return db.moduleDefinitions.get(moduleId)
  }, [moduleId])

  const records = useLiveQuery(async () => {
    if (!moduleId) return []
    const rows = await db.moduleRecords.where('moduleId').equals(moduleId).toArray()
    return rows.filter((r) => !r.deletedAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [moduleId]) ?? []

  if (module === undefined) return null

  if (!module || module.userId !== userId || module.deletedAt) {
    return (
      <EmptyState
        icon={FileQuestion}
        title="Module not found"
        description="This module doesn't exist, or has been deleted. Check Settings → Trash if you're looking to restore it."
        action={<Button onClick={() => navigate('/today')}>Back to Today</Button>}
      />
    )
  }

  const Icon = resolveModuleIcon(module.icon)
  const sortedFields = [...module.fields].sort((a, b) => a.order - b.order).filter((f) => !f.hidden)
  const tableFields = sortedFields.filter((f) => f.showInTable !== false)

  function openNew() {
    setEditingRecord(undefined)
    setRecordModalOpen(true)
  }

  function openEdit(record: ModuleRecord) {
    setEditingRecord(record)
    setRecordModalOpen(true)
  }

  function handleDelete(record: ModuleRecord) {
    requestConfirm({
      title: 'Delete this record?',
      description: 'This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        await deleteModuleRecord(record.id)
        pushToast({ message: 'Record deleted', variant: 'info' })
      },
    })
  }

  return (
    <div className="space-y-5">
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl grid place-items-center shrink-0" style={{ background: module.color + '33', color: module.color }}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[18px] truncate" style={{ fontFamily: 'var(--font-display)' }}>{module.name}</h1>
            {module.description && <p className="text-[12.5px] truncate" style={{ color: 'var(--color-text-secondary)' }}>{module.description}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => setEditingModule(true)} className="p-2 rounded-lg hover:bg-[var(--color-hover)]" aria-label="Edit module">
            <Pencil className="h-4 w-4" />
          </button>
          <Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> Add record</Button>
        </div>
      </Card>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 rounded-lg p-1" style={{ background: 'var(--color-hover)' }}>
          <button type="button" onClick={() => setView('table')} className="p-1.5 rounded-md" style={{ background: view === 'table' ? 'var(--color-card)' : 'transparent' }} aria-label="Table view">
            <TableIcon className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setView('card')} className="p-1.5 rounded-md" style={{ background: view === 'card' ? 'var(--color-card)' : 'transparent' }} aria-label="Card view">
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
        <p className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>{records.length} record{records.length === 1 ? '' : 's'}</p>
      </div>

      {records.length === 0 ? (
        <EmptyState
          icon={PackageOpen}
          title="No records yet"
          description={`Add your first ${module.name.toLowerCase()} entry to get started.`}
          action={<Button onClick={openNew}><Plus className="h-4 w-4" /> Add record</Button>}
        />
      ) : view === 'table' ? (
        <Card className="!p-0 overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                {tableFields.map((f) => (
                  <th key={f.id} className="text-left font-medium px-4 py-2.5 whitespace-nowrap" style={{ color: 'var(--color-text-secondary)' }}>{f.label}</th>
                ))}
                <th className="w-16" />
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b last:border-0 cursor-pointer hover:bg-[var(--color-hover)]" style={{ borderColor: 'var(--color-border)' }} onClick={() => openEdit(r)}>
                  {tableFields.map((f) => (
                    <td key={f.id} className="px-4 py-2.5 whitespace-nowrap max-w-[220px] truncate">{formatFieldValue(f, r.data[f.id])}</td>
                  ))}
                  <td className="px-2 text-right">
                    <button type="button" onClick={(e) => { e.stopPropagation(); handleDelete(r) }} className="p-1.5 rounded-lg hover:bg-[var(--color-hover)]" style={{ color: 'var(--color-danger)' }} aria-label="Delete record">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {records.map((r) => (
            <Card key={r.id} className="cursor-pointer hover:opacity-90 space-y-1.5" onClick={() => openEdit(r)}>
              {sortedFields.slice(0, 4).map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span style={{ color: 'var(--color-text-secondary)' }}>{f.label}</span>
                  <span className="truncate max-w-[60%]">{formatFieldValue(f, r.data[f.id])}</span>
                </div>
              ))}
              <div className="flex justify-end pt-1">
                <button type="button" onClick={(e) => { e.stopPropagation(); handleDelete(r) }} className="p-1 rounded-lg hover:bg-[var(--color-hover)]" style={{ color: 'var(--color-danger)' }} aria-label="Delete record">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <DynamicRecordModal
        open={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        moduleId={module.id}
        fields={module.fields}
        record={editingRecord}
      />
      {editingModule && <EditModuleModal module={module} onClose={() => setEditingModule(false)} />}
    </div>
  )
}
