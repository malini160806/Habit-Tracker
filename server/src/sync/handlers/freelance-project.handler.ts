import { CreateFreelanceProjectDto } from '../../freelance/dto/create-freelance-project.dto.js';
import { UpdateFreelanceProjectDto } from '../../freelance/dto/update-freelance-project.dto.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

export const freelanceProjectHandler: SyncEntityHandler = {
  entityType: 'freelanceProject',

  async validate(payload, operation) {
    if (operation === 'DELETE') return {};
    const DtoClass = operation === 'UPDATE' ? UpdateFreelanceProjectDto : CreateFreelanceProjectDto;
    const dto = await validateWithDto(payload, DtoClass);
    const { id: _id, ...rest } = dto as Record<string, unknown>;
    return rest;
  },

  async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
    const existing = await tx.freelanceProject.findUnique({ where: { id: entityId } });

    if (existing && existing.userId !== userId) {
      return { ok: false, conflict: false, entityId, reason: 'not_found' };
    }

    if (operation === 'CREATE') {
      if (existing) {
        return { ok: true, entityId, version: existing.version, snapshot: existing };
      }
      const { clientId } = data as { clientId: string };
      // Dependency on the parent client: the client's own CREATE mutation must have
      // already been applied (push mutations are processed strictly in the order the
      // client enqueued them within a batch — see SYNC_ARCHITECTURE.md). If the client
      // row genuinely isn't there yet, reject rather than create a dangling FK.
      const client = await tx.freelanceClient.findUnique({ where: { id: clientId } });
      if (!client || client.userId !== userId) {
        return { ok: false, conflict: false, entityId, reason: 'unknown_client' };
      }
      const row = await tx.freelanceProject.create({ data: { ...(data as any), id: entityId, userId, version: 1 } });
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
      const row = await tx.freelanceProject.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
    }

    const { clientId } = data as { clientId?: string };
    if (clientId) {
      const client = await tx.freelanceClient.findUnique({ where: { id: clientId } });
      if (!client || client.userId !== userId) {
        return { ok: false, conflict: false, entityId, reason: 'unknown_client' };
      }
    }
    const row = await tx.freelanceProject.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
    return { ok: true, entityId, version: row.version, snapshot: row };
  },

  async listForBootstrap(tx: SyncTx, userId, skip, take) {
    const [rows, total] = await Promise.all([
      tx.freelanceProject.findMany({ where: { userId, deletedAt: null }, orderBy: { createdAt: 'desc' }, skip, take }),
      tx.freelanceProject.count({ where: { userId, deletedAt: null } }),
    ]);
    return { rows, total };
  },
};
