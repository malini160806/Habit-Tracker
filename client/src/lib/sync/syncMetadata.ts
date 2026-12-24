import { db } from '@/lib/db/db'
import type { SyncMetadataRow } from '@/lib/db/types'

const SCHEMA_VERSION = 1
const LEASE_TTL_MS = 20_000

export async function getMetadata(userId: string): Promise<SyncMetadataRow | undefined> {
  return db.syncMetadata.get(userId)
}

export async function ensureMetadata(userId: string, deviceId: string): Promise<SyncMetadataRow> {
  const existing = await db.syncMetadata.get(userId)
  if (existing) return existing
  const row: SyncMetadataRow = {
    userId,
    deviceId,
    lastCursor: 0,
    bootstrapCompleted: false,
    schemaVersion: SCHEMA_VERSION,
  }
  await db.syncMetadata.add(row)
  return row
}

export async function setCursor(userId: string, cursor: number): Promise<void> {
  await db.syncMetadata.update(userId, { lastCursor: cursor, lastSuccessfulSyncAt: new Date().toISOString() })
}

export async function setLastAttempt(userId: string): Promise<void> {
  await db.syncMetadata.update(userId, { lastAttemptAt: new Date().toISOString() })
}

/** Marks a full cycle as successfully completed, independent of whether that particular
 *  cycle happened to pull/push any actual data — the UI's "last synced" time should
 *  reflect the last time we successfully talked to the server, not the last time
 *  something changed. */
export async function setLastSuccess(userId: string): Promise<void> {
  await db.syncMetadata.update(userId, { lastSuccessfulSyncAt: new Date().toISOString() })
}

/** Persists the pinned snapshot cursor plus which entity types still need bootstrapping
 *  (each type is paginated to completion independently — see syncEngine.ts's
 *  `runBootstrap`, which processes several types concurrently rather than one page at a
 *  time across the whole account, to cut wall-clock time on a cold start). A crash/
 *  reload mid-bootstrap resumes with only the still-remaining types, never re-fetching
 *  ones already fully applied. */
export async function setBootstrapProgress(
  userId: string,
  progress: { cursorHint: number; remainingTypes: string[] },
): Promise<void> {
  await db.syncMetadata.update(userId, {
    bootstrapCursorHint: progress.cursorHint,
    bootstrapRemainingTypes: progress.remainingTypes,
  })
}

export async function completeBootstrap(userId: string, cursor: number): Promise<void> {
  await db.syncMetadata.update(userId, {
    bootstrapCompleted: true,
    lastCursor: cursor,
    bootstrapCursorHint: undefined,
    bootstrapRemainingTypes: undefined,
  })
}

/**
 * Cross-tab + cross-cycle lock: a tab may run a sync cycle only if no lease exists or
 * the existing one has expired. Short TTL so a crashed tab's lease self-heals quickly.
 */
export async function tryAcquireLease(userId: string, ownerId: string, deviceId: string): Promise<boolean> {
  return db.transaction('rw', db.syncMetadata, async () => {
    const row = await db.syncMetadata.get(userId)
    const now = Date.now()

    if (!row) {
      // First sync ever for this account on this device — create the metadata row
      // with the lease already held, rather than failing (there's nothing to race
      // against yet, so this is always safe).
      await db.syncMetadata.add({
        userId,
        deviceId,
        lastCursor: 0,
        bootstrapCompleted: false,
        schemaVersion: 1,
        leaseOwner: ownerId,
        leaseExpiresAt: new Date(now + LEASE_TTL_MS).toISOString(),
      })
      return true
    }

    if (row.leaseOwner && row.leaseExpiresAt && new Date(row.leaseExpiresAt).getTime() > now) {
      return false // someone else is actively syncing
    }
    await db.syncMetadata.update(userId, { leaseOwner: ownerId, leaseExpiresAt: new Date(now + LEASE_TTL_MS).toISOString() })
    return true
  })
}

export async function renewLease(userId: string, ownerId: string): Promise<void> {
  const row = await db.syncMetadata.get(userId)
  if (row?.leaseOwner !== ownerId) return
  await db.syncMetadata.update(userId, { leaseExpiresAt: new Date(Date.now() + LEASE_TTL_MS).toISOString() })
}

export async function releaseLease(userId: string, ownerId: string): Promise<void> {
  const row = await db.syncMetadata.get(userId)
  if (row?.leaseOwner !== ownerId) return
  await db.syncMetadata.update(userId, { leaseOwner: undefined, leaseExpiresAt: undefined })
}
