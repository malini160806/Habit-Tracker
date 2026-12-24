import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import { XpService } from '../common/xp/xp.service.js';
import { XP_REWARDS } from '../common/xp/xp.constants.js';
import type { CreateWaterLogDto } from './dto/create-water-log.dto.js';
import type { UpdateWaterLogDto } from './dto/update-water-log.dto.js';

@Injectable()
export class WaterService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
    private readonly xp: XpService,
  ) {}

  findAll(userId: string) {
    return this.prisma.waterLog.findMany({
      where: { userId, deletedAt: null },
      orderBy: { loggedAt: 'asc' },
    });
  }

  async create(userId: string, dto: CreateWaterLogDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      let row;
      if (!id) {
        row = await tx.waterLog.create({ data: data as any });
      } else {
        const existing = await tx.waterLog.findUnique({ where: { id } });
        if (existing) {
          if (existing.userId !== userId) throw new ForbiddenException('id already in use');
          return existing;
        }
        row = await tx.waterLog.create({ data: { ...data, id } as any });
      }
      await this.syncChange.recordChange(tx as any, userId, 'waterLog', row.id, 'CREATE', row.version, row);

      // Water-target XP: once per calendar day, the log that pushes the running total
      // at/past the user's target crosses it — deduped by date so re-syncing never
      // double-awards.
      const total = await tx.waterLog.aggregate({
        where: { userId, date: row.date, deletedAt: null },
        _sum: { amountMl: true },
      });
      const sum = total._sum.amountMl ?? 0;
      if (sum >= 0) {
        const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
        const target = user.waterTargetMl;
        if (sum >= target && sum - row.amountMl < target) {
          await this.xp.award(tx, userId, XP_REWARDS.waterTarget, 'Reached daily water target', 'water-target', `water-target:${userId}:${row.date}`);
        }
      }
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const log = await this.prisma.waterLog.findUnique({ where: { id } });
    if (!log) throw new NotFoundException('Water log not found');
    if (log.userId !== userId) throw new ForbiddenException();
    return log;
  }

  async remove(userId: string, id: string) {
    const log = await this.ensureOwnership(userId, id);
    if (log.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.waterLog.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'waterLog', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
