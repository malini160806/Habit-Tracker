import type { SyncEntityType } from '@/lib/db/types'

/** Single source of truth for entityType -> Dexie table name. Used by syncEngine.ts
 *  (applying remote changes) and syncConflicts.ts (resolving a conflict's "keep cloud"
 *  action) — keeping one map here instead of two avoids the two-places-to-update drift
 *  documented in SYNC_ARCHITECTURE.md for the server-side handler map/DTO whitelist. */
export const TABLE_FOR_ENTITY: Record<SyncEntityType, string> = {
  habit: 'habits',
  task: 'tasks',
  habitCompletion: 'habitCompletions',
  goal: 'goals',
  project: 'projects',
  journalEntry: 'journalEntries',
  note: 'notes',
  calendarNote: 'calendarNotes',
  book: 'books',
  vocabWord: 'vocabWords',
  waterLog: 'waterLogs',
  sleepLog: 'sleepLogs',
  exerciseLog: 'exerciseLogs',
  wellnessLog: 'wellnessLogs',
  focusSession: 'focusSessions',
  dsaProblem: 'dsaProblems',
  placementApplication: 'placementApplications',
  freelanceClient: 'freelanceClients',
  freelanceProject: 'freelanceProjects',
  financeTransaction: 'financeTransactions',
  achievement: 'achievements',
  visionBoard: 'visionBoards',
  visionCard: 'visionCards',
  learningTrack: 'learningTracks',
  moduleDefinition: 'moduleDefinitions',
  moduleRecord: 'moduleRecords',
  workspaceSection: 'workspaceSections',
}
