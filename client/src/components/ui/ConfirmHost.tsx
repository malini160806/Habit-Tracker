import { useState } from 'react'
import { Modal } from './Modal'
import { Button } from './Button'
import { useUiStore } from '@/lib/stores/uiStore'

export function ConfirmHost() {
  const confirm = useUiStore((s) => s.confirm)
  const closeConfirm = useUiStore((s) => s.closeConfirm)
  const [busy, setBusy] = useState(false)

  if (!confirm) return null

  const handleConfirm = async () => {
    setBusy(true)
    try {
      await confirm.onConfirm()
    } finally {
      setBusy(false)
      closeConfirm()
    }
  }

  return (
    <Modal open={!!confirm} onClose={closeConfirm} title={confirm.title} maxWidth="420px">
      {confirm.description && (
        <p className="text-[13.5px] mb-5" style={{ color: 'var(--color-text-secondary)' }}>
          {confirm.description}
        </p>
      )}
      <div className="flex justify-end gap-2.5">
        <Button variant="ghost" onClick={closeConfirm} disabled={busy}>
          {confirm.cancelLabel ?? 'Cancel'}
        </Button>
        <Button variant={confirm.danger ? 'danger' : 'primary'} onClick={handleConfirm} disabled={busy}>
          {confirm.confirmLabel ?? 'Confirm'}
        </Button>
      </div>
    </Modal>
  )
}
