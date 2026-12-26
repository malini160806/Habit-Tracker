import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Check, X, Trash2, Languages } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input, Label, Textarea } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { addVocabWord, reviewVocabWord, deleteVocabWord } from '@/lib/actions/vocabActions'
import { todayKey } from '@/lib/utils/dates'
import type { VocabWord } from '@/lib/db/types'

export function VocabularySection() {
  const userId = useCurrentUserId()
  const [formOpen, setFormOpen] = useState(false)
  const [quizMode, setQuizMode] = useState(false)
  // A frozen snapshot of the due list, taken once when the quiz starts. Reviewing a
  // word changes its `nextReviewAt`, which — via the live query below — shrinks
  // `dueToday` mid-session; indexing into that ever-changing array by a running
  // counter silently skipped whichever word slid into the just-reviewed word's old
  // slot. Indexing into this stable snapshot instead means every word that was due
  // when the session started gets shown exactly once, however the live list changes
  // underneath it.
  const [quizQueue, setQuizQueue] = useState<VocabWord[]>([])
  const [quizIndex, setQuizIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [form, setForm] = useState({ word: '', meaning: '', synonyms: '', antonyms: '', example: '' })

  const words = useLiveQuery(() => (userId ? db.vocabWords.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const dueToday = words.filter((w) => !w.nextReviewAt || w.nextReviewAt <= todayKey())

  async function save() {
    if (!userId || !form.word.trim()) return
    await addVocabWord({
      userId, word: form.word.trim(), meaning: form.meaning, example: form.example,
      synonyms: form.synonyms.split(',').map((s) => s.trim()).filter(Boolean),
      antonyms: form.antonyms.split(',').map((s) => s.trim()).filter(Boolean),
    })
    setForm({ word: '', meaning: '', synonyms: '', antonyms: '', example: '' })
    setFormOpen(false)
  }

  const quizWord = quizQueue[quizIndex]

  function startQuiz() {
    setQuizQueue(dueToday)
    setQuizMode(true)
    setQuizIndex(0)
    setRevealed(false)
  }

  async function answer(remembered: boolean) {
    if (!quizWord) return
    await reviewVocabWord(quizWord, remembered)
    setRevealed(false)
    if (quizIndex + 1 >= quizQueue.length) {
      setQuizMode(false)
      setQuizIndex(0)
      setQuizQueue([])
    } else {
      setQuizIndex((i) => i + 1)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[14px]" style={{ fontFamily: 'var(--font-display)' }}>English vocabulary</p>
        <div className="flex gap-2">
          {dueToday.length > 0 && <Button size="sm" variant="secondary" onClick={startQuiz}>Review ({dueToday.length})</Button>}
          <Button size="sm" onClick={() => setFormOpen(true)}><Plus className="h-3.5 w-3.5" /> Add word</Button>
        </div>
      </div>

      {words.length === 0 ? (
        <Card><EmptyState icon={Languages} title="No words yet" description="Add 5 words a day to build your vocabulary streak." /></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {words.map((w) => (
            <Card key={w.id} className="!p-3">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium">{w.word}</p>
                  <p className="text-[11.5px]" style={{ color: 'var(--color-text-secondary)' }}>{w.meaning}</p>
                </div>
                <button onClick={() => deleteVocabWord(w.id)}><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-danger)' }} /></button>
              </div>
              <div className="flex gap-1 mt-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className="h-1 flex-1 rounded-full" style={{ background: i < w.masteryLevel ? 'var(--color-success)' : 'var(--color-border)' }} />
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Add a word">
        <div className="space-y-3">
          <div><Label>Word</Label><Input autoFocus value={form.word} onChange={(e) => setForm({ ...form, word: e.target.value })} /></div>
          <div><Label>Meaning</Label><Textarea rows={2} value={form.meaning} onChange={(e) => setForm({ ...form, meaning: e.target.value })} /></div>
          <div><Label>Example sentence</Label><Input value={form.example} onChange={(e) => setForm({ ...form, example: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Synonyms (comma-separated)</Label><Input value={form.synonyms} onChange={(e) => setForm({ ...form, synonyms: e.target.value })} /></div>
            <div><Label>Antonyms (comma-separated)</Label><Input value={form.antonyms} onChange={(e) => setForm({ ...form, antonyms: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2.5"><Button variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button><Button onClick={save} disabled={!form.word.trim()}>Add</Button></div>
        </div>
      </Modal>

      <Modal open={quizMode} onClose={() => { setQuizMode(false); setQuizQueue([]) }} title="Flashcard review" maxWidth="420px">
        {quizWord ? (
          <div className="text-center py-4">
            <p className="text-[22px] mb-4" style={{ fontFamily: 'var(--font-display)' }}>{quizWord.word}</p>
            {revealed ? (
              <div className="mb-5">
                <p className="text-[13px] mb-2">{quizWord.meaning}</p>
                {quizWord.example && <p className="text-[12px] italic" style={{ color: 'var(--color-text-secondary)' }}>"{quizWord.example}"</p>}
              </div>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => setRevealed(true)} className="mb-5">Reveal meaning</Button>
            )}
            {revealed && (
              <div className="flex justify-center gap-3">
                <Button variant="danger" size="sm" onClick={() => answer(false)}><X className="h-3.5 w-3.5" /> Forgot</Button>
                <Button size="sm" onClick={() => answer(true)}><Check className="h-3.5 w-3.5" /> Remembered</Button>
              </div>
            )}
            <p className="text-[11px] mt-4" style={{ color: 'var(--color-text-secondary)' }}>{quizIndex + 1} / {quizQueue.length}</p>
          </div>
        ) : (
          <p className="text-center py-6 text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>All reviewed for today!</p>
        )}
      </Modal>
    </div>
  )
}
