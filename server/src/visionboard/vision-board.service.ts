import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateVisionBoardDto } from './dto/create-vision-board.dto.js';
import type { UpdateVisionBoardDto } from './dto/update-vision-board.dto.js';

@Injectable()
export class VisionBoardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.visionBoard.findMany({ where: { userId, deletedAt: null }, orderBy: { createdAt: 'asc' } });
  }

  async create(userId: string, dto: CreateVisionBoardDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      if (!id) {
        const row = await tx.visionBoard.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'visionBoard', row.id, 'CREATE', row.version, row);
        return row;
      }
      const existing = await tx.visionBoard.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.visionBoard.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'visionBoard', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const board = await this.prisma.visionBoard.findUnique({ where: { id } });
    if (!board) throw new NotFoundException('Vision board not found');
    if (board.userId !== userId) throw new ForbiddenException();
    return board;
  }

  async update(userId: string, id: string, dto: UpdateVisionBoardDto) {
    await this.ensureOwnership(userId, id);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.visionBoard.update({ where: { id }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'visionBoard', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const board = await this.ensureOwnership(userId, id);
    if (board.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.visionBoard.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'visionBoard', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
