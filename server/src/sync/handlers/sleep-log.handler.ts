import { CreateSleepLogDto } from '../../sleep/dto/create-sleep-log.dto.js';
import { UpdateSleepLogDto } from '../../sleep/dto/update-sleep-log.dto.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

export const sleepLogHandler: SyncEntityHandler = {
  entityType: 'sleepLog',

  async validate(payload, operation) {
    if (operation === 'DELETE') return {};
    const DtoClass = operation === 'UPDATE' ? UpdateSleepLogDto : CreateSleepLogDto;
    const dto = await validateWithDto(payload, DtoClass);
    const { id: _id, ...rest } = dto as Record<string, unknown>;
    return rest;
  },

  async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
    const existing = await tx.sleepLog.findUnique({ where: { id: entityId } });

    if (existing && existing.userId !== userId) {
      return { ok: false, conflict: false, entityId, reason: 'not_found' };
    }

    if (operation === 'CREATE') {
      if (existing) {
        return { ok: true, entityId, version: existing.version, snapshot: existing };
      }
      const { date } = data as { date: string };
      // Natural dedup key is (userId, date) — one sleep log per night.
      const byNaturalKey = await tx.sleepLog.findUnique({ where: { userId_date: { userId, date } } });
      if (byNaturalKey) {
        return { ok: true, entityId: byNaturalKey.id, version: byNaturalKey.version, snapshot: byNaturalKey };
      }
      const row = await tx.sleepLog.create({ data: { ...(data as any), id: entityId, userId, version: 1 } });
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
      const row = await tx.sleepLog.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
    }

    const row = await tx.sleepLog.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
    return { ok: true, entityId, version: row.version, snapshot: row };
  },

  async listForBootstrap(tx: SyncTx, userId, skip, take) {
    const [rows, total] = await Promise.all([
      tx.sleepLog.findMany({ where: { userId, deletedAt: null }, orderBy: { date: 'desc' }, skip, take }),
      tx.sleepLog.count({ where: { userId, deletedAt: null } }),
    ]);
    return { rows, total };
  },
};
