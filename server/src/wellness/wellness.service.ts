import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateWellnessLogDto } from './dto/create-wellness-log.dto.js';
import type { UpdateWellnessLogDto } from './dto/update-wellness-log.dto.js';

@Injectable()
export class WellnessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.wellnessLog.findMany({
      where: { userId, deletedAt: null },
      orderBy: { date: 'desc' },
    });
  }

  async create(userId: string, dto: CreateWellnessLogDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;

      // One log per (userId, date), with independent fields (screen time, weight,
      // meditation, energy) all living on the same row — a second create for the same
      // day converges on the existing row rather than erroring.
      const byNaturalKey = await tx.wellnessLog.findUnique({ where: { userId_date: { userId, date: dto.date } } });
      if (byNaturalKey) return byNaturalKey;

      const data = { ...rest, userId, version: 1 };
      if (!id) {
        const row = await tx.wellnessLog.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'wellnessLog', row.id, 'CREATE', row.version, row);
        return row;
      }
      const existing = await tx.wellnessLog.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.wellnessLog.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'wellnessLog', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const log = await this.prisma.wellnessLog.findUnique({ where: { id } });
    if (!log) throw new NotFoundException('Wellness log not found');
    if (log.userId !== userId) throw new ForbiddenException();
    return log;
  }

  async update(userId: string, id: string, dto: UpdateWellnessLogDto) {
    await this.ensureOwnership(userId, id);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.wellnessLog.update({ where: { id }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'wellnessLog', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const log = await this.ensureOwnership(userId, id);
    if (log.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.wellnessLog.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'wellnessLog', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
