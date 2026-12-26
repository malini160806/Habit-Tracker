import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Search, NotebookPen, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Input, Textarea, Label } from '@/components/ui/Field'
import { TagListEditor } from '@/components/ui/TagListEditor'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { upsertTodayJournalField, deleteJournalEntry } from '@/lib/actions/journalActions'
import { todayKey } from '@/lib/utils/dates'
import { format, parseISO } from 'date-fns'

const PROMPTS = [
  { key: 'wentWell', label: 'What went well today?' },
  { key: 'learned', label: 'What did I learn?' },
  { key: 'improve', label: 'What could I improve?' },
  { key: 'gratefulFor', label: 'What am I grateful for?' },
  { key: 'tomorrow', label: 'What will I focus on tomorrow?' },
]

export default function JournalPage() {
  const userId = useCurrentUserId()
  const [date, setDate] = useState(todayKey())
  const [search, setSearch] = useState('')
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const pushToast = useUiStore((s) => s.pushToast)
  const requestConfirm = useUiStore((s) => s.requestConfirm)

  const entry = useLiveQuery(() => (userId ? db.journalEntries.where({ userId, date }).first() : undefined), [userId, date])
  const allEntries = useLiveQuery(() => (userId ? db.journalEntries.where('userId').equals(userId).reverse().sortBy('date') : []), [userId]) ?? []

  const [prompts, setPrompts] = useState<Record<string, string>>({})
  const [freeWriting, setFreeWriting] = useState('')

  useEffect(() => {
    setPrompts(entry?.prompts ?? {})
    setFreeWriting(entry?.freeWriting ?? '')
  }, [entry?.id, date])

  async function savePrompt(key: string, value: string) {
    if (!userId) return
    const next = { ...prompts, [key]: value }
    setPrompts(next)
    const { xpAwarded } = await upsertTodayJournalField(userId, { prompts: next }, date)
    if (xpAwarded > 0) pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
  }

  async function saveField(field: 'reflection' | 'freeWriting', value: string) {
    if (!userId) return
    await upsertTodayJournalField(userId, { [field]: value }, date)
  }

  function confirmDeleteEntry() {
    if (!entry) return
    requestConfirm({
      title: `Delete the ${format(parseISO(date), 'd MMM yyyy')} entry?`,
      description: 'This permanently deletes this journal entry, including its prompts, free writing, gratitude list and tags. This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        await deleteJournalEntry(entry.id)
        setPrompts({})
        setFreeWriting('')
        pushToast({ message: 'Journal entry deleted', variant: 'info' })
      },
    })
  }

  const filtered = search.trim()
    ? allEntries.filter((e) =>
        [e.reflection, e.freeWriting, e.oneLineMemory, ...(e.tags ?? [])].join(' ').toLowerCase().includes(search.toLowerCase()),
      )
    : allEntries

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Journal</h2>
          <Input type="date" value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} className="w-auto" />
        </div>

        <Card className="!p-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[12px] uppercase tracking-wide" style={{ color: 'var(--color-primary)' }}>{format(parseISO(date), 'EEEE, d MMMM yyyy')}</p>
            {entry && (
              <button
                type="button"
                onClick={confirmDeleteEntry}
                className="flex items-center gap-1 text-[11.5px]"
                style={{ color: 'var(--color-danger)' }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete entry
              </button>
            )}
          </div>

          {PROMPTS.map((p) => (
            <div key={p.key}>
              <Label>{p.label}</Label>
              <Textarea
                rows={2}
                defaultValue={prompts[p.key] ?? ''}
                onBlur={(e) => savePrompt(p.key, e.target.value)}
              />
            </div>
          ))}

          <div>
            <Label>Free writing</Label>
            <Textarea rows={4} value={freeWriting} onChange={(e) => setFreeWriting(e.target.value)} onBlur={(e) => saveField('freeWriting', e.target.value)} placeholder="Write whatever comes to mind..." />
          </div>

          <div>
            <Label>Three good things</Label>
            <TagListEditor values={entry?.goodThings ?? []} onChange={(next) => userId && upsertTodayJournalField(userId, { goodThings: next }, date)} max={3} placeholder="A good thing from today" />
          </div>

          <div>
            <Label>Tags</Label>
            <TagListEditor values={entry?.tags ?? []} onChange={(next) => userId && upsertTodayJournalField(userId, { tags: next }, date)} placeholder="work, family, health..." />
          </div>
        </Card>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-secondary)' }} />
          <Input className="pl-8" placeholder="Search entries..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {filtered.length === 0 ? (
          <EmptyState icon={NotebookPen} title="No entries found" />
        ) : (
          <div className="space-y-1.5 max-h-[520px] overflow-y-auto">
            {filtered.map((e) => (
              <button
                key={e.id}
                onClick={() => setDate(e.date)}
                className="w-full text-left rounded-xl border px-3 py-2.5"
                style={{ borderColor: date === e.date ? 'var(--color-primary)' : 'var(--color-border)', background: 'var(--color-card)' }}
              >
                <p className="text-[11.5px] font-medium">{format(parseISO(e.date), 'd MMM yyyy')}</p>
                <p className="text-[11px] truncate" style={{ color: 'var(--color-text-secondary)' }}>
                  {e.oneLineMemory || e.reflection || e.freeWriting || 'No reflection written'}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
