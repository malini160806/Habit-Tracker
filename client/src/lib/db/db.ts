import Dexie, { type EntityTable } from 'dexie'
import type {
  Habit,
  HabitCompletion,
  Task,
  Goal,
  JournalEntry,
  LearningTrack,
  WaterLog,
  SleepLog,
  ExerciseLog,
  WellnessLog,
  Book,
  FocusSession,
  DsaProblem,
  PlacementApplication,
  VocabWord,
  FreelanceClient,
  FreelanceProject,
  TimeEntry,
  FinanceTransaction,
  FinanceBudget,
  VisionCard,
  VisionBoard,
  Note,
  CalendarNote,
  Project,
  XpTransaction,
  Achievement,
  UserProfile,
  AppSettings,
  SyncQueueItem,
  SyncMetadataRow,
  SyncConflictRow,
  ModuleDefinition,
  ModuleRecord,
  WorkspaceSection,
} from './types'

export class LifeOsDatabase extends Dexie {
  habits!: EntityTable<Habit, 'id'>
  habitCompletions!: EntityTable<HabitCompletion, 'id'>
  tasks!: EntityTable<Task, 'id'>
  goals!: EntityTable<Goal, 'id'>
  journalEntries!: EntityTable<JournalEntry, 'id'>
  learningTracks!: EntityTable<LearningTrack, 'id'>
  waterLogs!: EntityTable<WaterLog, 'id'>
  sleepLogs!: EntityTable<SleepLog, 'id'>
  exerciseLogs!: EntityTable<ExerciseLog, 'id'>
  wellnessLogs!: EntityTable<WellnessLog, 'id'>
  books!: EntityTable<Book, 'id'>
  focusSessions!: EntityTable<FocusSession, 'id'>
  dsaProblems!: EntityTable<DsaProblem, 'id'>
  placementApplications!: EntityTable<PlacementApplication, 'id'>
  vocabWords!: EntityTable<VocabWord, 'id'>
  freelanceClients!: EntityTable<FreelanceClient, 'id'>
  freelanceProjects!: EntityTable<FreelanceProject, 'id'>
  timeEntries!: EntityTable<TimeEntry, 'id'>
  financeTransactions!: EntityTable<FinanceTransaction, 'id'>
  financeBudgets!: EntityTable<FinanceBudget, 'id'>
  visionCards!: EntityTable<VisionCard, 'id'>
  visionBoards!: EntityTable<VisionBoard, 'id'>
  notes!: EntityTable<Note, 'id'>
  calendarNotes!: EntityTable<CalendarNote, 'id'>
  projects!: EntityTable<Project, 'id'>
  xpTransactions!: EntityTable<XpTransaction, 'id'>
  achievements!: EntityTable<Achievement, 'id'>
  userProfiles!: EntityTable<UserProfile, 'id'>
  appSettings!: EntityTable<AppSettings, 'id'>
  syncQueue!: EntityTable<SyncQueueItem, 'mutationId'>
  syncMetadata!: EntityTable<SyncMetadataRow, 'userId'>
  syncConflicts!: EntityTable<SyncConflictRow, 'conflictId'>
  moduleDefinitions!: EntityTable<ModuleDefinition, 'id'>
  moduleRecords!: EntityTable<ModuleRecord, 'id'>
  workspaceSections!: EntityTable<WorkspaceSection, 'id'>

  constructor() {
    super('lifeos2027')

    this.version(1).stores({
      habits: 'id, userId, category, archived, sortOrder',
      habitCompletions: 'id, userId, habitId, date, [habitId+date]',
      tasks: 'id, userId, status, scheduledDate, dueDate, completed, sortOrder',
      goals: 'id, userId, timeframe, year, category, archived',
      journalEntries: 'id, userId, date',
      learningTracks: 'id, userId, topic',
      waterLogs: 'id, userId, date',
      sleepLogs: 'id, userId, date',
      exerciseLogs: 'id, userId, date',
      wellnessLogs: 'id, userId, date',
      books: 'id, userId, status',
      focusSessions: 'id, userId, startedAt, type',
      dsaProblems: 'id, userId, topic, difficulty, solved, nextRevisionAt',
      placementApplications: 'id, userId, stage',
      vocabWords: 'id, userId, nextReviewAt',
      freelanceClients: 'id, userId',
      freelanceProjects: 'id, userId, clientId, status',
      timeEntries: 'id, userId, projectId, date',
      financeTransactions: 'id, userId, type, category, date',
      financeBudgets: 'id, userId, category',
      visionCards: 'id, userId, boardId',
      visionBoards: 'id, userId',
      notes: 'id, userId, pinned, updatedAt',
      projects: 'id, userId, status',
      xpTransactions: 'id, userId, sourceId, createdAt',
      achievements: 'id, userId, key',
      userProfiles: 'id',
      appSettings: 'id, userId',
    })

    // v2: compound indexes for the common (userId, date) lookups used throughout
    // the app — removes "would benefit from a compound index" warnings and
    // speeds up the day-scoped queries that run on nearly every page.
    this.version(2).stores({
      habitCompletions: 'id, userId, habitId, date, [habitId+date], [userId+date]',
      waterLogs: 'id, userId, date, [userId+date]',
      sleepLogs: 'id, userId, date, [userId+date]',
      exerciseLogs: 'id, userId, date, [userId+date]',
      wellnessLogs: 'id, userId, date, [userId+date]',
      journalEntries: 'id, userId, date, [userId+date]',
    })

    // v3: Phase 8 cloud sync engine — new tables only, nothing existing is touched
    // or migrated. Guest-mode and all pre-existing data are unaffected by this bump.
    this.version(3).stores({
      syncQueue: 'mutationId, userId, [userId+status], entityType, entityId, status, nextRetryAt',
      syncMetadata: 'userId',
      syncConflicts: 'conflictId, userId, [userId+resolutionStatus], entityType, entityId',
    })

    // v4: Workspace Builder — user-defined modules/fields/sections. New tables
    // only; nothing existing is touched. Soft-delete via hiddenAt/archivedAt/
    // deletedAt (never a hard Dexie .delete() for these) so hide/archive/trash
    // all read from the same rows and restoring is just clearing a timestamp.
    this.version(4).stores({
      moduleDefinitions: 'id, userId, sectionId, order, hiddenAt, archivedAt, deletedAt',
      moduleRecords: 'id, userId, moduleId, [moduleId+deletedAt], createdAt, deletedAt',
      workspaceSections: 'id, userId, order, hiddenAt, deletedAt',
    })

    // v5: Calendar module personal notes — new table only, nothing existing is
    // touched. [userId+date] lets the Calendar page range-query just the visible
    // month instead of scanning every note the user has ever created.
    this.version(5).stores({
      calendarNotes: 'id, userId, date, [userId+date], pinned',
    })
  }
}

export const db = new LifeOsDatabase()
