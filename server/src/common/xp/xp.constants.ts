export interface TreeLevelInfo {
  level: number;
  name: string;
  xpRequired: number;
}

// Mirrors client/src/lib/xp.ts so level-up behavior matches between
// offline (Dexie) and synced (Postgres) modes.
export const TREE_LEVELS: TreeLevelInfo[] = [
  { level: 1, name: 'Seed', xpRequired: 0 },
  { level: 2, name: 'Sprout', xpRequired: 150 },
  { level: 3, name: 'Sapling', xpRequired: 400 },
  { level: 4, name: 'Young Tree', xpRequired: 800 },
  { level: 5, name: 'Growing Tree', xpRequired: 1400 },
  { level: 6, name: 'Blossom Tree', xpRequired: 2200 },
  { level: 7, name: 'Mature Tree', xpRequired: 3200 },
  { level: 8, name: 'Golden Tree', xpRequired: 4500 },
  { level: 9, name: 'Ancient Tree', xpRequired: 6200 },
  { level: 10, name: 'Magical Forest', xpRequired: 8500 },
];

export const XP_REWARDS = {
  habit: 10,
  task: 15,
  focusSession: 25,
  allDailyPriorities: 30,
  waterTarget: 20,
  exerciseTarget: 25,
  dailyJournal: 15,
  readingTarget: 20,
  allDailyHabits: 50,
  streak7: 100,
  streak30: 500,
  majorGoal: 500,
} as const;

export function levelForXp(xp: number): TreeLevelInfo {
  let current = TREE_LEVELS[0];
  for (const l of TREE_LEVELS) {
    if (xp >= l.xpRequired) current = l;
  }
  return current;
}
