import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { levelForXp } from './xp.constants.js';

export interface AwardXpResult {
  awarded: boolean;
  amount: number;
}

@Injectable()
export class XpService {
  constructor(private readonly prisma: PrismaService) {}

  /** Awards XP exactly once per sourceId — relies on a unique DB constraint to stay race-safe. */
  async award(userId: string, amount: number, reason: string, sourceType: string, sourceId: string): Promise<AwardXpResult> {
    try {
      await this.prisma.xpTransaction.create({
        data: { userId, amount, reason, sourceType, sourceId },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        return { awarded: false, amount: 0 };
      }
      throw err;
    }

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const newXp = user.xp + amount;
    await this.prisma.user.update({
      where: { id: userId },
      data: { xp: newXp, level: levelForXp(newXp).level },
    });

    return { awarded: true, amount };
  }

  async revoke(userId: string, sourceId: string): Promise<void> {
    const existing = await this.prisma.xpTransaction.findUnique({ where: { sourceId } });
    if (!existing || existing.userId !== userId) return;

    await this.prisma.xpTransaction.delete({ where: { sourceId } });
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const newXp = Math.max(0, user.xp - existing.amount);
    await this.prisma.user.update({ where: { id: userId }, data: { xp: newXp, level: levelForXp(newXp).level } });
  }
}
