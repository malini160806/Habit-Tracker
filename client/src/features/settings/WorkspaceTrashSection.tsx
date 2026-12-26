import { Archive, EyeOff, Trash2, RotateCcw } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useUiStore } from '@/lib/stores/uiStore'
import { useWorkspaceTrash } from '@/lib/hooks/useWorkspace'
import { resolveModuleIcon } from '@/lib/moduleEngine/icons'
import {
  unhideModule, unarchiveModule, restoreModuleFromTrash, permanentlyDeleteModule, restoreSection,
} from '@/lib/actions/moduleActions'
import type { ModuleDefinition } from '@/lib/db/types'

function Row({ module, onRestore, restoreLabel }: { module: ModuleDefinition; onRestore: () => void; restoreLabel: string }) {
  const Icon = resolveModuleIcon(module.icon)
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2" style={{ background: 'var(--color-hover)' }}>
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="h-7 w-7 rounded-lg grid place-items-center shrink-0" style={{ background: module.color + '33', color: module.color }}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <span className="text-[13px] truncate">{module.name}</span>
      </div>
      <Button size="sm" variant="secondary" onClick={onRestore}><RotateCcw className="h-3.5 w-3.5" /> {restoreLabel}</Button>
    </div>
  )
}

/** Spec §12's required "Trash and Restore section in Settings" — surfaces
 *  every hidden, archived, and trashed module/section so nothing a user
 *  removed from their workspace can be lost without a deliberate, explicit
 *  permanent-delete action. */
export function WorkspaceTrashSection() {
  const { hiddenModules, archivedModules, trashedModules, trashedSections } = useWorkspaceTrash()
  const requestConfirm = useUiStore((s) => s.requestConfirm)
  const pushToast = useUiStore((s) => s.pushToast)

  const nothingToShow = hiddenModules.length === 0 && archivedModules.length === 0 && trashedModules.length === 0 && trashedSections.length === 0

  function handlePermanentDelete(module: ModuleDefinition) {
    requestConfirm({
      title: `Permanently delete "${module.name}"?`,
      description: 'This removes the module and all of its records for good. This cannot be undone.',
      confirmLabel: 'Delete permanently',
      danger: true,
      onConfirm: async () => {
        await permanentlyDeleteModule(module.id)
        pushToast({ message: `"${module.name}" permanently deleted`, variant: 'info' })
      },
    })
  }

  return (
    <Card className="!p-5">
      <p className="text-[14px] mb-1" style={{ fontFamily: 'var(--font-display)' }}>Trash & Restore</p>
      <p className="text-[12px] mb-3" style={{ color: 'var(--color-text-secondary)' }}>
        Modules and sections you've hidden, archived, or deleted from your workspace. Nothing here is lost until you permanently delete it.
      </p>

      {nothingToShow ? (
        <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>Nothing in your trash.</p>
      ) : (
        <div className="space-y-4">
          {hiddenModules.length > 0 && (
            <div>
              <p className="flex items-center gap-1.5 text-[11.5px] font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}><EyeOff className="h-3.5 w-3.5" /> Hidden</p>
              <div className="space-y-1.5">
                {hiddenModules.map((m) => <Row key={m.id} module={m} restoreLabel="Unhide" onRestore={() => unhideModule(m.id)} />)}
              </div>
            </div>
          )}
          {archivedModules.length > 0 && (
            <div>
              <p className="flex items-center gap-1.5 text-[11.5px] font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}><Archive className="h-3.5 w-3.5" /> Archived</p>
              <div className="space-y-1.5">
                {archivedModules.map((m) => <Row key={m.id} module={m} restoreLabel="Unarchive" onRestore={() => unarchiveModule(m.id)} />)}
              </div>
            </div>
          )}
          {(trashedModules.length > 0 || trashedSections.length > 0) && (
            <div>
              <p className="flex items-center gap-1.5 text-[11.5px] font-medium mb-1.5" style={{ color: 'var(--color-danger)' }}><Trash2 className="h-3.5 w-3.5" /> Deleted</p>
              <div className="space-y-1.5">
                {trashedSections.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2" style={{ background: 'var(--color-hover)' }}>
                    <span className="text-[13px] truncate">{s.title} (section)</span>
                    <Button size="sm" variant="secondary" onClick={() => restoreSection(s.id)}><RotateCcw className="h-3.5 w-3.5" /> Restore</Button>
                  </div>
                ))}
                {trashedModules.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2" style={{ background: 'var(--color-hover)' }}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[13px] truncate">{m.name}</span>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <Button size="sm" variant="secondary" onClick={() => restoreModuleFromTrash(m.id)}><RotateCcw className="h-3.5 w-3.5" /> Restore</Button>
                      <Button size="sm" variant="danger" onClick={() => handlePermanentDelete(m)}><Trash2 className="h-3.5 w-3.5" /> Delete forever</Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  )
}
