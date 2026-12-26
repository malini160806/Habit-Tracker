import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { useUiStore } from '@/lib/stores/uiStore'
import { useWorkspace } from '@/lib/hooks/useWorkspace'
import { updateModuleDefinition } from '@/lib/actions/moduleActions'
import { moduleDefinitionDraftSchema, type ModuleDefinitionDraft } from '@/lib/moduleEngine/schema'
import { ModuleConfigEditor } from './ModuleConfigEditor'
import type { ModuleDefinition } from '@/lib/db/types'

function toDraft(m: ModuleDefinition): ModuleDefinitionDraft {
  return {
    name: m.name, description: m.description, icon: m.icon, color: m.color,
    fields: m.fields, views: m.views, defaultViewId: m.defaultViewId,
    dashboardWidgets: m.dashboardWidgets, showOnDashboard: m.showOnDashboard,
  }
}

/** Renaming or re-typing an existing field is safe for existing record values
 *  because the field `id` (the storage key) never changes here — only label/
 *  type/options do. Deleting a field, though, orphans that key's values in
 *  every existing record (they stay in Dexie, just unreachable from the UI),
 *  so warn once before saving if any field present at open-time is now gone. */
export function EditModuleModal({ module, onClose }: { module: ModuleDefinition | null; onClose: () => void }) {
  const pushToast = useUiStore((s) => s.pushToast)
  const requestConfirm = useUiStore((s) => s.requestConfirm)
  const { sections } = useWorkspace()
  const [draft, setDraft] = useState<ModuleDefinitionDraft | null>(null)
  const [sectionId, setSectionId] = useState<string | null>(null)
  const [originalFieldIds, setOriginalFieldIds] = useState<Set<string>>(new Set())
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (module) {
      setDraft(toDraft(module))
      setSectionId(module.sectionId)
      setOriginalFieldIds(new Set(module.fields.map((f) => f.id)))
    }
  }, [module])

  if (!module || !draft) return null

  async function save() {
    if (!module) return
    const parsed = moduleDefinitionDraftSchema.safeParse(draft)
    if (!parsed.success) {
      pushToast({ message: parsed.error.issues[0]?.message ?? 'Please fix the configuration', variant: 'error' })
      return
    }

    const removedFields = [...originalFieldIds].filter((id) => !parsed.data.fields.some((f) => f.id === id))
    const commit = async () => {
      setSubmitting(true)
      try {
        await updateModuleDefinition(module.id, { ...parsed.data, sectionId })
        pushToast({ message: 'Module updated', variant: 'success' })
        onClose()
      } finally {
        setSubmitting(false)
      }
    }

    if (removedFields.length > 0) {
      requestConfirm({
        title: 'Remove fields?',
        description: `${removedFields.length} field${removedFields.length > 1 ? 's' : ''} removed here will no longer show their saved values on existing records. The data stays in your records but won't be visible unless you add the field back.`,
        confirmLabel: 'Remove and save',
        danger: true,
        onConfirm: commit,
      })
    } else {
      await commit()
    }
  }

  return (
    <Modal open={!!module} onClose={onClose} title={`Edit ${module.name}`} maxWidth="640px">
      <div className="space-y-4">
        <ModuleConfigEditor draft={draft} onChange={setDraft} sectionId={sectionId} onSectionChange={setSectionId} sections={sections} />
        <div className="flex justify-end gap-2.5 pt-1 border-t" style={{ borderColor: 'var(--color-border)' }}>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="button" disabled={submitting} onClick={save}>{submitting ? 'Saving…' : 'Save changes'}</Button>
        </div>
      </div>
    </Modal>
  )
}
