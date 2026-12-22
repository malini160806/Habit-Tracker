import type { Prisma, PrismaClient } from '@prisma/client';

export type SyncOperation = 'CREATE' | 'UPDATE' | 'DELETE' | 'UPSERT';

export type SyncTx = Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>
  | Prisma.TransactionClient;

export interface ApplyOk {
  ok: true;
  entityId: string;
  version: number;
  snapshot: Record<string, unknown>;
}

export interface ApplyConflict {
  ok: false;
  conflict: true;
  entityId: string;
  serverVersion: number;
  serverData: Record<string, unknown> | null;
  reason: string;
}

export interface ApplyRejected {
  ok: false;
  conflict: false;
  entityId: string;
  reason: string;
}

export type ApplyResult = ApplyOk | ApplyConflict | ApplyRejected;

export interface SyncEntityHandler {
  entityType: string;
  /** Validates+strips the raw payload against this entity's known DTO shape. Throws on invalid input. */
  validate(payload: unknown, operation: SyncOperation): Promise<Record<string, unknown>>;
  /** Applies one mutation inside the caller's transaction. Never trusts userId from the payload. */
  apply(
    tx: SyncTx,
    userId: string,
    entityId: string,
    operation: SyncOperation,
    data: Record<string, unknown>,
    baseVersion: number | undefined,
  ): Promise<ApplyResult>;
  /** Current non-deleted rows for this user, paginated, for /sync/bootstrap. */
  listForBootstrap(tx: SyncTx, userId: string, skip: number, take: number): Promise<{ rows: Record<string, unknown>[]; total: number }>;
}
