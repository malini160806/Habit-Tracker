import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import { levelForXp } from '../common/xp/xp.constants.js';
import { ACHIEVEMENTS } from './achievements.constants.js';
import type { SyncTx } from '../sync/interfaces/sync.interfaces.js';
import type { UserStats } from './achievements.constants.js';

@Injectable()
export class AchievementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.achievement.findMany({ where: { userId }, orderBy: { unlockedAt: 'asc' } });
  }

  private async computeUserStats(tx: SyncTx, userId: string): Promise<UserStats> {
    const [user, completions, tasksCompleted, booksCompleted, focusSessionsCompleted, journalEntries, goalsCompleted, habitsCreated] =
      await Promise.all([
        tx.user.findUniqueOrThrow({ where: { id: userId } }),
        tx.habitCompletion.findMany({ where: { userId, deletedAt: null }, select: { habitId: true, date: true } }),
        tx.task.count({ where: { userId, deletedAt: null, completed: true } }),
        tx.book.count({ where: { userId, deletedAt: null, status: 'completed' } }),
        tx.focusSession.count({ where: { userId, deletedAt: null, completed: true, type: 'focus' } }),
        tx.journalEntry.count({ where: { userId, deletedAt: null } }),
        tx.goal.findMany({ where: { userId, deletedAt: null }, select: { currentValue: true, targetValue: true } }).then(
          (goals) => goals.filter((g) => g.currentValue >= g.targetValue).length,
        ),
        tx.habit.count({ where: { userId, deletedAt: null } }),
      ]);

    const datesByHabit = new Map<string, string[]>();
    for (const c of completions) {
      const list = datesByHabit.get(c.habitId) ?? [];
      list.push(c.date);
      datesByHabit.set(c.habitId, list);
    }
    let longestStreak = 0;
    for (const dates of datesByHabit.values()) {
      dates.sort();
      let current = 1;
      let best = dates.length ? 1 : 0;
      for (let i = 1; i < dates.length; i++) {
        const diffDays = Math.round((new Date(dates[i]).getTime() - new Date(dates[i - 1]).getTime()) / 86_400_000);
        current = diffDays === 1 ? current + 1 : 1;
        best = Math.max(best, current);
      }
      longestStreak = Math.max(longestStreak, best);
    }

    return {
      totalXp: user.xp,
      level: levelForXp(user.xp).level,
      totalHabitCompletions: completions.length,
      longestStreak,
      tasksCompleted,
      booksCompleted,
      focusSessionsCompleted,
      journalEntries,
      goalsCompleted,
      habitsCreated,
    };
  }

  /**
   * Evaluates every achievement rule against the user's current (post-mutation) stats
   * and unlocks any not-yet-unlocked ones — server-authoritative and pull-only, per
   * SYNC_COVERAGE.md: the client never pushes an Achievement mutation, it only ever
   * receives these via pull/bootstrap. Called from inside the same transaction as the
   * business write that might have crossed a threshold (sync.service.ts), so an
   * unlock is atomic with the change that caused it — if the surrounding transaction
   * rolls back, the premature unlock rolls back with it.
   */
  async evaluateAndUnlock(tx: SyncTx, userId: string): Promise<void> {
    const unlocked = await tx.achievement.findMany({ where: { userId }, select: { key: true } });
    const unlockedKeys = new Set(unlocked.map((a) => a.key));
    const toCheck = ACHIEVEMENTS.filter((def) => !unlockedKeys.has(def.key));
    if (toCheck.length === 0) return;

    const stats = await this.computeUserStats(tx, userId);
    for (const def of toCheck) {
      if (!def.check(stats)) continue;
      try {
        const row = await tx.achievement.create({
          data: { userId, key: def.key, title: def.title, description: def.description, icon: def.icon },
        });
        await this.syncChange.recordChange(tx as any, userId, 'achievement', row.id, 'CREATE', 1, row);
      } catch (err) {
        // Unique (userId, key) race with another concurrent mutation unlocking the same
        // achievement — already unlocked, nothing more to do.
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) throw err;
      }
    }
  }
}
