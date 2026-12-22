import { Injectable } from '@nestjs/common';
import { Prisma, type PrismaClient } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { levelForXp } from './xp.constants.js';

export interface AwardXpResult {
  awarded: boolean;
  amount: number;
}

/** Whatever XP needs: either the plain PrismaService or an in-flight $transaction client. */
export type XpClient = Pick<PrismaClient, 'xpTransaction' | 'user'> | Prisma.TransactionClient;

@Injectable()
export class XpService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Awards XP exactly once per sourceId — relies on a unique DB constraint to stay race-safe.
   * Callers inside a `$transaction(async (tx) => ...)` MUST pass that `tx` as `client` so the
   * XP write commits/rolls back atomically with the business write it rewards — passing
   * `this.prisma` (the default elsewhere) would otherwise commit the XP change independently,
   * even if the surrounding transaction later rolls back.
   */
  async award(client: XpClient, userId: string, amount: number, reason: string, sourceType: string, sourceId: string): Promise<AwardXpResult> {
    try {
      await client.xpTransaction.create({
        data: { userId, amount, reason, sourceType, sourceId },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        return { awarded: false, amount: 0 };
      }
      throw err;
    }

    const user = await client.user.findUniqueOrThrow({ where: { id: userId } });
    const newXp = user.xp + amount;
    await client.user.update({
      where: { id: userId },
      data: { xp: newXp, level: levelForXp(newXp).level },
    });

    return { awarded: true, amount };
  }

  async revoke(client: XpClient, userId: string, sourceId: string): Promise<void> {
    const existing = await client.xpTransaction.findUnique({ where: { sourceId } });
    if (!existing || existing.userId !== userId) return;

    await client.xpTransaction.delete({ where: { sourceId } });
    const user = await client.user.findUniqueOrThrow({ where: { id: userId } });
    const newXp = Math.max(0, user.xp - existing.amount);
    await client.user.update({ where: { id: userId }, data: { xp: newXp, level: levelForXp(newXp).level } });
  }

  /** Convenience for call sites with no surrounding transaction. */
  get default(): PrismaService {
    return this.prisma;
  }
}
