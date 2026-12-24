import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreatePlacementApplicationDto } from './dto/create-placement-application.dto.js';
import type { UpdatePlacementApplicationDto } from './dto/update-placement-application.dto.js';

@Injectable()
export class PlacementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.placementApplication.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreatePlacementApplicationDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      if (!id) {
        const row = await tx.placementApplication.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'placementApplication', row.id, 'CREATE', row.version, row);
        return row;
      }
      const existing = await tx.placementApplication.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.placementApplication.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'placementApplication', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const application = await this.prisma.placementApplication.findUnique({ where: { id } });
    if (!application) throw new NotFoundException('Placement application not found');
    if (application.userId !== userId) throw new ForbiddenException();
    return application;
  }

  async update(userId: string, id: string, dto: UpdatePlacementApplicationDto) {
    await this.ensureOwnership(userId, id);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.placementApplication.update({ where: { id }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'placementApplication', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const application = await this.ensureOwnership(userId, id);
    if (application.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.placementApplication.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'placementApplication', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
