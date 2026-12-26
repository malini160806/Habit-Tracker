import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Label } from '@/components/ui/Field'
import { IconPicker, ColorPicker } from './IconColorPicker'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { createWorkspaceSection } from '@/lib/actions/moduleActions'

export function CreateSectionModal() {
  const open = useUiStore((s) => s.createSectionOpen)
  const close = useUiStore((s) => s.closeCreateSection)
  const pushToast = useUiStore((s) => s.pushToast)
  const userId = useCurrentUserId()

  const [title, setTitle] = useState('')
  const [icon, setIcon] = useState('sparkles')
  const [color, setColor] = useState('#B9A0F5')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) { setTitle(''); setIcon('sparkles'); setColor('#B9A0F5') }
  }, [open])

  async function handleCreate() {
    if (!userId || !title.trim()) return
    setSubmitting(true)
    try {
      await createWorkspaceSection(userId, title.trim(), icon, color)
      pushToast({ message: `"${title.trim()}" section created`, variant: 'success' })
      close()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal open={open} onClose={close} title="Create a sidebar section" maxWidth="440px">
      <div className="space-y-4">
        <div>
          <Label>Section name</Label>
          <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Creative Work" onKeyDown={(e) => { if (e.key === 'Enter') handleCreate() }} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <IconPicker value={icon} onChange={setIcon} />
          <ColorPicker value={color} onChange={setColor} />
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
          <Button type="button" disabled={submitting || !title.trim()} onClick={handleCreate}>{submitting ? 'Creating…' : 'Create section'}</Button>
        </div>
      </div>
    </Modal>
  )
}
