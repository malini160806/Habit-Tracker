import { CreateTaskDto } from '../../tasks/dto/create-task.dto.js';
import { UpdateTaskDto } from '../../tasks/dto/update-task.dto.js';
import { XpService } from '../../common/xp/xp.service.js';
import { XP_REWARDS } from '../../common/xp/xp.constants.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

/** Factory so the handler can reuse the app's single XpService instance (DI-injected
 *  into SyncService, passed in here) instead of constructing its own. */
export function createTaskHandler(xp: XpService): SyncEntityHandler {
  return {
    entityType: 'task',

    async validate(payload, operation) {
      if (operation === 'DELETE') return {};
      const DtoClass = operation === 'UPDATE' ? UpdateTaskDto : CreateTaskDto;
      const dto = await validateWithDto(payload, DtoClass);
      const { id: _id, ...rest } = dto as Record<string, unknown>;
      return rest;
    },

    async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
      const existing = await tx.task.findUnique({ where: { id: entityId } });

      if (existing && existing.userId !== userId) {
        return { ok: false, conflict: false, entityId, reason: 'not_found' };
      }

      const awardOrRevokeForCompletion = async (wasCompleted: boolean, nowCompleted: boolean) => {
        if (nowCompleted && !wasCompleted) {
          await xp.award(tx, userId, XP_REWARDS.task, 'Completed task', 'task', `task:${entityId}`);
        } else if (!nowCompleted && wasCompleted) {
          await xp.revoke(tx, userId, `task:${entityId}`);
        }
      };

      if (operation === 'CREATE') {
        if (existing) {
          return { ok: true, entityId, version: existing.version, snapshot: existing };
        }
        const count = await tx.task.count({ where: { userId } });
        const row = await tx.task.create({
          data: { ...(data as any), id: entityId, userId, sortOrder: (data as any).sortOrder ?? count, version: 1 },
        });
        if (row.completed) await awardOrRevokeForCompletion(false, true);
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
        if (existing.completed) await xp.revoke(tx, userId, `task:${entityId}`);
        const row = await tx.task.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
        return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
      }

      // UPDATE / UPSERT — `completed` is always an explicit boolean in the payload
      // (never a toggle), so a retried/reordered push can't flip it by accident.
      const wasCompleted = existing.completed;
      const row = await tx.task.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
      if (typeof (data as any).completed === 'boolean') {
        await awardOrRevokeForCompletion(wasCompleted, row.completed);
      }
      return { ok: true, entityId, version: row.version, snapshot: row };
    },

    async listForBootstrap(tx: SyncTx, userId, skip, take) {
      const [rows, total] = await Promise.all([
        tx.task.findMany({ where: { userId, deletedAt: null }, orderBy: { sortOrder: 'asc' }, skip, take }),
        tx.task.count({ where: { userId, deletedAt: null } }),
      ]);
      return { rows, total };
    },
  };
}
