import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateVocabWordDto } from './dto/create-vocab-word.dto.js';
import type { UpdateVocabWordDto } from './dto/update-vocab-word.dto.js';

@Injectable()
export class VocabService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.vocabWord.findMany({
      where: { userId, deletedAt: null },
      orderBy: { learnedAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreateVocabWordDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      if (!id) {
        const row = await tx.vocabWord.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'vocabWord', row.id, 'CREATE', row.version, row);
        return row;
      }

      const existing = await tx.vocabWord.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.vocabWord.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'vocabWord', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const word = await this.prisma.vocabWord.findUnique({ where: { id } });
    if (!word) throw new NotFoundException('Vocab word not found');
    if (word.userId !== userId) throw new ForbiddenException();
    return word;
  }

  async update(userId: string, id: string, dto: UpdateVocabWordDto) {
    await this.ensureOwnership(userId, id);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.vocabWord.update({ where: { id }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'vocabWord', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const word = await this.ensureOwnership(userId, id);
    if (word.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.vocabWord.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'vocabWord', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
