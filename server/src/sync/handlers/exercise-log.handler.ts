import { CreateExerciseLogDto } from '../../exercise/dto/create-exercise-log.dto.js';
import { UpdateExerciseLogDto } from '../../exercise/dto/update-exercise-log.dto.js';
import { XpService } from '../../common/xp/xp.service.js';
import { XP_REWARDS } from '../../common/xp/xp.constants.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

const EXERCISE_TARGET_MINUTES = 30;

export function createExerciseLogHandler(xp: XpService): SyncEntityHandler {
  return {
    entityType: 'exerciseLog',

    async validate(payload, operation) {
      if (operation === 'DELETE') return {};
      const DtoClass = operation === 'UPDATE' ? UpdateExerciseLogDto : CreateExerciseLogDto;
      const dto = await validateWithDto(payload, DtoClass);
      const { id: _id, ...rest } = dto as Record<string, unknown>;
      return rest;
    },

    async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
      const existing = await tx.exerciseLog.findUnique({ where: { id: entityId } });

      if (existing && existing.userId !== userId) {
        return { ok: false, conflict: false, entityId, reason: 'not_found' };
      }

      if (operation === 'CREATE') {
        if (existing) {
          return { ok: true, entityId, version: existing.version, snapshot: existing };
        }
        const row = await tx.exerciseLog.create({ data: { ...(data as any), id: entityId, userId, version: 1 } });

        const total = await tx.exerciseLog.aggregate({ where: { userId, date: row.date, deletedAt: null }, _sum: { durationMinutes: true } });
        const sum = total._sum.durationMinutes ?? 0;
        if (sum >= EXERCISE_TARGET_MINUTES && sum - row.durationMinutes < EXERCISE_TARGET_MINUTES) {
          await xp.award(tx, userId, XP_REWARDS.exerciseTarget, 'Hit exercise target', 'exercise-target', `exercise-target:${userId}:${row.date}`);
        }
        return { ok: true, entityId, version: row.version, snapshot: row };
      }

      if (!existing) return { ok: false, conflict: false, entityId, reason: 'not_found' };
      if (existing.deletedAt) return { ok: false, conflict: false, entityId, reason: 'deleted' };

      if (operation === 'UPDATE' || operation === 'DELETE') {
        if (baseVersion !== undefined && baseVersion !== existing.version) {
          return { ok: false, conflict: true, entityId, serverVersion: existing.version, serverData: existing, reason: 'version_mismatch' };
        }
      }

      if (operation === 'DELETE') {
        const row = await tx.exerciseLog.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
        return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
      }

      const row = await tx.exerciseLog.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
      return { ok: true, entityId, version: row.version, snapshot: row };
    },

    async listForBootstrap(tx: SyncTx, userId, skip, take) {
      const [rows, total] = await Promise.all([
        tx.exerciseLog.findMany({ where: { userId, deletedAt: null }, orderBy: { date: 'desc' }, skip, take }),
        tx.exerciseLog.count({ where: { userId, deletedAt: null } }),
      ]);
      return { rows, total };
    },
  };
}
