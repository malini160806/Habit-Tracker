// Mirrors client/src/lib/achievements.ts's ACHIEVEMENTS list exactly — kept as a
// server-side source of truth once this module unlocks them, per the "server-
// authoritative, pull-only" requirement (see SYNC_COVERAGE.md). If the catalog ever
// needs to change, update both copies together.
export interface UserStats {
  totalXp: number;
  level: number;
  totalHabitCompletions: number;
  longestStreak: number;
  tasksCompleted: number;
  booksCompleted: number;
  focusSessionsCompleted: number;
  journalEntries: number;
  goalsCompleted: number;
  habitsCreated: number;
}

export interface AchievementDef {
  key: string;
  title: string;
  description: string;
  icon: string;
  check: (stats: UserStats) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { key: 'first-seed', title: 'First Seed', description: 'Complete your very first habit.', icon: 'sprout', check: (s) => s.totalHabitCompletions >= 1 },
  { key: 'week-warrior', title: 'Week Warrior', description: 'Reach a 7-day streak on any habit.', icon: 'flame', check: (s) => s.longestStreak >= 7 },
  { key: 'month-master', title: 'Month Master', description: 'Reach a 30-day streak on any habit.', icon: 'flame', check: (s) => s.longestStreak >= 30 },
  { key: 'task-tamer', title: 'Task Tamer', description: 'Complete 25 tasks.', icon: 'list-checks', check: (s) => s.tasksCompleted >= 25 },
  { key: 'task-titan', title: 'Task Titan', description: 'Complete 100 tasks.', icon: 'list-checks', check: (s) => s.tasksCompleted >= 100 },
  { key: 'bookworm', title: 'Bookworm', description: 'Finish your first book.', icon: 'book-open', check: (s) => s.booksCompleted >= 1 },
  { key: 'librarian', title: 'Librarian', description: 'Finish 10 books.', icon: 'book-open', check: (s) => s.booksCompleted >= 10 },
  { key: 'focused-mind', title: 'Focused Mind', description: 'Complete 20 focus sessions.', icon: 'timer', check: (s) => s.focusSessionsCompleted >= 20 },
  { key: 'deep-worker', title: 'Deep Worker', description: 'Complete 100 focus sessions.', icon: 'timer', check: (s) => s.focusSessionsCompleted >= 100 },
  { key: 'reflective-soul', title: 'Reflective Soul', description: 'Write 15 journal entries.', icon: 'notebook-pen', check: (s) => s.journalEntries >= 15 },
  { key: 'goal-getter', title: 'Goal Getter', description: 'Complete your first goal.', icon: 'target', check: (s) => s.goalsCompleted >= 1 },
  { key: 'gardener', title: 'Gardener', description: 'Plant 5 habits in your garden.', icon: 'flower-2', check: (s) => s.habitsCreated >= 5 },
  { key: 'sapling', title: 'Sapling', description: 'Reach tree level 3.', icon: 'trees', check: (s) => s.level >= 3 },
  { key: 'blossom-tree', title: 'Blossom Tree', description: 'Reach tree level 6.', icon: 'trees', check: (s) => s.level >= 6 },
  { key: 'golden-tree', title: 'Golden Tree', description: 'Reach tree level 8.', icon: 'trees', check: (s) => s.level >= 8 },
  { key: 'magical-forest', title: 'Magical Forest', description: 'Reach the maximum tree level.', icon: 'trees', check: (s) => s.level >= 10 },
  { key: 'xp-collector', title: 'XP Collector', description: 'Earn 1,000 total XP.', icon: 'sparkles', check: (s) => s.totalXp >= 1000 },
  { key: 'xp-legend', title: 'XP Legend', description: 'Earn 5,000 total XP.', icon: 'sparkles', check: (s) => s.totalXp >= 5000 },
];
