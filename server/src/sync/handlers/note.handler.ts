import { CreateNoteDto } from '../../notes/dto/create-note.dto.js';
import { UpdateNoteDto } from '../../notes/dto/update-note.dto.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

export const noteHandler: SyncEntityHandler = {
  entityType: 'note',

  async validate(payload, operation) {
    if (operation === 'DELETE') return {};
    const DtoClass = operation === 'UPDATE' ? UpdateNoteDto : CreateNoteDto;
    const dto = await validateWithDto(payload, DtoClass);
    const { id: _id, ...rest } = dto as Record<string, unknown>;
    return rest;
  },

  async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
    const existing = await tx.note.findUnique({ where: { id: entityId } });

    if (existing && existing.userId !== userId) {
      return { ok: false, conflict: false, entityId, reason: 'not_found' };
    }

    if (operation === 'CREATE') {
      if (existing) {
        return { ok: true, entityId, version: existing.version, snapshot: existing };
      }
      const row = await tx.note.create({ data: { ...(data as any), id: entityId, userId, version: 1 } });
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
      const row = await tx.note.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
    }

    // UPDATE / UPSERT
    const row = await tx.note.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
    return { ok: true, entityId, version: row.version, snapshot: row };
  },

  async listForBootstrap(tx: SyncTx, userId, skip, take) {
    const [rows, total] = await Promise.all([
      tx.note.findMany({ where: { userId, deletedAt: null }, orderBy: { updatedAt: 'desc' }, skip, take }),
      tx.note.count({ where: { userId, deletedAt: null } }),
    ]);
    return { rows, total };
  },
};
