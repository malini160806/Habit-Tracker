import { CreateVisionCardDto } from '../../visionboard/dto/create-vision-card.dto.js';
import { UpdateVisionCardDto } from '../../visionboard/dto/update-vision-card.dto.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

/** Never persist an image card's real content server-side — only the client keeps the
 *  base64 data URL (see SYNC_COVERAGE.md "Attachments"). Position/size/rotation/
 *  goal-link still sync for every card type, image included. */
function stripImageContent(data: Record<string, unknown>): Record<string, unknown> {
  if (data.type === 'image') return { ...data, content: undefined };
  return data;
}

export const visionCardHandler: SyncEntityHandler = {
  entityType: 'visionCard',

  async validate(payload, operation) {
    if (operation === 'DELETE') return {};
    const DtoClass = operation === 'UPDATE' ? UpdateVisionCardDto : CreateVisionCardDto;
    const dto = await validateWithDto(payload, DtoClass);
    const { id: _id, ...rest } = dto as Record<string, unknown>;
    return rest;
  },

  async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
    const existing = await tx.visionCard.findUnique({ where: { id: entityId } });

    if (existing && existing.userId !== userId) {
      return { ok: false, conflict: false, entityId, reason: 'not_found' };
    }

    if (operation === 'CREATE') {
      if (existing) {
        return { ok: true, entityId, version: existing.version, snapshot: existing };
      }
      const { boardId } = data as { boardId: string };
      const board = await tx.visionBoard.findUnique({ where: { id: boardId } });
      if (!board || board.userId !== userId) {
        return { ok: false, conflict: false, entityId, reason: 'unknown_board' };
      }
      const row = await tx.visionCard.create({ data: { ...stripImageContent(data), id: entityId, userId, version: 1 } as any });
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
      const row = await tx.visionCard.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
    }

    const patch = stripImageContent({ ...(data as Record<string, unknown>), type: (data as any).type ?? existing.type });
    const row = await tx.visionCard.update({ where: { id: entityId }, data: { ...patch, version: { increment: 1 } } as any });
    return { ok: true, entityId, version: row.version, snapshot: row };
  },

  async listForBootstrap(tx: SyncTx, userId, skip, take) {
    const [rows, total] = await Promise.all([
      tx.visionCard.findMany({ where: { userId, deletedAt: null }, skip, take }),
      tx.visionCard.count({ where: { userId, deletedAt: null } }),
    ]);
    return { rows, total };
  },
};
