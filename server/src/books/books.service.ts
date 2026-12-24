import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import { XpService } from '../common/xp/xp.service.js';
import { XP_REWARDS } from '../common/xp/xp.constants.js';
import type { CreateBookDto } from './dto/create-book.dto.js';
import type { UpdateBookDto } from './dto/update-book.dto.js';

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

@Injectable()
export class BooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
    private readonly xp: XpService,
  ) {}

  findAll(userId: string) {
    return this.prisma.book.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreateBookDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      if (!id) {
        const row = await tx.book.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'book', row.id, 'CREATE', row.version, row);
        return row;
      }

      const existing = await tx.book.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.book.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'book', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const book = await this.prisma.book.findUnique({ where: { id } });
    if (!book) throw new NotFoundException('Book not found');
    if (book.userId !== userId) throw new ForbiddenException();
    return book;
  }

  async update(userId: string, id: string, dto: UpdateBookDto) {
    const existing = await this.ensureOwnership(userId, id);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.book.update({ where: { id }, data: { ...dto, version: { increment: 1 } } as any });
      // Reading-target XP: once per calendar day, the first increase in pagesRead crosses it —
      // deduped by sourceId so re-syncing the same progress never double-awards.
      if (row.pagesRead > existing.pagesRead) {
        await this.xp.award(tx, userId, XP_REWARDS.readingTarget, 'Reached reading target', 'reading-target', `reading:${userId}:${todayKey()}`);
      }
      await this.syncChange.recordChange(tx as any, userId, 'book', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const book = await this.ensureOwnership(userId, id);
    if (book.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.book.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'book', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
