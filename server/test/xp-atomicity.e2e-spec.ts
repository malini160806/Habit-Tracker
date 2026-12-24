import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { XpService } from '../src/common/xp/xp.service.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { XpModule } from '../src/common/xp/xp.module.js';

/**
 * Real PostgreSQL integration test for the XP atomicity fix (see
 * SYNC_ARCHITECTURE.md "Atomicity fix" and the unit-level simulation in
 * `server/src/common/xp/xp.service.spec.ts`). That unit test proves the CONTRACT with a
 * fake transactional client (no Docker/local Postgres available in earlier sessions);
 * this test proves the same thing against the actual production Neon database, inside a
 * REAL `prisma.$transaction(...)` that genuinely rolls back at the database level.
 *
 * Uses one disposable test user (`xp-atomicity-test-...@example.invalid`), created in
 * its own committed transaction, then deleted in `afterAll` (cascades to any
 * xp_transactions rows via the schema's `onDelete: Cascade`) — zero permanent footprint,
 * and the rollback scenario itself leaves nothing behind by definition (that's what
 * ROLLBACK means). Run with `npm run test:e2e` — requires a reachable DATABASE_URL.
 */
describe('XP atomicity — real Postgres rollback (e2e)', () => {
  let prisma: PrismaService;
  let xp: XpService;
  let userId: string;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [PrismaModule, XpModule],
    }).compile();

    prisma = moduleRef.get(PrismaService);
    xp = moduleRef.get(XpService);
    await prisma.$connect();

    const user = await prisma.user.create({
      data: {
        email: `xp-atomicity-test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.invalid`,
        passwordHash: 'not-a-real-hash',
        name: 'XP Atomicity Test',
      },
    });
    userId = user.id;
  }, 30_000);

  afterAll(async () => {
    if (userId) {
      await prisma.user.delete({ where: { id: userId } }).catch(() => {
        /* best-effort cleanup */
      });
    }
    await prisma.$disconnect();
  }, 30_000);

  it('rolls back a real $transaction, taking the XP award with it', async () => {
    const sourceId = `atomicity-test-rollback-${Date.now()}`;

    await expect(
      prisma.$transaction(async (tx) => {
        const result = await xp.award(tx, userId, 250, 'integration test reward', 'test', sourceId);
        expect(result.awarded).toBe(true);
        // Force the whole transaction to roll back AFTER the XP write has already
        // executed inside it — simulating a later business-write failure (e.g. a
        // constraint violation on the actual habit/task/goal row).
        throw new Error('deliberate rollback — simulated downstream failure');
      }),
    ).rejects.toThrow('deliberate rollback');

    // Read back OUTSIDE any transaction — if the fix works, neither the XP transaction
    // row nor the user's XP total should reflect the rolled-back award.
    const xpRow = await prisma.xpTransaction.findUnique({ where: { sourceId } });
    expect(xpRow).toBeNull();

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.xp).toBe(0);
  }, 30_000);

  it('commits a real $transaction normally when nothing fails', async () => {
    const sourceId = `atomicity-test-commit-${Date.now()}`;

    await prisma.$transaction(async (tx) => {
      const result = await xp.award(tx, userId, 250, 'integration test reward', 'test', sourceId);
      expect(result.awarded).toBe(true);
    });

    const xpRow = await prisma.xpTransaction.findUnique({ where: { sourceId } });
    expect(xpRow).not.toBeNull();

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.xp).toBe(250);

    // Clean up this specific award so the next test (if any) and the final user
    // deletion aren't relying solely on cascade semantics for correctness here.
    await xp.revoke(prisma, userId, sourceId);
  }, 30_000);

  it('revoke also rolls back with its transaction', async () => {
    const sourceId = `atomicity-test-revoke-${Date.now()}`;
    await prisma.$transaction(async (tx) => {
      await xp.award(tx, userId, 100, 'seed for revoke test', 'test', sourceId);
    });
    const userAfterAward = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(userAfterAward.xp).toBe(100);

    await expect(
      prisma.$transaction(async (tx) => {
        await xp.revoke(tx, userId, sourceId);
        throw new Error('deliberate rollback after revoke');
      }),
    ).rejects.toThrow('deliberate rollback after revoke');

    // The revoke must not have stuck — the award from before this failed transaction
    // must still be present and the XP total unchanged.
    const xpRow = await prisma.xpTransaction.findUnique({ where: { sourceId } });
    expect(xpRow).not.toBeNull();
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.xp).toBe(100);

    await xp.revoke(prisma, userId, sourceId); // clean up for real this time
  }, 30_000);
});
