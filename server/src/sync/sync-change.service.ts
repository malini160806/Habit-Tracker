import { Injectable } from '@nestjs/common';
import type { SyncOperation, SyncTx } from './interfaces/sync.interfaces.js';

/**
 * Shared by both the /sync/push path and the plain REST CRUD controllers (habits/tasks),
 * so a write made through either path produces the exact same append-only change log entry
 * — otherwise an older client (or a direct REST call) could silently fail to propagate to
 * other devices. Must always be called inside the same transaction as the business write.
 */
@Injectable()
export class SyncChangeService {
  async recordChange(
    tx: SyncTx,
    userId: string,
    entityType: string,
    entityId: string,
    operation: SyncOperation,
    version: number,
    payload: Record<string, unknown> | null,
  ): Promise<number> {
    const counter = await tx.syncCounter.upsert({
      where: { userId },
      create: { userId, value: 1 },
      update: { value: { increment: 1 } },
    });
    await tx.syncChange.create({
      data: { userId, seq: counter.value, entityType, entityId, operation, version, payload: payload as any },
    });
    return counter.value;
  }
}
