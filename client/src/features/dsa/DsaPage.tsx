import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, ExternalLink, Trash2, Pencil, Binary } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { DsaFormModal } from './DsaFormModal'
import { db } from '@/lib/db/db'
import { deleteDsaProblem } from '@/lib/actions/dsaActions'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { todayKey } from '@/lib/utils/dates'
import type { DsaProblem } from '@/lib/db/types'

const DIFFICULTY_COLOR = { easy: 'var(--color-success)', medium: 'var(--color-secondary)', hard: 'var(--color-danger)' }

export default function DsaPage() {
  const userId = useCurrentUserId()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<DsaProblem | undefined>(undefined)
  const [filter, setFilter] = useState<'all' | 'solved' | 'unsolved' | 'revision'>('all')
  const requestConfirm = useUiStore((s) => s.requestConfirm)

  const problems = useLiveQuery(() => (userId ? db.dsaProblems.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const today = todayKey()
  const solvedToday = problems.filter((p) => p.solved && p.createdAt.startsWith(today)).length

  const topicStats = useMemo(() => {
    const map = new Map<string, number>()
    problems.filter((p) => p.solved).forEach((p) => map.set(p.topic, (map.get(p.topic) ?? 0) + 1))
    return Array.from(map.entries()).map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count).slice(0, 8)
  }, [problems])

  const filtered = problems.filter((p) => {
    if (filter === 'solved') return p.solved
    if (filter === 'unsolved') return !p.solved
    if (filter === 'revision') return !!p.nextRevisionAt && p.nextRevisionAt <= today
    return true
  })

  function confirmDelete(p: DsaProblem) {
    requestConfirm({ title: 'Delete this problem?', description: p.name, danger: true, confirmLabel: 'Delete', onConfirm: () => deleteDsaProblem(p.id) })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>DSA Tracker</h2>
          <p className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>{solvedToday} solved today · {problems.filter((p) => p.solved).length} total solved</p>
        </div>
        <Button size="sm" onClick={() => { setEditing(undefined); setFormOpen(true) }}><Plus className="h-4 w-4" /> Add problem</Button>
      </div>

      {topicStats.length > 0 && (
        <Card className="!p-4">
          <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Topic-wise progress</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={topicStats} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <YAxis type="category" dataKey="topic" width={100} tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <Tooltip contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', fontSize: 12 }} />
              <Bar dataKey="count" fill="var(--color-primary)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      <div className="flex gap-1.5">
        {(['all', 'solved', 'unsolved', 'revision'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className="px-3 py-1.5 rounded-full text-[12.5px] capitalize" style={{ background: filter === f ? 'var(--color-primary)' : 'var(--color-hover)', color: filter === f ? 'var(--color-bg)' : 'var(--color-text)' }}>{f}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card><EmptyState icon={Binary} title="No problems yet" description="Log your DSA practice to track progress over time." /></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => (
            <Card key={p.id} className="!p-3.5 flex items-center gap-3">
              <span className="h-2 w-2 rounded-full shrink-0" style={{ background: DIFFICULTY_COLOR[p.difficulty] }} />
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium truncate">{p.name}</p>
                <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>{p.platform} · {p.topic} · {p.language}</p>
              </div>
              {p.url && <a href={p.url} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" style={{ color: 'var(--color-text-secondary)' }} /></a>}
              <button onClick={() => { setEditing(p); setFormOpen(true) }}><Pencil className="h-3.5 w-3.5" style={{ color: 'var(--color-text-secondary)' }} /></button>
              <button onClick={() => confirmDelete(p)}><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} /></button>
            </Card>
          ))}
        </div>
      )}

      <DsaFormModal open={formOpen} onClose={() => setFormOpen(false)} problem={editing} />
    </div>
  )
}
