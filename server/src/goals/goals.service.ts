import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { XpService } from '../common/xp/xp.service.js';
import { XP_REWARDS } from '../common/xp/xp.constants.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateGoalDto } from './dto/create-goal.dto.js';
import type { UpdateGoalDto } from './dto/update-goal.dto.js';

@Injectable()
export class GoalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly xp: XpService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.goal.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(userId: string, dto: CreateGoalDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      if (!id) {
        const row = await tx.goal.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'goal', row.id, 'CREATE', row.version, row);
        return row;
      }

      const existing = await tx.goal.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.goal.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'goal', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, goalId: string) {
    const goal = await this.prisma.goal.findUnique({ where: { id: goalId } });
    if (!goal) throw new NotFoundException('Goal not found');
    if (goal.userId !== userId) throw new ForbiddenException();
    return goal;
  }

  async update(userId: string, goalId: string, dto: UpdateGoalDto) {
    const existing = await this.ensureOwnership(userId, goalId);
    return this.prisma.$transaction(async (tx) => {
      const wasComplete = existing.currentValue >= existing.targetValue;
      const row = await tx.goal.update({ where: { id: goalId }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'goal', row.id, 'UPDATE', row.version, row);

      // Server-computed major-goal XP, deduped by sourceId — mirrors the client's optimistic
      // award so it survives the next sync pull instead of being overwritten by a stale profile.
      if (!wasComplete && row.currentValue >= row.targetValue) {
        await this.xp.award(tx, userId, XP_REWARDS.majorGoal, `Completed goal: ${row.title}`, 'major-goal', `goal:${row.id}`);
      } else if (wasComplete && row.currentValue < row.targetValue) {
        await this.xp.revoke(tx, userId, `goal:${row.id}`);
      }

      return row;
    });
  }

  async remove(userId: string, goalId: string) {
    const goal = await this.ensureOwnership(userId, goalId);
    if (goal.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.goal.update({ where: { id: goalId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'goal', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
