import { useState } from 'react'
import {
  BookOpen, Music, Palette, Code2, Globe, Dumbbell, Mic2, ChefHat, Camera, Briefcase,
  Plus, Trash2, Link as LinkIcon,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label, Textarea, Select } from '@/components/ui/Field'
import type { LearningMilestone, LearningResource, LearningStatus, LearningTrack } from '@/lib/db/types'

export const LEARNING_ICONS: Record<string, typeof BookOpen> = {
  'book-open': BookOpen, music: Music, palette: Palette, code: Code2, globe: Globe,
  dumbbell: Dumbbell, mic: Mic2, chef: ChefHat, camera: Camera, briefcase: Briefcase,
}

export const LEARNING_COLORS = ['#B9A0F5', '#91B8ED', '#EBA8C4', '#91CEAA', '#F2CB75', '#E38B8B']

const STATUS_OPTIONS: { value: LearningStatus; label: string }[] = [
  { value: 'not-started', label: 'Not started' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
  { value: 'mastered', label: 'Mastered' },
]

export interface LearningFormValue {
  topic: string
  description: string
  icon: string
  color: string
  category: string
  difficulty: '' | 'beginner' | 'intermediate' | 'advanced'
  startDate: string
  targetDate: string
  targetFrequency: '' | 'daily' | 'weekly'
  targetAmount: string
  status: LearningStatus
  progressPct: number
  autoProgressFromMilestones: boolean
  notes: string
  resources: LearningResource[]
  milestones: LearningMilestone[]
}

export function emptyLearningForm(): LearningFormValue {
  return {
    topic: '', description: '', icon: 'book-open', color: LEARNING_COLORS[0], category: '',
    difficulty: '', startDate: '', targetDate: '', targetFrequency: '', targetAmount: '',
    status: 'not-started', progressPct: 0, autoProgressFromMilestones: false, notes: '',
    resources: [], milestones: [],
  }
}

export function trackToForm(t: LearningTrack): LearningFormValue {
  return {
    topic: t.topic, description: t.description ?? '', icon: t.icon ?? 'book-open', color: t.color ?? LEARNING_COLORS[0],
    category: t.category ?? '', difficulty: t.difficulty ?? '', startDate: t.startDate ?? '', targetDate: t.targetDate ?? '',
    targetFrequency: t.targetFrequency ?? '', targetAmount: t.targetAmount ?? '',
    status: t.status === 'proficient' ? 'mastered' : t.status, progressPct: t.progressPct,
    autoProgressFromMilestones: t.autoProgressFromMilestones ?? false, notes: t.notes ?? '',
    resources: t.resources ?? [], milestones: t.milestones ?? [],
  }
}

interface LearningTopicModalProps {
  open: boolean
  onClose: () => void
  onSave: (value: LearningFormValue) => void
  initial: LearningFormValue
  existingCategories: string[]
  title: string
}

export function LearningTopicModal({ open, onClose, onSave, initial, existingCategories, title }: LearningTopicModalProps) {
  // `initial` only needs to seed state once per mount — the parent remounts this
  // modal with a fresh `key` per topic (or per "add new") so switching which topic
  // is being edited always starts from a clean, correctly-seeded form.
  const [value, setValue] = useState(initial)
  const [newResourceLabel, setNewResourceLabel] = useState('')
  const [newResourceUrl, setNewResourceUrl] = useState('')
  const [newMilestone, setNewMilestone] = useState('')

  function set<K extends keyof LearningFormValue>(key: K, v: LearningFormValue[K]) {
    setValue((prev) => ({ ...prev, [key]: v }))
  }

  const milestoneProgress = value.milestones.length > 0
    ? Math.round((value.milestones.filter((m) => m.done).length / value.milestones.length) * 100)
    : null

  function addResource() {
    if (!newResourceLabel.trim() || !newResourceUrl.trim()) return
    set('resources', [...value.resources, { id: String(Date.now()), label: newResourceLabel.trim(), url: newResourceUrl.trim() }])
    setNewResourceLabel('')
    setNewResourceUrl('')
  }

  function addMilestone() {
    if (!newMilestone.trim()) return
    set('milestones', [...value.milestones, { id: String(Date.now()), title: newMilestone.trim(), done: false }])
    setNewMilestone('')
  }

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="620px">
      <div className="space-y-4">
        <div>
          <Label>Topic name</Label>
          <Input autoFocus value={value.topic} onChange={(e) => set('topic', e.target.value)} placeholder="e.g. Guitar, Spanish, Graphic design..." />
        </div>

        <div>
          <Label>Description</Label>
          <Textarea rows={2} value={value.description} onChange={(e) => set('description', e.target.value)} placeholder="What do you want to get out of this?" />
        </div>

        <div>
          <Label>Icon</Label>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(LEARNING_ICONS).map(([key, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => set('icon', key)}
                className="h-8 w-8 rounded-lg grid place-items-center border"
                style={{ borderColor: value.icon === key ? value.color : 'var(--color-border)', background: value.icon === key ? `${value.color}33` : 'var(--color-bg-secondary)' }}
              >
                <Icon className="h-4 w-4" style={{ color: value.icon === key ? value.color : 'var(--color-text-secondary)' }} />
              </button>
            ))}
          </div>
        </div>

        <div>
          <Label>Color</Label>
          <div className="flex gap-1.5">
            {LEARNING_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set('color', c)}
                className="h-8 w-8 rounded-full border-2"
                style={{ background: c, borderColor: value.color === c ? 'var(--color-text)' : 'transparent' }}
                aria-label={`Use color ${c}`}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Category</Label>
            <Input list="learning-categories" value={value.category} onChange={(e) => set('category', e.target.value)} placeholder="e.g. Music, Language..." />
            <datalist id="learning-categories">
              {existingCategories.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>
          <div>
            <Label>Difficulty</Label>
            <Select value={value.difficulty} onChange={(e) => set('difficulty', e.target.value as LearningFormValue['difficulty'])}>
              <option value="">Not specified</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div><Label>Start date</Label><Input type="date" value={value.startDate} onChange={(e) => set('startDate', e.target.value)} /></div>
          <div><Label>Target completion date</Label><Input type="date" value={value.targetDate} onChange={(e) => set('targetDate', e.target.value)} /></div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Learning target</Label>
            <Select value={value.targetFrequency} onChange={(e) => set('targetFrequency', e.target.value as LearningFormValue['targetFrequency'])}>
              <option value="">No target</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </Select>
          </div>
          <div>
            <Label>Target amount</Label>
            <Input value={value.targetAmount} onChange={(e) => set('targetAmount', e.target.value)} placeholder="e.g. 30 minutes" />
          </div>
        </div>

        <div>
          <Label>Status</Label>
          <Select value={value.status} onChange={(e) => set('status', e.target.value as LearningStatus)}>
            {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <Label>Progress</Label>
            <span className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>
              {milestoneProgress !== null && value.autoProgressFromMilestones ? milestoneProgress : value.progressPct}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={milestoneProgress !== null && value.autoProgressFromMilestones ? milestoneProgress : value.progressPct}
            onChange={(e) => set('progressPct', Number(e.target.value))}
            disabled={milestoneProgress !== null && value.autoProgressFromMilestones}
            className="w-full accent-[var(--color-primary)]"
          />
          {value.milestones.length > 0 && (
            <label className="flex items-center gap-2 mt-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--color-text-secondary)' }}>
              <input type="checkbox" checked={value.autoProgressFromMilestones} onChange={(e) => set('autoProgressFromMilestones', e.target.checked)} />
              Calculate progress automatically from completed milestones
            </label>
          )}
        </div>

        <div>
          <Label>Milestones</Label>
          <div className="space-y-1.5 mb-2">
            {value.milestones.map((m) => (
              <div key={m.id} className="flex items-center gap-2 text-[12.5px]">
                <input type="checkbox" checked={m.done} onChange={() => set('milestones', value.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)))} />
                <span className="flex-1" style={{ textDecoration: m.done ? 'line-through' : 'none', color: m.done ? 'var(--color-text-secondary)' : 'var(--color-text)' }}>{m.title}</span>
                <button type="button" onClick={() => set('milestones', value.milestones.filter((x) => x.id !== m.id))}>
                  <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Input value={newMilestone} onChange={(e) => setNewMilestone(e.target.value)} placeholder="Add a milestone..." onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addMilestone() } }} />
            <Button type="button" variant="secondary" size="sm" onClick={addMilestone}><Plus className="h-3.5 w-3.5" /></Button>
          </div>
        </div>

        <div>
          <Label>Resources &amp; reference links</Label>
          <div className="space-y-1.5 mb-2">
            {value.resources.map((r) => (
              <div key={r.id} className="flex items-center gap-2 text-[12.5px]">
                <LinkIcon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-text-secondary)' }} />
                <a href={r.url} target="_blank" rel="noreferrer" className="flex-1 truncate underline">{r.label}</a>
                <button type="button" onClick={() => set('resources', value.resources.filter((x) => x.id !== r.id))}>
                  <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} />
                </button>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
            <Input value={newResourceLabel} onChange={(e) => setNewResourceLabel(e.target.value)} placeholder="Label" />
            <Input value={newResourceUrl} onChange={(e) => setNewResourceUrl(e.target.value)} placeholder="https://..." />
            <Button type="button" variant="secondary" size="sm" onClick={addResource}><Plus className="h-3.5 w-3.5" /></Button>
          </div>
        </div>

        <div>
          <Label>Notes</Label>
          <Textarea rows={3} value={value.notes} onChange={(e) => set('notes', e.target.value)} />
        </div>

        <div className="flex justify-end gap-2.5 pt-1">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave(value)} disabled={!value.topic.trim()}>Save topic</Button>
        </div>
      </div>
    </Modal>
  )
}
