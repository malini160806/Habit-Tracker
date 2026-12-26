import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Plus, Search, LayoutGrid, List as ListIcon, MoreVertical, Pin, Copy, Archive,
  ArchiveRestore, Trash2, Pencil, Clock, Target, Flame, CheckCircle2, GraduationCap,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { useCurrentUser, useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import {
  createLearningTopic, updateLearningTopic, deleteLearningTopic, archiveLearningTopic,
  duplicateLearningTopic, togglePinLearningTopic, setLearningStatus,
} from '@/lib/actions/learningActions'
import { VocabularySection } from './VocabularySection'
import {
  LearningTopicModal, emptyLearningForm, trackToForm, LEARNING_ICONS, LEARNING_COLORS,
  type LearningFormValue,
} from './LearningTopicModal'
import type { LearningStatus, LearningTrack } from '@/lib/db/types'

const STATUS_LABEL: Record<LearningStatus, string> = {
  'not-started': 'Not started', 'in-progress': 'In progress', paused: 'Paused',
  completed: 'Completed', mastered: 'Mastered', proficient: 'Mastered',
}
const STATUS_COLOR: Record<LearningStatus, string> = {
  'not-started': 'var(--color-text-secondary)', 'in-progress': 'var(--color-blue)', paused: 'var(--color-secondary)',
  completed: 'var(--color-success)', mastered: 'var(--color-success)', proficient: 'var(--color-success)',
}

export default function LearningPage() {
  const userId = useCurrentUserId()
  const user = useCurrentUser()
  const pushToast = useUiStore((s) => s.pushToast)
  const requestConfirm = useUiStore((s) => s.requestConfirm)

  const tracksRaw = useLiveQuery(() => (userId ? db.learningTracks.where('userId').equals(userId).toArray() : []), [userId])
  const tracks = tracksRaw ?? []

  // One-time, additive reconciliation with the now-retired separate "Skill
  // Development" page: that page only ever stored its topic names in
  // `user.skillsToLearn` (from onboarding or typed there directly) and lazily
  // created a learningTracks row on the first status change — so a skill a user
  // added but never touched the status of has no row here yet. Surface it instead
  // of silently losing access to it; never removes anything, never overwrites a row
  // that already exists.
  const reconciledRef = useRef(false)
  useEffect(() => {
    if (reconciledRef.current || !userId || !user || tracksRaw === undefined) return
    reconciledRef.current = true
    const existingTopics = new Set(tracksRaw.map((t) => t.topic.toLowerCase()))
    const missing = (user.skillsToLearn ?? []).filter((s) => s.trim() && !existingTopics.has(s.trim().toLowerCase()))
    if (missing.length === 0) return
    void Promise.all(missing.map((topic, i) => createLearningTopic(userId, { topic }, tracksRaw.length + i)))
  }, [userId, user, tracksRaw])

  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<LearningStatus | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sort, setSort] = useState<'recent' | 'progress' | 'name'>('recent')
  const [showArchived, setShowArchived] = useState(false)
  const [modalState, setModalState] = useState<{ mode: 'add' } | { mode: 'edit'; track: LearningTrack } | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  const active = tracks.filter((t) => !t.archived)
  const archived = tracks.filter((t) => t.archived)
  const categories = useMemo(
    () => Array.from(new Set(tracks.map((t) => t.category).filter((c): c is string => !!c))).sort(),
    [tracks],
  )

  const visible = useMemo(() => {
    const base = showArchived ? archived : active
    let list = base.filter((t) => {
      if (search && !t.topic.toLowerCase().includes(search.toLowerCase())) return false
      if (statusFilter !== 'all' && t.status !== statusFilter && !(statusFilter === 'mastered' && t.status === 'proficient')) return false
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false
      return true
    })
    list = [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      if (sort === 'name') return a.topic.localeCompare(b.topic)
      if (sort === 'progress') return b.progressPct - a.progressPct
      return (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '') || (b.sortOrder ?? 0) - (a.sortOrder ?? 0)
    })
    return list
  }, [active, archived, showArchived, search, statusFilter, categoryFilter, sort])

  const stats = useMemo(() => {
    const totalHours = active.reduce((sum, t) => sum + (t.loggedMinutes ?? 0), 0) / 60
    const completed = active.filter((t) => t.status === 'completed' || t.status === 'mastered' || t.status === 'proficient')
    const inProgress = active.filter((t) => t.status === 'in-progress')
    const avgProgress = active.length > 0 ? Math.round(active.reduce((s, t) => s + t.progressPct, 0) / active.length) : 0
    const upcoming = active
      .filter((t) => t.targetDate && t.targetDate >= new Date().toISOString().slice(0, 10) && t.status !== 'completed' && t.status !== 'mastered')
      .sort((a, b) => (a.targetDate ?? '').localeCompare(b.targetDate ?? ''))
      .slice(0, 1)
    return { total: active.length, active: inProgress.length, completed: completed.length, totalHours, avgProgress, nextDeadline: upcoming[0] }
  }, [active])

  async function handleSave(value: LearningFormValue) {
    if (!userId) return
    const payload = {
      topic: value.topic, description: value.description || undefined, icon: value.icon, color: value.color,
      category: value.category || undefined, difficulty: value.difficulty || undefined,
      startDate: value.startDate || undefined, targetDate: value.targetDate || undefined,
      targetFrequency: value.targetFrequency || undefined, targetAmount: value.targetAmount || undefined,
      status: value.status, progressPct: value.progressPct, autoProgressFromMilestones: value.autoProgressFromMilestones,
      notes: value.notes || undefined, resources: value.resources, milestones: value.milestones,
    }
    if (modalState?.mode === 'edit') {
      await updateLearningTopic(modalState.track.id, payload)
      pushToast({ message: 'Learning topic updated', variant: 'success' })
    } else {
      await createLearningTopic(userId, payload, active.length)
      pushToast({ message: 'Learning topic added', variant: 'success' })
    }
    setModalState(null)
  }

  function confirmDelete(track: LearningTrack) {
    requestConfirm({
      title: `Delete "${track.topic}"?`,
      description: 'This permanently deletes this learning topic, its notes, resources and milestones. This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        await deleteLearningTopic(track.id)
        pushToast({ message: 'Learning topic deleted', variant: 'info' })
      },
    })
  }

  if (!userId) return null

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Learning</h2>
        <Button onClick={() => setModalState({ mode: 'add' })}><Plus className="h-4 w-4" /> Add Learning Topic</Button>
      </div>

      {tracks.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <StatTile icon={GraduationCap} label="Topics" value={String(stats.total)} />
          <StatTile icon={Flame} label="In progress" value={String(stats.active)} />
          <StatTile icon={CheckCircle2} label="Completed" value={String(stats.completed)} />
          <StatTile icon={Clock} label="Hours logged" value={stats.totalHours.toFixed(1)} />
          <StatTile icon={Target} label="Avg. progress" value={`${stats.avgProgress}%`} />
        </div>
      )}

      {tracks.length === 0 ? (
        <Card>
          <EmptyState
            icon={GraduationCap}
            title="What would you like to learn?"
            description="Create your own learning journey, track your progress and grow at your own pace."
            action={<Button onClick={() => setModalState({ mode: 'add' })}><Plus className="h-4 w-4" /> Add Learning Topic</Button>}
          />
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'var(--color-text-secondary)' }} />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search topics..." className="pl-8" />
            </div>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="!w-auto">
              <option value="all">All statuses</option>
              {(['not-started', 'in-progress', 'paused', 'completed', 'mastered'] as LearningStatus[]).map((s) => (
                <option key={s} value={s}>{STATUS_LABEL[s]}</option>
              ))}
            </Select>
            {categories.length > 0 && (
              <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="!w-auto">
                <option value="all">All categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            )}
            <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="!w-auto">
              <option value="recent">Recently updated</option>
              <option value="progress">Most progress</option>
              <option value="name">Name</option>
            </Select>
            <div className="flex rounded-lg border overflow-hidden" style={{ borderColor: 'var(--color-border)' }}>
              <button onClick={() => setView('grid')} className="p-2" style={{ background: view === 'grid' ? 'var(--color-hover)' : 'transparent' }} aria-label="Grid view">
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => setView('list')} className="p-2" style={{ background: view === 'list' ? 'var(--color-hover)' : 'transparent' }} aria-label="List view">
                <ListIcon className="h-3.5 w-3.5" />
              </button>
            </div>
            {archived.length > 0 && (
              <button
                onClick={() => setShowArchived((v) => !v)}
                className="text-[12px] px-2.5 py-1.5 rounded-lg"
                style={{ color: 'var(--color-text-secondary)', background: showArchived ? 'var(--color-hover)' : 'transparent' }}
              >
                {showArchived ? 'Showing archived' : `Archived (${archived.length})`}
              </button>
            )}
          </div>

          {visible.length === 0 ? (
            <Card><EmptyState icon={Search} title="No topics match" description="Try a different search or filter." /></Card>
          ) : (
            <div className={view === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5' : 'space-y-2.5'}>
              {visible.map((t) => (
                <TopicCard
                  key={t.id}
                  track={t}
                  view={view}
                  menuOpen={openMenuId === t.id}
                  onToggleMenu={() => setOpenMenuId(openMenuId === t.id ? null : t.id)}
                  onEdit={() => { setModalState({ mode: 'edit', track: t }); setOpenMenuId(null) }}
                  onDelete={() => { confirmDelete(t); setOpenMenuId(null) }}
                  onArchiveToggle={() => { archiveLearningTopic(t.id, !t.archived); setOpenMenuId(null) }}
                  onDuplicate={() => { duplicateLearningTopic(t, active.length); setOpenMenuId(null) }}
                  onTogglePin={() => { togglePinLearningTopic(t.id, !t.pinned); setOpenMenuId(null) }}
                  onStatusChange={(status) => setLearningStatus(t.id, status)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <VocabularySection />

      {modalState && (
        <LearningTopicModal
          key={modalState.mode === 'edit' ? modalState.track.id : 'new'}
          open
          onClose={() => setModalState(null)}
          onSave={handleSave}
          initial={modalState.mode === 'edit' ? trackToForm(modalState.track) : emptyLearningForm()}
          existingCategories={categories}
          title={modalState.mode === 'edit' ? 'Edit learning topic' : 'Add Learning Topic'}
        />
      )}
    </div>
  )
}

function StatTile({ icon: Icon, label, value }: { icon: typeof GraduationCap; label: string; value: string }) {
  return (
    <Card className="!p-3.5">
      <div className="flex items-center gap-1.5 mb-1" style={{ color: 'var(--color-text-secondary)' }}>
        <Icon className="h-3.5 w-3.5" />
        <span className="text-[11px]">{label}</span>
      </div>
      <p className="text-[19px]" style={{ fontFamily: 'var(--font-mono)' }}>{value}</p>
    </Card>
  )
}

interface TopicCardProps {
  track: LearningTrack
  view: 'grid' | 'list'
  menuOpen: boolean
  onToggleMenu: () => void
  onEdit: () => void
  onDelete: () => void
  onArchiveToggle: () => void
  onDuplicate: () => void
  onTogglePin: () => void
  onStatusChange: (status: LearningStatus) => void
}

function TopicCard(p: TopicCardProps) {
  const Icon = LEARNING_ICONS[p.track.icon ?? 'book-open'] ?? GraduationCap
  const color = p.track.color ?? LEARNING_COLORS[0]

  return (
    <Card className={p.view === 'list' ? '!p-3.5 flex items-center gap-3' : '!p-4 relative'}>
      <div className={p.view === 'list' ? 'flex items-center gap-3 flex-1 min-w-0' : ''}>
        <div className="h-9 w-9 rounded-xl grid place-items-center shrink-0" style={{ background: `${color}33` }}>
          <Icon className="h-4.5 w-4.5" style={{ color }} />
        </div>
        <div className={p.view === 'list' ? 'min-w-0 flex-1' : 'mt-3'}>
          <div className="flex items-center gap-1.5 min-w-0">
            {p.track.pinned && <Pin className="h-3 w-3 shrink-0" style={{ color: 'var(--color-secondary)' }} />}
            <p className="text-[13.5px] font-medium truncate">{p.track.topic}</p>
          </div>
          {p.track.category && <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>{p.track.category}</p>}
        </div>
      </div>

      <div className={p.view === 'list' ? 'flex items-center gap-3 shrink-0' : 'mt-3'}>
        <div className={p.view === 'list' ? 'w-28' : 'w-full'}>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
            <div className="h-full rounded-full" style={{ width: `${p.track.progressPct}%`, background: color }} />
          </div>
        </div>
        <Select
          value={p.track.status === 'proficient' ? 'mastered' : p.track.status}
          onChange={(e) => p.onStatusChange(e.target.value as LearningStatus)}
          className={p.view === 'list' ? '!w-auto !py-1 text-[11.5px]' : 'mt-2 text-[11.5px]'}
          style={{ color: STATUS_COLOR[p.track.status] }}
        >
          {(['not-started', 'in-progress', 'paused', 'completed', 'mastered'] as LearningStatus[]).map((s) => (
            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
          ))}
        </Select>
      </div>

      <div className={p.view === 'list' ? 'relative shrink-0' : 'absolute top-3 right-3'}>
        <button onClick={p.onToggleMenu} aria-label="Topic actions" style={{ color: 'var(--color-text-secondary)' }}>
          <MoreVertical className="h-4 w-4" />
        </button>
        {p.menuOpen && (
          <div
            className="absolute right-0 top-6 w-44 rounded-xl border p-1.5 text-[12.5px] z-20"
            style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
          >
            <MenuItem icon={Pencil} label="Edit" onClick={p.onEdit} />
            <MenuItem icon={Pin} label={p.track.pinned ? 'Unpin' : 'Pin'} onClick={p.onTogglePin} />
            <MenuItem icon={Copy} label="Duplicate" onClick={p.onDuplicate} />
            <MenuItem icon={p.track.archived ? ArchiveRestore : Archive} label={p.track.archived ? 'Restore' : 'Archive'} onClick={p.onArchiveToggle} />
            <MenuItem icon={Trash2} label="Delete" onClick={p.onDelete} danger />
          </div>
        )}
      </div>
    </Card>
  )
}

function MenuItem({ icon: Icon, label, onClick, danger }: { icon: typeof Pencil; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-[var(--color-hover)]"
      style={{ color: danger ? 'var(--color-danger)' : 'var(--color-text)' }}
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  )
}
