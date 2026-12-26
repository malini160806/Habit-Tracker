import { useState } from 'react'
import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { useUiStore } from '@/lib/stores/uiStore'
import { useWorkspace } from '@/lib/hooks/useWorkspace'
import { renameSection, deleteSectionAndUnassignModules } from '@/lib/actions/moduleActions'
import { ContextMenuTrigger, MenuItem } from './ContextMenuPortal'
import type { WorkspaceSection } from '@/lib/db/types'

export function SectionContextMenu({ section }: { section: WorkspaceSection }) {
  const [renaming, setRenaming] = useState(false)
  const [title, setTitle] = useState(section.title)
  const openCreateModule = useUiStore((s) => s.openCreateModule)
  const requestConfirm = useUiStore((s) => s.requestConfirm)
  const pushToast = useUiStore((s) => s.pushToast)
  const { modulesBySection } = useWorkspace()

  function handleDelete() {
    const contained = modulesBySection.get(section.id) ?? []
    requestConfirm({
      title: `Delete "${section.title}" section?`,
      description: contained.length > 0
        ? `${contained.length} module${contained.length === 1 ? '' : 's'} in this section will move to "My Modules" (unsectioned) rather than being deleted — you can re-sort them afterwards. The section itself can be restored from Settings → Trash.`
        : 'This section has no modules in it. It can be restored from Settings → Trash.',
      confirmLabel: 'Delete section',
      danger: true,
      onConfirm: async () => {
        await deleteSectionAndUnassignModules(section.id)
        pushToast({ message: `"${section.title}" section deleted`, variant: 'info' })
      },
    })
  }

  async function handleRenameSave() {
    if (title.trim()) await renameSection(section.id, title.trim())
    setRenaming(false)
  }

  return (
    <>
      <ContextMenuTrigger
        label={`Options for ${section.title} section`}
        icon={<MoreHorizontal className="h-3.5 w-3.5" />}
        menu={(close) => (
          <>
            <MenuItem icon={<Plus className="h-3.5 w-3.5" />} label="Add module" onClick={() => { close(); openCreateModule(section.id) }} />
            <MenuItem icon={<Pencil className="h-3.5 w-3.5" />} label="Rename section" onClick={() => { close(); setTitle(section.title); setRenaming(true) }} />
            <MenuItem icon={<Trash2 className="h-3.5 w-3.5" />} label="Delete section" danger onClick={() => { close(); handleDelete() }} />
          </>
        )}
      />

      <Modal open={renaming} onClose={() => setRenaming(false)} title="Rename section" maxWidth="360px">
        <div className="space-y-4">
          <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleRenameSave() }} />
          <div className="flex justify-end gap-2.5">
            <Button type="button" variant="ghost" onClick={() => setRenaming(false)}>Cancel</Button>
            <Button type="button" onClick={handleRenameSave}>Save</Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
