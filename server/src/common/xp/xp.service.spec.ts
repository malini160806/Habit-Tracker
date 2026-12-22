import { describe, expect, it, beforeEach } from 'vitest';
import { XpService } from './xp.service.js';

type UserRow = { id: string; xp: number; level: number };
type XpRow = { sourceId: string; userId: string; amount: number };

/**
 * A minimal in-memory Prisma stand-in that implements REAL transactional semantics —
 * close enough to Postgres's actual commit/rollback behavior to prove the atomicity
 * contract without needing a live database. This sandbox has no Docker/local Postgres
 * (see PROGRESS.md), so this is the closest honest substitute for a true DB-level
 * rollback integration test; if a real Postgres instance becomes available, the same
 * scenario should additionally be run against it inside a real `prisma.$transaction`.
 *
 * Two kinds of client surface, mirroring real Prisma:
 *  - `outsideClient` (≈ the plain injected `PrismaService`, used directly): every write
 *    commits to `committed` IMMEDIATELY, on its own, regardless of any transaction that
 *    happens to be in flight — exactly what made the original bug possible.
 *  - the `tx` passed into `$transaction(fn)`: writes go to a staging copy that is merged
 *    into `committed` only if `fn` resolves, and discarded entirely if `fn` throws.
 */
class FakeTransactionalPrisma {
  committed = { users: new Map<string, UserRow>(), xpTransactions: new Map<string, XpRow>() };

  private makeClient(store: { users: Map<string, UserRow>; xpTransactions: Map<string, XpRow> }) {
    return {
      user: {
        async findUniqueOrThrow({ where: { id } }: { where: { id: string } }) {
          const u = store.users.get(id);
          if (!u) throw new Error(`user ${id} not found`);
          return u;
        },
        async update({ where: { id }, data }: { where: { id: string }; data: { xp: number; level: number } }) {
          const updated = { ...store.users.get(id)!, ...data };
          store.users.set(id, updated);
          return updated;
        },
      },
      xpTransaction: {
        async create({ data }: { data: XpRow }) {
          if (store.xpTransactions.has(data.sourceId)) {
            throw new Error(`duplicate sourceId in test fake: ${data.sourceId}`);
          }
          store.xpTransactions.set(data.sourceId, data);
          return data;
        },
        async findUnique({ where: { sourceId } }: { where: { sourceId: string } }) {
          return store.xpTransactions.get(sourceId) ?? null;
        },
        async delete({ where: { sourceId } }: { where: { sourceId: string } }) {
          store.xpTransactions.delete(sourceId);
        },
      },
    };
  }

  /** Writes through this client commit immediately and are NEVER rolled back by any
   *  `$transaction` — the real-world equivalent of calling `this.prisma.xpTransaction...`
   *  directly instead of using the `tx` of an in-flight transaction. */
  get outsideClient() {
    return this.makeClient(this.committed);
  }

  /** Simulates `prisma.$transaction(async (tx) => ...)`: `tx` operates on a staging copy
   *  seeded from the current committed state; on success the staging copy replaces the
   *  committed state (COMMIT), on throw it's simply discarded (ROLLBACK) — `committed`
   *  is untouched either way until/unless the callback actually succeeds. */
  async $transaction<T>(fn: (tx: ReturnType<FakeTransactionalPrisma['makeClient']>) => Promise<T>): Promise<T> {
    const staging = { users: new Map(this.committed.users), xpTransactions: new Map(this.committed.xpTransactions) };
    const result = await fn(this.makeClient(staging));
    this.committed = staging; // only reached if fn resolved without throwing
    return result;
  }
}

describe('XpService atomicity (award/revoke participate in the caller transaction)', () => {
  let db: FakeTransactionalPrisma;
  let xp: XpService;
  const userId = 'user-1';

  beforeEach(() => {
    db = new FakeTransactionalPrisma();
    db.committed.users.set(userId, { id: userId, xp: 0, level: 1 });
    // XpService's constructor only needs a PrismaService for the unused `default` getter
    // in these tests — never exercised here since every call explicitly passes a client.
    xp = new XpService({} as any);
  });

  it('rolls back the XP award when the surrounding business transaction later throws', async () => {
    await expect(
      db.$transaction(async (tx) => {
        await xp.award(tx, userId, 100, 'test reward', 'test', 'source-1');
        // Simulates a later step in the SAME business transaction failing — e.g. a
        // uniqueness violation on the actual business row, a validation error, etc.
        throw new Error('simulated failure after XP award, inside the same transaction');
      }),
    ).rejects.toThrow('simulated failure after XP award');

    // The transaction rolled back as a whole — the XP award must not have survived.
    expect(db.committed.users.get(userId)!.xp).toBe(0);
    expect(db.committed.xpTransactions.has('source-1')).toBe(false);
  });

  it('commits the XP award when the surrounding transaction succeeds', async () => {
    await db.$transaction(async (tx) => {
      await xp.award(tx, userId, 100, 'test reward', 'test', 'source-2');
    });

    expect(db.committed.users.get(userId)!.xp).toBe(100);
    expect(db.committed.xpTransactions.has('source-2')).toBe(true);
  });

  it('rolls back an XP revoke the same way a failed transaction rolls back any other write', async () => {
    await db.$transaction(async (tx) => {
      await xp.award(tx, userId, 50, 'seed', 'test', 'source-3');
    });
    expect(db.committed.users.get(userId)!.xp).toBe(50);

    await expect(
      db.$transaction(async (tx) => {
        await xp.revoke(tx, userId, 'source-3');
        throw new Error('simulated failure after revoke');
      }),
    ).rejects.toThrow('simulated failure after revoke');

    // Revoke must not have stuck — the award from before this failed transaction remains.
    expect(db.committed.users.get(userId)!.xp).toBe(50);
    expect(db.committed.xpTransactions.has('source-3')).toBe(true);
  });

  it(
    'regression guard: demonstrates the exact bug this fix closed — awarding against a ' +
      'client OUTSIDE the transaction survives a rollback it should have been part of',
    async () => {
      await expect(
        db.$transaction(async (_tx) => {
          // This is the mistake XpService used to make internally: writing through
          // `this.prisma` (here, `db.outsideClient`) instead of the `tx` passed into the
          // transaction callback. Because `outsideClient` writes commit immediately and
          // independently, this write escapes the transaction's rollback entirely.
          await xp.award(db.outsideClient, userId, 999, 'bug reproduction', 'test', 'source-bug');
          throw new Error('simulated failure — the surrounding transaction rolls back');
        }),
      ).rejects.toThrow('simulated failure');

      // This is the BAD outcome the real fix prevents in production code — asserted here
      // only to prove the simulator's fidelity and document why `client` must always be
      // the transaction's own `tx`, never a different/outer Prisma client.
      expect(db.committed.users.get(userId)!.xp).toBe(999);
      expect(db.committed.xpTransactions.has('source-bug')).toBe(true);
    },
  );
});
