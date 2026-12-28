import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateCalendarNoteDto } from './dto/create-calendar-note.dto.js';
import type { UpdateCalendarNoteDto } from './dto/update-calendar-note.dto.js';

@Injectable()
export class CalendarNotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string, from?: string, to?: string) {
    return this.prisma.calendarNote.findMany({
      where: {
        userId,
        deletedAt: null,
        ...(from && to ? { date: { gte: from, lte: to } } : {}),
      },
      orderBy: { date: 'asc' },
    });
  }

  async create(userId: string, dto: CreateCalendarNoteDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      if (!id) {
        const row = await tx.calendarNote.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'calendarNote', row.id, 'CREATE', row.version, row);
        return row;
      }

      const existing = await tx.calendarNote.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing;
      }
      const row = await tx.calendarNote.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'calendarNote', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, noteId: string) {
    const note = await this.prisma.calendarNote.findUnique({ where: { id: noteId } });
    if (!note) throw new NotFoundException('Calendar note not found');
    if (note.userId !== userId) throw new ForbiddenException();
    return note;
  }

  async update(userId: string, noteId: string, dto: UpdateCalendarNoteDto) {
    await this.ensureOwnership(userId, noteId);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.calendarNote.update({ where: { id: noteId }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'calendarNote', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, noteId: string) {
    const note = await this.ensureOwnership(userId, noteId);
    if (note.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.calendarNote.update({ where: { id: noteId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'calendarNote', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
