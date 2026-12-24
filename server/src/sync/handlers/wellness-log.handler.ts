import { CreateWellnessLogDto } from '../../wellness/dto/create-wellness-log.dto.js';
import { UpdateWellnessLogDto } from '../../wellness/dto/update-wellness-log.dto.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

export const wellnessLogHandler: SyncEntityHandler = {
  entityType: 'wellnessLog',

  async validate(payload, operation) {
    if (operation === 'DELETE') return {};
    const DtoClass = operation === 'UPDATE' ? UpdateWellnessLogDto : CreateWellnessLogDto;
    const dto = await validateWithDto(payload, DtoClass);
    const { id: _id, ...rest } = dto as Record<string, unknown>;
    return rest;
  },

  async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
    const existing = await tx.wellnessLog.findUnique({ where: { id: entityId } });

    if (existing && existing.userId !== userId) {
      return { ok: false, conflict: false, entityId, reason: 'not_found' };
    }

    if (operation === 'CREATE') {
      if (existing) {
        return { ok: true, entityId, version: existing.version, snapshot: existing };
      }
      const { date } = data as { date: string };
      // Natural dedup key is (userId, date) — one wellness row per day, fields updated
      // independently by different actions (screen time, meditation, weight).
      const byNaturalKey = await tx.wellnessLog.findUnique({ where: { userId_date: { userId, date } } });
      if (byNaturalKey) {
        return { ok: true, entityId: byNaturalKey.id, version: byNaturalKey.version, snapshot: byNaturalKey };
      }
      const row = await tx.wellnessLog.create({ data: { ...(data as any), id: entityId, userId, version: 1 } });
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
      const row = await tx.wellnessLog.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
    }

    const row = await tx.wellnessLog.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
    return { ok: true, entityId, version: row.version, snapshot: row };
  },

  async listForBootstrap(tx: SyncTx, userId, skip, take) {
    const [rows, total] = await Promise.all([
      tx.wellnessLog.findMany({ where: { userId, deletedAt: null }, orderBy: { date: 'desc' }, skip, take }),
      tx.wellnessLog.count({ where: { userId, deletedAt: null } }),
    ]);
    return { rows, total };
  },
};
