import { CreateCalendarNoteDto } from '../../calendar-notes/dto/create-calendar-note.dto.js';
import { UpdateCalendarNoteDto } from '../../calendar-notes/dto/update-calendar-note.dto.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

export const calendarNoteHandler: SyncEntityHandler = {
  entityType: 'calendarNote',

  async validate(payload, operation) {
    if (operation === 'DELETE') return {};
    const DtoClass = operation === 'UPDATE' ? UpdateCalendarNoteDto : CreateCalendarNoteDto;
    const dto = await validateWithDto(payload, DtoClass);
    const { id: _id, ...rest } = dto as Record<string, unknown>;
    return rest;
  },

  async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
    const existing = await tx.calendarNote.findUnique({ where: { id: entityId } });

    if (existing && existing.userId !== userId) {
      return { ok: false, conflict: false, entityId, reason: 'not_found' };
    }

    if (operation === 'CREATE') {
      if (existing) {
        return { ok: true, entityId, version: existing.version, snapshot: existing };
      }
      const row = await tx.calendarNote.create({ data: { ...(data as any), id: entityId, userId, version: 1 } });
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
      const row = await tx.calendarNote.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
    }

    // UPDATE / UPSERT
    const row = await tx.calendarNote.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
    return { ok: true, entityId, version: row.version, snapshot: row };
  },

  async listForBootstrap(tx: SyncTx, userId, skip, take) {
    const [rows, total] = await Promise.all([
      tx.calendarNote.findMany({ where: { userId, deletedAt: null }, orderBy: { date: 'asc' }, skip, take }),
      tx.calendarNote.count({ where: { userId, deletedAt: null } }),
    ]);
    return { rows, total };
  },
};
