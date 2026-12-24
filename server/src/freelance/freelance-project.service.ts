import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateFreelanceProjectDto } from './dto/create-freelance-project.dto.js';
import type { UpdateFreelanceProjectDto } from './dto/update-freelance-project.dto.js';

@Injectable()
export class FreelanceProjectService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.freelanceProject.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreateFreelanceProjectDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, clientId, ...rest } = dto;
      const client = await tx.freelanceClient.findUnique({ where: { id: clientId } });
      if (!client || client.userId !== userId) throw new BadRequestException('Unknown client');

      const data = { ...rest, clientId, userId, version: 1 };
      if (!id) {
        const row = await tx.freelanceProject.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'freelanceProject', row.id, 'CREATE', row.version, row);
        return row;
      }
      const existing = await tx.freelanceProject.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.freelanceProject.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'freelanceProject', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const project = await this.prisma.freelanceProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('Freelance project not found');
    if (project.userId !== userId) throw new ForbiddenException();
    return project;
  }

  async update(userId: string, id: string, dto: UpdateFreelanceProjectDto) {
    await this.ensureOwnership(userId, id);
    if (dto.clientId) {
      const client = await this.prisma.freelanceClient.findUnique({ where: { id: dto.clientId } });
      if (!client || client.userId !== userId) throw new BadRequestException('Unknown client');
    }
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.freelanceProject.update({ where: { id }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'freelanceProject', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const project = await this.ensureOwnership(userId, id);
    if (project.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.freelanceProject.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'freelanceProject', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
