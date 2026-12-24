import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateDsaProblemDto } from './dto/create-dsa-problem.dto.js';
import type { UpdateDsaProblemDto } from './dto/update-dsa-problem.dto.js';

@Injectable()
export class DsaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.dsaProblem.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreateDsaProblemDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      if (!id) {
        const row = await tx.dsaProblem.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'dsaProblem', row.id, 'CREATE', row.version, row);
        return row;
      }
      const existing = await tx.dsaProblem.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.dsaProblem.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'dsaProblem', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const problem = await this.prisma.dsaProblem.findUnique({ where: { id } });
    if (!problem) throw new NotFoundException('DSA problem not found');
    if (problem.userId !== userId) throw new ForbiddenException();
    return problem;
  }

  async update(userId: string, id: string, dto: UpdateDsaProblemDto) {
    await this.ensureOwnership(userId, id);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.dsaProblem.update({ where: { id }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'dsaProblem', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const problem = await this.ensureOwnership(userId, id);
    if (problem.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.dsaProblem.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'dsaProblem', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
