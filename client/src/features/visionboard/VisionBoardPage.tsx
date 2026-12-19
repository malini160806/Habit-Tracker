import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { motion } from 'framer-motion'
import { Plus, Image as ImageIcon, Quote, Type, Trash2, Maximize2, Minimize2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Textarea, Select } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { createId } from '@/lib/utils/id'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import type { VisionCard } from '@/lib/db/types'

export default function VisionBoardPage() {
  const userId = useCurrentUserId()
  const [fullscreen, setFullscreen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [addType, setAddType] = useState<'image' | 'quote' | 'text'>('quote')
  const [textValue, setTextValue] = useState('')
  const [linkedGoalId, setLinkedGoalId] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const boards = useLiveQuery(() => (userId ? db.visionBoards.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const boardId = boards[0]?.id

  const goals = useLiveQuery(() => (userId ? db.goals.where('userId').equals(userId).toArray() : []), [userId]) ?? []
  const cards = useLiveQuery(() => (boardId ? db.visionCards.where('boardId').equals(boardId).toArray() : []), [boardId]) ?? []

  async function ensureBoard(): Promise<string> {
    if (boardId) return boardId
    const id = createId()
    await db.visionBoards.add({ id, userId: userId!, name: 'My Vision Board', background: 'var(--color-bg-secondary)', createdAt: new Date().toISOString() })
    return id
  }

  async function addCard(content: string) {
    if (!userId) return
    const bId = await ensureBoard()
    await db.visionCards.add({
      id: createId(), userId, boardId: bId, type: addType, content,
      x: 40 + Math.random() * 200, y: 40 + Math.random() * 150, width: addType === 'image' ? 180 : 220, height: addType === 'image' ? 180 : 120,
      rotation: Math.round(Math.random() * 6 - 3), linkedGoalId: linkedGoalId || undefined,
    })
    setTextValue(''); setLinkedGoalId(''); setAddOpen(false)
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => addCard(reader.result as string)
    reader.readAsDataURL(file)
  }

  async function updatePosition(card: VisionCard, x: number, y: number) {
    await db.visionCards.update(card.id, { x, y })
  }

  async function resize(card: VisionCard, dw: number, dh: number) {
    await db.visionCards.update(card.id, { width: Math.max(100, card.width + dw), height: Math.max(80, card.height + dh) })
  }

  const board = (
    <div
      className="relative w-full rounded-2xl border overflow-hidden"
      style={{ height: fullscreen ? '100%' : 560, borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}
    >
      {cards.map((c) => (
        <motion.div
          key={c.id}
          drag
          dragMomentum={false}
          initial={false}
          style={{ position: 'absolute', left: c.x, top: c.y, width: c.width, height: c.height, rotate: c.rotation }}
          onDragEnd={(_, info) => updatePosition(c, c.x + info.offset.x, c.y + info.offset.y)}
          className="rounded-xl shadow-lg cursor-grab active:cursor-grabbing group"
        >
          <div
            className="relative h-full w-full rounded-xl border p-3 overflow-hidden flex flex-col"
            style={{ background: c.type === 'image' ? 'transparent' : 'var(--color-card)', borderColor: 'var(--color-border)' }}
          >
            {c.type === 'image' && <img src={c.content} alt="" className="h-full w-full object-cover rounded-xl" draggable={false} />}
            {c.type === 'quote' && <p className="text-[13px] italic flex-1 flex items-center" style={{ fontFamily: 'var(--font-display)' }}>"{c.content}"</p>}
            {c.type === 'text' && <p className="text-[12.5px] flex-1">{c.content}</p>}
            <button
              onClick={() => db.visionCards.delete(c.id)}
              className="absolute top-1.5 right-1.5 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ background: 'rgba(0,0,0,0.5)' }}
            >
              <Trash2 className="h-3 w-3 text-white" />
            </button>
            <div
              onPointerDown={(e) => {
                e.stopPropagation()
                const startX = e.clientX, startY = e.clientY
                const onMove = (ev: PointerEvent) => resize(c, ev.clientX - startX, ev.clientY - startY)
                const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp) }
                window.addEventListener('pointermove', onMove)
                window.addEventListener('pointerup', onUp)
              }}
              className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 cursor-se-resize opacity-0 group-hover:opacity-100"
              style={{ borderRight: '2px solid var(--color-primary)', borderBottom: '2px solid var(--color-primary)' }}
            />
          </div>
        </motion.div>
      ))}
      {cards.length === 0 && (
        <div className="absolute inset-0 grid place-items-center">
          <EmptyState icon={ImageIcon} title="Your vision board is empty" description="Add images and quotes that represent where you're headed." />
        </div>
      )}
    </div>
  )

  return (
    <div className={fullscreen ? 'fixed inset-0 z-50 p-5' : 'space-y-5'} style={fullscreen ? { background: 'var(--color-bg)' } : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Vision Board</h2>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setFullscreen((f) => !f)}>
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />} {fullscreen ? 'Exit' : 'Fullscreen'}
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add card</Button>
        </div>
      </div>

      {fullscreen ? <div className="h-[calc(100%-50px)]">{board}</div> : board}

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add to vision board">
        <div className="space-y-3">
          <div className="flex gap-1.5">
            {[{ v: 'quote', l: 'Quote', icon: Quote }, { v: 'text', l: 'Text', icon: Type }, { v: 'image', l: 'Image', icon: ImageIcon }].map((o) => (
              <button
                key={o.v}
                onClick={() => setAddType(o.v as typeof addType)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px]"
                style={{ background: addType === o.v ? 'var(--color-primary)' : 'var(--color-hover)', color: addType === o.v ? 'var(--color-bg)' : 'var(--color-text)' }}
              >
                <o.icon className="h-3.5 w-3.5" /> {o.l}
              </button>
            ))}
          </div>

          {addType === 'image' ? (
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>Choose an image file</Button>
          ) : (
            <Textarea rows={3} value={textValue} onChange={(e) => setTextValue(e.target.value)} placeholder={addType === 'quote' ? 'A quote that inspires you...' : 'Write something...'} />
          )}

          {goals.length > 0 && (
            <Select value={linkedGoalId} onChange={(e) => setLinkedGoalId(e.target.value)}>
              <option value="">Link to a goal (optional)</option>
              {goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </Select>
          )}

          {addType !== 'image' && (
            <div className="flex justify-end gap-2.5"><Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button><Button onClick={() => addCard(textValue)} disabled={!textValue.trim()}>Add</Button></div>
          )}
        </div>
      </Modal>
    </div>
  )
}
