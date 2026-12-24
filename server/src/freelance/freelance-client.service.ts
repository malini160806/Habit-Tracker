import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateFreelanceClientDto } from './dto/create-freelance-client.dto.js';
import type { UpdateFreelanceClientDto } from './dto/update-freelance-client.dto.js';

@Injectable()
export class FreelanceClientService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.freelanceClient.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreateFreelanceClientDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      if (!id) {
        const row = await tx.freelanceClient.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'freelanceClient', row.id, 'CREATE', row.version, row);
        return row;
      }
      const existing = await tx.freelanceClient.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.freelanceClient.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'freelanceClient', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const client = await this.prisma.freelanceClient.findUnique({ where: { id } });
    if (!client) throw new NotFoundException('Freelance client not found');
    if (client.userId !== userId) throw new ForbiddenException();
    return client;
  }

  async update(userId: string, id: string, dto: UpdateFreelanceClientDto) {
    await this.ensureOwnership(userId, id);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.freelanceClient.update({ where: { id }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'freelanceClient', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const client = await this.ensureOwnership(userId, id);
    if (client.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.freelanceClient.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'freelanceClient', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
