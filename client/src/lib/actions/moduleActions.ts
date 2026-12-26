import { db } from '../db/db'
import { createId } from '../utils/id'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { ModuleDefinition, ModuleField, ModuleRecord, WorkspaceSection } from '../db/types'
import type { ModuleDefinitionDraft } from '../moduleEngine/schema'
import { validateRecordData } from '../moduleEngine/schema'

/** Mirrors every other action file's guest/synced split (see projectActions.ts)
 *  — guest-mode data never leaves the device, so it's written straight to
 *  Dexie with no sync-queue entry. */
function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

// ---------------------------------------------------------------------------
// ModuleDefinition
// ---------------------------------------------------------------------------

export async function createModuleDefinition(
  userId: string,
  draft: ModuleDefinitionDraft,
  sectionId: string | null,
): Promise<ModuleDefinition> {
  const existing = await db.moduleDefinitions.where('userId').equals(userId).toArray()
  const maxOrder = existing.reduce((m, d) => Math.max(m, d.order), -1)

  const def: ModuleDefinition = {
    id: createId(),
    userId,
    sectionId,
    name: draft.name,
    description: draft.description,
    icon: draft.icon,
    color: draft.color,
    fields: draft.fields,
    views: draft.views,
    defaultViewId: draft.defaultViewId,
    dashboardWidgets: draft.dashboardWidgets,
    showOnDashboard: draft.showOnDashboard,
    source: 'template',
    pinned: false,
    order: maxOrder + 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    version: 1,
  }

  if (isSyncable(userId)) {
    await db.transaction('rw', [db.moduleDefinitions, db.syncQueue], async () => {
      await db.moduleDefinitions.add(def)
      await enqueueMutation({
        userId, deviceId: getDeviceId(), entityType: 'moduleDefinition', entityId: def.id,
        operation: 'CREATE', payload: def as unknown as Record<string, unknown>,
      })
    })
    requestSync('module-create')
  } else {
    await db.moduleDefinitions.add(def)
  }
  return def
}

export async function updateModuleDefinition(id: string, patch: Partial<ModuleDefinition>): Promise<void> {
  const existing = await db.moduleDefinitions.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1
  const next = { ...patch, updatedAt: new Date().toISOString() }

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.moduleDefinitions, db.syncQueue], async () => {
      await db.moduleDefinitions.update(id, { ...next, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId, deviceId: getDeviceId(), entityType: 'moduleDefinition', entityId: id,
        operation: 'UPDATE', payload: next, baseVersion,
      })
    })
    requestSync('module-update')
  } else {
    await db.moduleDefinitions.update(id, next)
  }
}

export const renameModule = (id: string, name: string) => updateModuleDefinition(id, { name })
export const recolorModule = (id: string, color: string) => updateModuleDefinition(id, { color })
export const reiconModule = (id: string, icon: string) => updateModuleDefinition(id, { icon })
export const pinModule = (id: string, pinned: boolean) => updateModuleDefinition(id, { pinned })
export const moveModuleToSection = (id: string, sectionId: string | null) => updateModuleDefinition(id, { sectionId })

/** Hide / Archive / Delete are three distinct, non-destructive-by-default
 *  actions per spec §12 — all are soft markers on the same row so restoring is
 *  just clearing the timestamp, never a resurrection from a separate table. */
export const hideModule = (id: string) => updateModuleDefinition(id, { hiddenAt: new Date().toISOString() })
export const unhideModule = (id: string) => updateModuleDefinition(id, { hiddenAt: null })
export const archiveModule = (id: string) => updateModuleDefinition(id, { archivedAt: new Date().toISOString() })
export const unarchiveModule = (id: string) => updateModuleDefinition(id, { archivedAt: null })
export const trashModule = (id: string) => updateModuleDefinition(id, { deletedAt: new Date().toISOString() })
export const restoreModuleFromTrash = (id: string) => updateModuleDefinition(id, { deletedAt: null })

/** Permanent delete — removes the definition AND every one of its records.
 *  Only reachable from the Trash UI after the user has already soft-deleted
 *  the module and explicitly confirmed, per spec §12. */
export async function permanentlyDeleteModule(id: string): Promise<void> {
  const existing = await db.moduleDefinitions.get(id)
  if (!existing) return
  const records = await db.moduleRecords.where('moduleId').equals(id).toArray()

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.moduleDefinitions, db.moduleRecords, db.syncQueue], async () => {
      for (const r of records) {
        await db.moduleRecords.delete(r.id)
        await enqueueMutation({
          userId: existing.userId, deviceId: getDeviceId(), entityType: 'moduleRecord', entityId: r.id,
          operation: 'DELETE', payload: {}, baseVersion: r.version ?? 1,
        })
      }
      await db.moduleDefinitions.delete(id)
      await enqueueMutation({
        userId: existing.userId, deviceId: getDeviceId(), entityType: 'moduleDefinition', entityId: id,
        operation: 'DELETE', payload: {}, baseVersion: existing.version ?? 1,
      })
    })
    requestSync('module-permanent-delete')
  } else {
    await db.moduleRecords.where('moduleId').equals(id).delete()
    await db.moduleDefinitions.delete(id)
  }
}

export function countModuleRecords(moduleId: string): Promise<number> {
  return db.moduleRecords.where('moduleId').equals(moduleId).and((r) => !r.deletedAt).count()
}

// ---------------------------------------------------------------------------
// ModuleRecord
// ---------------------------------------------------------------------------

export async function createModuleRecord(
  userId: string,
  moduleId: string,
  fields: ModuleField[],
  rawData: Record<string, unknown>,
): Promise<{ record?: ModuleRecord; errors: Record<string, string> }> {
  const { data, errors } = validateRecordData(fields, rawData)
  if (Object.keys(errors).length > 0) return { errors }

  const record: ModuleRecord = {
    id: createId(), userId, moduleId, data,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), version: 1,
  }

  if (isSyncable(userId)) {
    await db.transaction('rw', [db.moduleRecords, db.syncQueue], async () => {
      await db.moduleRecords.add(record)
      await enqueueMutation({
        userId, deviceId: getDeviceId(), entityType: 'moduleRecord', entityId: record.id,
        operation: 'CREATE', payload: record as unknown as Record<string, unknown>,
      })
    })
    requestSync('module-record-create')
  } else {
    await db.moduleRecords.add(record)
  }
  return { record, errors: {} }
}

export async function updateModuleRecord(
  id: string,
  fields: ModuleField[],
  rawData: Record<string, unknown>,
): Promise<{ errors: Record<string, string> }> {
  const existing = await db.moduleRecords.get(id)
  if (!existing) return { errors: {} }
  const { data, errors } = validateRecordData(fields, rawData)
  if (Object.keys(errors).length > 0) return { errors }

  const baseVersion = existing.version ?? 1
  const patch = { data, updatedAt: new Date().toISOString() }

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.moduleRecords, db.syncQueue], async () => {
      await db.moduleRecords.update(id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId, deviceId: getDeviceId(), entityType: 'moduleRecord', entityId: id,
        operation: 'UPDATE', payload: patch, baseVersion,
      })
    })
    requestSync('module-record-update')
  } else {
    await db.moduleRecords.update(id, patch)
  }
  return { errors: {} }
}

export async function deleteModuleRecord(id: string): Promise<void> {
  const existing = await db.moduleRecords.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.moduleRecords, db.syncQueue], async () => {
      await db.moduleRecords.delete(id)
      await enqueueMutation({
        userId: existing.userId, deviceId: getDeviceId(), entityType: 'moduleRecord', entityId: id,
        operation: 'DELETE', payload: {}, baseVersion,
      })
    })
    requestSync('module-record-delete')
  } else {
    await db.moduleRecords.delete(id)
  }
}

// ---------------------------------------------------------------------------
// WorkspaceSection
// ---------------------------------------------------------------------------

export async function createWorkspaceSection(userId: string, title: string, icon?: string, color?: string): Promise<WorkspaceSection> {
  const existing = await db.workspaceSections.where('userId').equals(userId).toArray()
  const maxOrder = existing.reduce((m, s) => Math.max(m, s.order), -1)
  const section: WorkspaceSection = {
    id: createId(), userId, title: title.trim().slice(0, 40), icon, color,
    order: maxOrder + 1, createdAt: new Date().toISOString(), version: 1,
  }

  if (isSyncable(userId)) {
    await db.transaction('rw', [db.workspaceSections, db.syncQueue], async () => {
      await db.workspaceSections.add(section)
      await enqueueMutation({
        userId, deviceId: getDeviceId(), entityType: 'workspaceSection', entityId: section.id,
        operation: 'CREATE', payload: section as unknown as Record<string, unknown>,
      })
    })
    requestSync('section-create')
  } else {
    await db.workspaceSections.add(section)
  }
  return section
}

export async function updateWorkspaceSection(id: string, patch: Partial<WorkspaceSection>): Promise<void> {
  const existing = await db.workspaceSections.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.workspaceSections, db.syncQueue], async () => {
      await db.workspaceSections.update(id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId, deviceId: getDeviceId(), entityType: 'workspaceSection', entityId: id,
        operation: 'UPDATE', payload: patch, baseVersion,
      })
    })
    requestSync('section-update')
  } else {
    await db.workspaceSections.update(id, patch)
  }
}

export const renameSection = (id: string, title: string) => updateWorkspaceSection(id, { title: title.trim().slice(0, 40) })
export const trashSection = (id: string) => updateWorkspaceSection(id, { deletedAt: new Date().toISOString() })
export const restoreSection = (id: string) => updateWorkspaceSection(id, { deletedAt: null })

/** Deleting a section reassigns its modules to "unsectioned" rather than
 *  cascading the delete — per spec §12, section deletion must let the user
 *  choose what happens to contained modules; the caller (CreateSectionModal /
 *  context menu) moves modules to another section or trashes them explicitly
 *  *before* calling this, so this never silently orphans data it didn't ask
 *  about. */
export async function deleteSectionAndUnassignModules(id: string): Promise<void> {
  const modules = await db.moduleDefinitions.where('sectionId').equals(id).toArray()
  for (const m of modules) await moveModuleToSection(m.id, null)
  await trashSection(id)
}
