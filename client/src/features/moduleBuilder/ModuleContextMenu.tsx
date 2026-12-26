import { useNavigate } from 'react-router-dom'
import { MoreHorizontal, Pencil, Pin, PinOff, EyeOff, Archive, Trash2, ExternalLink } from 'lucide-react'
import { useUiStore } from '@/lib/stores/uiStore'
import { hideModule, archiveModule, trashModule, pinModule, countModuleRecords } from '@/lib/actions/moduleActions'
import { ContextMenuTrigger, MenuItem } from './ContextMenuPortal'
import type { ModuleDefinition } from '@/lib/db/types'

export function ModuleContextMenu({ module, onEdit }: { module: ModuleDefinition; onEdit: () => void }) {
  const navigate = useNavigate()
  const requestConfirm = useUiStore((s) => s.requestConfirm)
  const pushToast = useUiStore((s) => s.pushToast)

  async function handleDelete() {
    const count = await countModuleRecords(module.id)
    requestConfirm({
      title: `Delete "${module.name}"?`,
      description: count > 0
        ? `This module has ${count} record${count === 1 ? '' : 's'}. It will move to Settings → Trash, where you can restore it or permanently delete it later. It won't appear in your sidebar until restored.`
        : `This module has no records yet. It will move to Settings → Trash, where you can restore it later.`,
      confirmLabel: 'Move to trash',
      danger: true,
      onConfirm: async () => {
        await trashModule(module.id)
        pushToast({ message: `"${module.name}" moved to trash`, variant: 'info' })
      },
    })
  }

  return (
    <ContextMenuTrigger
      label={`Options for ${module.name}`}
      icon={<MoreHorizontal className="h-3.5 w-3.5" />}
      menu={(close) => (
        <>
          <MenuItem icon={<ExternalLink className="h-3.5 w-3.5" />} label="Open" onClick={() => { close(); navigate(`/m/${module.id}`) }} />
          <MenuItem icon={<Pencil className="h-3.5 w-3.5" />} label="Edit module" onClick={() => { close(); onEdit() }} />
          <MenuItem
            icon={module.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
            label={module.pinned ? 'Unpin' : 'Pin to favorites'}
            onClick={() => { close(); pinModule(module.id, !module.pinned) }}
          />
          <MenuItem icon={<EyeOff className="h-3.5 w-3.5" />} label="Hide" onClick={() => { close(); hideModule(module.id); pushToast({ message: `"${module.name}" hidden — restore it from Settings`, variant: 'info' }) }} />
          <MenuItem icon={<Archive className="h-3.5 w-3.5" />} label="Archive" onClick={() => { close(); archiveModule(module.id); pushToast({ message: `"${module.name}" archived`, variant: 'info' }) }} />
          <MenuItem icon={<Trash2 className="h-3.5 w-3.5" />} label="Delete" danger onClick={() => { close(); handleDelete() }} />
        </>
      )}
    />
  )
}
