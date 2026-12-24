import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateVisionCardDto } from './dto/create-vision-card.dto.js';
import type { UpdateVisionCardDto } from './dto/update-vision-card.dto.js';

/** Never persist an image card's real content server-side — only the client keeps the
 *  base64 data URL. See SYNC_COVERAGE.md "Attachments" audit. */
function stripImageContent<T extends { type?: string; content?: string }>(data: T): T {
  if (data.type === 'image') return { ...data, content: undefined };
  return data;
}

@Injectable()
export class VisionCardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.visionCard.findMany({ where: { userId, deletedAt: null } });
  }

  async create(userId: string, dto: CreateVisionCardDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, boardId, ...rest } = dto;
      const board = await tx.visionBoard.findUnique({ where: { id: boardId } });
      if (!board || board.userId !== userId) throw new BadRequestException('Unknown board');

      const data = stripImageContent({ ...rest, boardId, userId, version: 1 });
      if (!id) {
        const row = await tx.visionCard.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'visionCard', row.id, 'CREATE', row.version, row);
        return row;
      }
      const existing = await tx.visionCard.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.visionCard.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'visionCard', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const card = await this.prisma.visionCard.findUnique({ where: { id } });
    if (!card) throw new NotFoundException('Vision card not found');
    if (card.userId !== userId) throw new ForbiddenException();
    return card;
  }

  async update(userId: string, id: string, dto: UpdateVisionCardDto) {
    const existing = await this.ensureOwnership(userId, id);
    return this.prisma.$transaction(async (tx) => {
      const data = stripImageContent({ ...dto, type: dto.type ?? existing.type });
      const row = await tx.visionCard.update({ where: { id }, data: { ...data, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'visionCard', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const card = await this.ensureOwnership(userId, id);
    if (card.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.visionCard.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'visionCard', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
