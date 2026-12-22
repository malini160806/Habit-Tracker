import { IsISO8601, IsInt, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { XpService } from '../../common/xp/xp.service.js';
import { XP_REWARDS } from '../../common/xp/xp.constants.js';
import { isHabitDueOn } from '../../habits/habits.utils.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

class HabitCompletionPayloadDto {
  @IsUUID() habitId!: string;
  @IsString() date!: string;
  @IsOptional() @IsNumber() value?: number;
  @IsOptional() @IsISO8601() completedAt?: string;
  @IsOptional() @IsInt() @Min(0) xpAwarded?: number; // accepted but ignored — server computes XP
}

async function maybeAwardAllHabitsBonus(tx: SyncTx, xp: XpService, userId: string, date: string): Promise<void> {
  const habits = await tx.habit.findMany({ where: { userId, archived: false, deletedAt: null } });
  const due = habits.filter((h) => isHabitDueOn(h, new Date(`${date}T12:00:00`)));
  if (due.length === 0) return;
  const completions = await tx.habitCompletion.findMany({ where: { userId, date, deletedAt: null } });
  const completedIds = new Set(completions.map((c) => c.habitId));
  if (!due.every((h) => completedIds.has(h.id))) return;
  await xp.award(tx, userId, XP_REWARDS.allDailyHabits, 'All daily habits complete', 'all-habits-bonus', `all-habits:${userId}:${date}`);
}

export function createHabitCompletionHandler(xp: XpService): SyncEntityHandler {
  return {
    entityType: 'habitCompletion',

    async validate(payload, operation) {
      if (operation === 'DELETE') return {};
      const dto = await validateWithDto(payload, HabitCompletionPayloadDto);
      const { xpAwarded: _ignored, ...rest } = dto as unknown as Record<string, unknown>;
      return rest;
    },

    async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
      const existing = await tx.habitCompletion.findUnique({ where: { id: entityId } });
      if (existing && existing.userId !== userId) {
        return { ok: false, conflict: false, entityId, reason: 'not_found' };
      }

      if (operation === 'CREATE') {
        if (existing) {
          return { ok: true, entityId, version: existing.version, snapshot: existing };
        }
        const { habitId, date, value, completedAt } = data as { habitId: string; date: string; value?: number; completedAt?: string };
        const habit = await tx.habit.findUnique({ where: { id: habitId } });
        if (!habit || habit.userId !== userId) return { ok: false, conflict: false, entityId, reason: 'habit_not_found' };

        // Natural dedup key is (habitId, date) — a different device may have already
        // created a completion for this day under a different local id. Converge on
        // whichever committed first rather than creating a duplicate.
        const byNaturalKey = await tx.habitCompletion.findUnique({ where: { habitId_date: { habitId, date } } });
        if (byNaturalKey) {
          return { ok: true, entityId: byNaturalKey.id, version: byNaturalKey.version, snapshot: byNaturalKey };
        }

        const xpAwarded = habit.targetType === 'boolean' ? XP_REWARDS.habit : XP_REWARDS.habit;
        const row = await tx.habitCompletion.create({
          data: {
            id: entityId,
            userId,
            habitId,
            date,
            value: habit.targetType === 'boolean' ? 1 : (value ?? 1),
            completedAt: completedAt ? new Date(completedAt) : new Date(),
            xpAwarded,
            version: 1,
          },
        });
        await xp.award(tx, userId, xpAwarded, `Completed habit: ${habit.name}`, 'habit', `habit:${habitId}:${date}`);
        await maybeAwardAllHabitsBonus(tx, xp, userId, date);
        return { ok: true, entityId, version: row.version, snapshot: row };
      }

      if (!existing) return { ok: false, conflict: false, entityId, reason: 'not_found' };
      if (existing.deletedAt) return { ok: false, conflict: false, entityId, reason: 'deleted' };

      if (baseVersion !== undefined && baseVersion !== existing.version) {
        return { ok: false, conflict: true, entityId, serverVersion: existing.version, serverData: existing, reason: 'version_mismatch' };
      }

      if (operation === 'DELETE') {
        const row = await tx.habitCompletion.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
        await xp.revoke(tx, userId, `habit:${existing.habitId}:${existing.date}`);
        await xp.revoke(tx, userId, `all-habits:${userId}:${existing.date}`);
        return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
      }

      // UPDATE (e.g. editing a numeric habit's logged value) / UPSERT
      const row = await tx.habitCompletion.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
      return { ok: true, entityId, version: row.version, snapshot: row };
    },

    async listForBootstrap(tx: SyncTx, userId, skip, take) {
      const [rows, total] = await Promise.all([
        tx.habitCompletion.findMany({ where: { userId, deletedAt: null }, orderBy: { completedAt: 'asc' }, skip, take }),
        tx.habitCompletion.count({ where: { userId, deletedAt: null } }),
      ]);
      return { rows, total };
    },
  };
}
