import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import { XpService } from '../common/xp/xp.service.js';
import { XP_REWARDS } from '../common/xp/xp.constants.js';
import type { CreateExerciseLogDto } from './dto/create-exercise-log.dto.js';

const EXERCISE_TARGET_MINUTES = 30;

@Injectable()
export class ExerciseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
    private readonly xp: XpService,
  ) {}

  findAll(userId: string) {
    return this.prisma.exerciseLog.findMany({
      where: { userId, deletedAt: null },
      orderBy: { date: 'desc' },
    });
  }

  async create(userId: string, dto: CreateExerciseLogDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      let row;
      if (!id) {
        row = await tx.exerciseLog.create({ data: data as any });
      } else {
        const existing = await tx.exerciseLog.findUnique({ where: { id } });
        if (existing) {
          if (existing.userId !== userId) throw new ForbiddenException('id already in use');
          return existing;
        }
        row = await tx.exerciseLog.create({ data: { ...data, id } as any });
      }
      await this.syncChange.recordChange(tx as any, userId, 'exerciseLog', row.id, 'CREATE', row.version, row);

      const total = await tx.exerciseLog.aggregate({ where: { userId, date: row.date, deletedAt: null }, _sum: { durationMinutes: true } });
      const sum = total._sum.durationMinutes ?? 0;
      if (sum >= EXERCISE_TARGET_MINUTES && sum - row.durationMinutes < EXERCISE_TARGET_MINUTES) {
        await this.xp.award(tx, userId, XP_REWARDS.exerciseTarget, 'Hit exercise target', 'exercise-target', `exercise-target:${userId}:${row.date}`);
      }
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const log = await this.prisma.exerciseLog.findUnique({ where: { id } });
    if (!log) throw new NotFoundException('Exercise log not found');
    if (log.userId !== userId) throw new ForbiddenException();
    return log;
  }

  async remove(userId: string, id: string) {
    const log = await this.ensureOwnership(userId, id);
    if (log.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.exerciseLog.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'exerciseLog', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
