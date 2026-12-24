import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateJournalEntryDto } from './dto/create-journal-entry.dto.js';
import type { UpdateJournalEntryDto } from './dto/update-journal-entry.dto.js';

@Injectable()
export class JournalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.journalEntry.findMany({
      where: { userId, deletedAt: null },
      orderBy: { date: 'desc' },
    });
  }

  async create(userId: string, dto: CreateJournalEntryDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;

      // One entry per (userId, date) — a second create for the same day converges on
      // whichever row already exists rather than erroring on the unique constraint.
      const byNaturalKey = await tx.journalEntry.findUnique({ where: { userId_date: { userId, date: dto.date } } });
      if (byNaturalKey) return byNaturalKey;

      const data = { ...rest, userId, version: 1 };
      if (!id) {
        const row = await tx.journalEntry.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'journalEntry', row.id, 'CREATE', row.version, row);
        return row;
      }

      const existing = await tx.journalEntry.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.journalEntry.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'journalEntry', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const entry = await this.prisma.journalEntry.findUnique({ where: { id } });
    if (!entry) throw new NotFoundException('Journal entry not found');
    if (entry.userId !== userId) throw new ForbiddenException();
    return entry;
  }

  async update(userId: string, id: string, dto: UpdateJournalEntryDto) {
    await this.ensureOwnership(userId, id);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.journalEntry.update({ where: { id }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'journalEntry', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const entry = await this.ensureOwnership(userId, id);
    if (entry.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.journalEntry.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'journalEntry', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
