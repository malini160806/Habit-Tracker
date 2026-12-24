import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import { XpService } from '../common/xp/xp.service.js';
import { XP_REWARDS } from '../common/xp/xp.constants.js';
import type { CreateFocusSessionDto } from './dto/create-focus-session.dto.js';
import type { UpdateFocusSessionDto } from './dto/update-focus-session.dto.js';

@Injectable()
export class FocusService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
    private readonly xp: XpService,
  ) {}

  findAll(userId: string) {
    return this.prisma.focusSession.findMany({
      where: { userId, deletedAt: null },
      orderBy: { startedAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreateFocusSessionDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      if (!id) {
        const row = await tx.focusSession.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'focusSession', row.id, 'CREATE', row.version, row);
        return row;
      }
      const existing = await tx.focusSession.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.focusSession.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'focusSession', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const session = await this.prisma.focusSession.findUnique({ where: { id } });
    if (!session) throw new NotFoundException('Focus session not found');
    if (session.userId !== userId) throw new ForbiddenException();
    return session;
  }

  async update(userId: string, id: string, dto: UpdateFocusSessionDto) {
    const existing = await this.ensureOwnership(userId, id);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.focusSession.update({ where: { id }, data: { ...dto, version: { increment: 1 } } as any });
      if (!existing.completed && row.completed && row.type === 'focus') {
        await this.xp.award(tx, userId, XP_REWARDS.focusSession, 'Completed a focus session', 'focus-session', `focus:${id}`);
      }
      await this.syncChange.recordChange(tx as any, userId, 'focusSession', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const session = await this.ensureOwnership(userId, id);
    if (session.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.focusSession.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'focusSession', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
