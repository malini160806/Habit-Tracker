import { CreateFinanceTransactionDto } from '../../finance/dto/create-finance-transaction.dto.js';
import { UpdateFinanceTransactionDto } from '../../finance/dto/update-finance-transaction.dto.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

/** No natural-key dedup — two real transactions can share amount/category/date, so the
 *  only identity that ever collapses two mutations is the exact client-generated id
 *  (idempotent replay), never a guess. This is the "never duplicate financial
 *  transactions, never auto-merge" requirement. */
export const financeTransactionHandler: SyncEntityHandler = {
  entityType: 'financeTransaction',

  async validate(payload, operation) {
    if (operation === 'DELETE') return {};
    const DtoClass = operation === 'UPDATE' ? UpdateFinanceTransactionDto : CreateFinanceTransactionDto;
    const dto = await validateWithDto(payload, DtoClass);
    const { id: _id, ...rest } = dto as Record<string, unknown>;
    return rest;
  },

  async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
    const existing = await tx.financeTransaction.findUnique({ where: { id: entityId } });

    if (existing && existing.userId !== userId) {
      return { ok: false, conflict: false, entityId, reason: 'not_found' };
    }

    if (operation === 'CREATE') {
      if (existing) {
        return { ok: true, entityId, version: existing.version, snapshot: existing };
      }
      const row = await tx.financeTransaction.create({ data: { ...(data as any), id: entityId, userId, version: 1 } });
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
      const row = await tx.financeTransaction.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
    }

    const row = await tx.financeTransaction.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
    return { ok: true, entityId, version: row.version, snapshot: row };
  },

  async listForBootstrap(tx: SyncTx, userId, skip, take) {
    const [rows, total] = await Promise.all([
      tx.financeTransaction.findMany({ where: { userId, deletedAt: null }, orderBy: { date: 'desc' }, skip, take }),
      tx.financeTransaction.count({ where: { userId, deletedAt: null } }),
    ]);
    return { rows, total };
  },
};
