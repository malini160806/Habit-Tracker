import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { XpService } from '../common/xp/xp.service.js';
import { XP_REWARDS } from '../common/xp/xp.constants.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';
import type { BulkImportTasksDto } from './dto/bulk-import-tasks.dto.js';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly xp: XpService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string, scheduledDate?: string) {
    return this.prisma.task.findMany({
      where: { userId, deletedAt: null, ...(scheduledDate ? { scheduledDate } : {}) },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async create(userId: string, dto: CreateTaskDto) {
    return this.prisma.$transaction(async (tx) => {
      const count = await tx.task.count({ where: { userId } });
      const { id, ...rest } = dto;
      const data = { ...rest, userId, sortOrder: dto.sortOrder ?? count, version: 1 };

      if (!id) {
        const row = await tx.task.create({ data });
        await this.syncChange.recordChange(tx as any, userId, 'task', row.id, 'CREATE', row.version, row);
        return row;
      }

      const existing = await tx.task.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.task.create({ data: { ...data, id } });
      await this.syncChange.recordChange(tx as any, userId, 'task', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  /** Idempotent bulk import for guest→account migration. Skips tasks whose id already exists. */
  async importTasks(userId: string, dto: BulkImportTasksDto) {
    let imported = 0;
    let skipped = 0;
    let xpAwarded = 0;
    for (const task of dto.tasks) {
      const before = task.id ? await this.prisma.task.findUnique({ where: { id: task.id } }) : null;
      if (before) {
        skipped++;
        continue;
      }
      const created = await this.create(userId, task);
      imported++;
      if (created.completed) {
        const result = await this.xp.award(this.prisma, userId, XP_REWARDS.task, 'Completed task', 'task', `task:${created.id}`);
        if (result.awarded) xpAwarded += result.amount;
      }
    }
    return { imported, skipped, xpAwarded, total: dto.tasks.length };
  }

  private async ensureOwnership(userId: string, taskId: string) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    if (task.userId !== userId) throw new ForbiddenException();
    return task;
  }

  async update(userId: string, taskId: string, dto: UpdateTaskDto) {
    await this.ensureOwnership(userId, taskId);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.task.update({ where: { id: taskId }, data: { ...dto, version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'task', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, taskId: string) {
    const task = await this.ensureOwnership(userId, taskId);
    if (task.deletedAt) return; // already deleted — idempotent no-op

    await this.prisma.$transaction(async (tx) => {
      const toDelete = await tx.task.findMany({
        where: { OR: [{ id: taskId }, { parentTaskId: taskId }], deletedAt: null },
      });
      for (const row of toDelete) {
        const updated = await tx.task.update({ where: { id: row.id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
        await this.syncChange.recordChange(tx as any, userId, 'task', updated.id, 'DELETE', updated.version, { id: updated.id, deletedAt: updated.deletedAt });
      }
    });
  }

  async toggleCompletion(userId: string, taskId: string) {
    const task = await this.ensureOwnership(userId, taskId);
    const nowDone = !task.completed;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.task.update({
        where: { id: taskId },
        data: { completed: nowDone, completedAt: nowDone ? new Date() : null, version: { increment: 1 } },
      });
      await this.syncChange.recordChange(tx as any, userId, 'task', updated.id, 'UPDATE', updated.version, updated);

      const sourceId = `task:${taskId}`;
      let xpAwarded = 0;
      if (nowDone) {
        const result = await this.xp.award(tx, userId, XP_REWARDS.task, 'Completed task', 'task', sourceId);
        xpAwarded = result.awarded ? result.amount : 0;
      } else {
        await this.xp.revoke(tx, userId, sourceId);
      }

      return { task: updated, xpAwarded };
    });
  }
}
