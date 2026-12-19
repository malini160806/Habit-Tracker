import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { XpService } from '../common/xp/xp.service.js';
import { XP_REWARDS } from '../common/xp/xp.constants.js';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly xp: XpService,
  ) {}

  findAll(userId: string, scheduledDate?: string) {
    return this.prisma.task.findMany({
      where: { userId, ...(scheduledDate ? { scheduledDate } : {}) },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async create(userId: string, dto: CreateTaskDto) {
    const count = await this.prisma.task.count({ where: { userId } });
    return this.prisma.task.create({ data: { ...dto, userId, sortOrder: dto.sortOrder ?? count } });
  }

  private async ensureOwnership(userId: string, taskId: string) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    if (task.userId !== userId) throw new ForbiddenException();
    return task;
  }

  async update(userId: string, taskId: string, dto: UpdateTaskDto) {
    await this.ensureOwnership(userId, taskId);
    return this.prisma.task.update({ where: { id: taskId }, data: dto });
  }

  async remove(userId: string, taskId: string) {
    await this.ensureOwnership(userId, taskId);
    await this.prisma.task.deleteMany({ where: { OR: [{ id: taskId }, { parentTaskId: taskId }] } });
  }

  async toggleCompletion(userId: string, taskId: string) {
    const task = await this.ensureOwnership(userId, taskId);
    const nowDone = !task.completed;

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: { completed: nowDone, completedAt: nowDone ? new Date() : null },
    });

    const sourceId = `task:${taskId}`;
    let xpAwarded = 0;
    if (nowDone) {
      const result = await this.xp.award(userId, XP_REWARDS.task, 'Completed task', 'task', sourceId);
      xpAwarded = result.awarded ? result.amount : 0;
    } else {
      await this.xp.revoke(userId, sourceId);
    }

    return { task: updated, xpAwarded };
  }
}
