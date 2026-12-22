import { CreateGoalDto } from '../../goals/dto/create-goal.dto.js';
import { UpdateGoalDto } from '../../goals/dto/update-goal.dto.js';
import { XpService } from '../../common/xp/xp.service.js';
import { XP_REWARDS } from '../../common/xp/xp.constants.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

/** Server-computed major-goal XP, deduped by sourceId `goal:<id>` — same rule the client
 *  applies optimistically in `updateGoalProgress`, recomputed here so it survives sync. */
async function syncGoalXp(tx: SyncTx, xp: XpService, userId: string, goalId: string, title: string, wasComplete: boolean, nowComplete: boolean) {
  if (!wasComplete && nowComplete) {
    await xp.award(tx, userId, XP_REWARDS.majorGoal, `Completed goal: ${title}`, 'major-goal', `goal:${goalId}`);
  } else if (wasComplete && !nowComplete) {
    await xp.revoke(tx, userId, `goal:${goalId}`);
  }
}

export function createGoalHandler(xp: XpService): SyncEntityHandler {
  return {
    entityType: 'goal',

    async validate(payload, operation) {
      if (operation === 'DELETE') return {};
      const DtoClass = operation === 'UPDATE' ? UpdateGoalDto : CreateGoalDto;
      const dto = await validateWithDto(payload, DtoClass);
      const { id: _id, ...rest } = dto as Record<string, unknown>;
      return rest;
    },

    async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
      const existing = await tx.goal.findUnique({ where: { id: entityId } });

      if (existing && existing.userId !== userId) {
        return { ok: false, conflict: false, entityId, reason: 'not_found' };
      }

      if (operation === 'CREATE') {
        if (existing) {
          return { ok: true, entityId, version: existing.version, snapshot: existing };
        }
        const row = await tx.goal.create({ data: { ...(data as any), id: entityId, userId, version: 1 } });
        if (row.currentValue >= row.targetValue) {
          await syncGoalXp(tx, xp, userId, row.id, row.title, false, true);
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
        const wasComplete = existing.currentValue >= existing.targetValue;
        if (wasComplete) await xp.revoke(tx, userId, `goal:${existing.id}`);
        const row = await tx.goal.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
        return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
      }

      // UPDATE / UPSERT
      const wasComplete = existing.currentValue >= existing.targetValue;
      const row = await tx.goal.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
      const nowComplete = row.currentValue >= row.targetValue;
      if (wasComplete !== nowComplete) {
        await syncGoalXp(tx, xp, userId, row.id, row.title, wasComplete, nowComplete);
      }
      return { ok: true, entityId, version: row.version, snapshot: row };
    },

    async listForBootstrap(tx: SyncTx, userId, skip, take) {
      const [rows, total] = await Promise.all([
        tx.goal.findMany({ where: { userId, deletedAt: null }, orderBy: { createdAt: 'asc' }, skip, take }),
        tx.goal.count({ where: { userId, deletedAt: null } }),
      ]);
      return { rows, total };
    },
  };
}
