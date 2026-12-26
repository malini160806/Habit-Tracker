import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { useCurrentUserId } from './useCurrentUser'
import type { ModuleDefinition, WorkspaceSection } from '../db/types'

export interface WorkspaceExtras {
  sections: WorkspaceSection[]
  /** Visible (not hidden/archived/deleted) custom modules, grouped by their
   *  `sectionId` — `null` key holds modules not assigned to any custom
   *  section, rendered under a fallback "My Modules" group. */
  modulesBySection: Map<string | null, ModuleDefinition[]>
  allModules: ModuleDefinition[]
}

const EMPTY: WorkspaceExtras = { sections: [], modulesBySection: new Map(), allModules: [] }

/** Live view of the user's custom workspace (modules + sections) for the
 *  sidebar/mobile-nav to merge alongside the fixed built-in `NAV_GROUPS`. Only
 *  returns items a user would actually see in navigation — hidden, archived
 *  and trashed modules/sections are filtered out here; Settings → Trash reads
 *  the unfiltered tables directly. */
export function useWorkspace(): WorkspaceExtras {
  const userId = useCurrentUserId()

  const sections = useLiveQuery(async () => {
    if (!userId) return []
    const rows = await db.workspaceSections.where('userId').equals(userId).toArray()
    return rows.filter((s) => !s.hiddenAt && !s.deletedAt).sort((a, b) => a.order - b.order)
  }, [userId]) ?? []

  const modules = useLiveQuery(async () => {
    if (!userId) return []
    const rows = await db.moduleDefinitions.where('userId').equals(userId).toArray()
    return rows.filter((m) => !m.hiddenAt && !m.archivedAt && !m.deletedAt).sort((a, b) => a.order - b.order)
  }, [userId]) ?? []

  if (!userId) return EMPTY

  const modulesBySection = new Map<string | null, ModuleDefinition[]>()
  for (const m of modules) {
    const key = m.sectionId
    if (!modulesBySection.has(key)) modulesBySection.set(key, [])
    modulesBySection.get(key)!.push(m)
  }

  return { sections, modulesBySection, allModules: modules }
}

/** Everything (including hidden/archived/trashed) for Settings → Trash & Restore. */
export function useWorkspaceTrash() {
  const userId = useCurrentUserId()
  const modules = useLiveQuery(async () => {
    if (!userId) return []
    return db.moduleDefinitions.where('userId').equals(userId).toArray()
  }, [userId]) ?? []
  const sections = useLiveQuery(async () => {
    if (!userId) return []
    return db.workspaceSections.where('userId').equals(userId).toArray()
  }, [userId]) ?? []

  return {
    hiddenModules: modules.filter((m) => m.hiddenAt && !m.archivedAt && !m.deletedAt),
    archivedModules: modules.filter((m) => m.archivedAt && !m.deletedAt),
    trashedModules: modules.filter((m) => m.deletedAt),
    trashedSections: sections.filter((s) => s.deletedAt),
  }
}
