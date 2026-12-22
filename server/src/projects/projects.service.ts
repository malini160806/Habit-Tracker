import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateProjectDto } from './dto/create-project.dto.js';
import type { UpdateProjectDto } from './dto/update-project.dto.js';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.project.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(userId: string, dto: CreateProjectDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      if (!id) {
        const row = await tx.project.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'project', row.id, 'CREATE', row.version, row);
        return row;
      }

      const existing = await tx.project.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.project.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'project', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, projectId: string) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) throw new NotFoundException('Project not found');
    if (project.userId !== userId) throw new ForbiddenException();
    return project;
  }

  async update(userId: string, projectId: string, dto: UpdateProjectDto) {
    await this.ensureOwnership(userId, projectId);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.project.update({ where: { id: projectId }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'project', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, projectId: string) {
    const project = await this.ensureOwnership(userId, projectId);
    if (project.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.project.update({ where: { id: projectId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'project', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
