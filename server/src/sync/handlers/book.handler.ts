import { CreateBookDto } from '../../books/dto/create-book.dto.js';
import { UpdateBookDto } from '../../books/dto/update-book.dto.js';
import { XpService } from '../../common/xp/xp.service.js';
import { XP_REWARDS } from '../../common/xp/xp.constants.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createBookHandler(xp: XpService): SyncEntityHandler {
  return {
    entityType: 'book',

    async validate(payload, operation) {
      if (operation === 'DELETE') return {};
      const DtoClass = operation === 'UPDATE' ? UpdateBookDto : CreateBookDto;
      const dto = await validateWithDto(payload, DtoClass);
      const { id: _id, ...rest } = dto as Record<string, unknown>;
      return rest;
    },

    async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
      const existing = await tx.book.findUnique({ where: { id: entityId } });

      if (existing && existing.userId !== userId) {
        return { ok: false, conflict: false, entityId, reason: 'not_found' };
      }

      if (operation === 'CREATE') {
        if (existing) {
          return { ok: true, entityId, version: existing.version, snapshot: existing };
        }
        const row = await tx.book.create({ data: { ...(data as any), id: entityId, userId, version: 1 } });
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
        const row = await tx.book.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
        return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
      }

      // UPDATE / UPSERT
      const row = await tx.book.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
      if (row.pagesRead > existing.pagesRead) {
        await xp.award(tx, userId, XP_REWARDS.readingTarget, 'Reached reading target', 'reading-target', `reading:${userId}:${todayKey()}`);
      }
      return { ok: true, entityId, version: row.version, snapshot: row };
    },

    async listForBootstrap(tx: SyncTx, userId, skip, take) {
      const [rows, total] = await Promise.all([
        tx.book.findMany({ where: { userId, deletedAt: null }, orderBy: { createdAt: 'desc' }, skip, take }),
        tx.book.count({ where: { userId, deletedAt: null } }),
      ]);
      return { rows, total };
    },
  };
}
