import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncChangeService } from '../sync/sync-change.service.js';
import type { CreateFinanceTransactionDto } from './dto/create-finance-transaction.dto.js';
import type { UpdateFinanceTransactionDto } from './dto/update-finance-transaction.dto.js';

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
  ) {}

  findAll(userId: string) {
    return this.prisma.financeTransaction.findMany({
      where: { userId, deletedAt: null },
      orderBy: { date: 'desc' },
    });
  }

  /** Transactions are never deduped by anything but their exact client-generated id —
   *  two genuinely separate expenses can share the same amount/category/date, so no
   *  natural-key convergence is applied here (unlike journal/sleep/wellness logs). This
   *  is the "never auto-merge, never dedupe by guess" requirement for money. */
  async create(userId: string, dto: CreateFinanceTransactionDto) {
    return this.prisma.$transaction(async (tx) => {
      const { id, ...rest } = dto;
      const data = { ...rest, userId, version: 1 };

      if (!id) {
        const row = await tx.financeTransaction.create({ data: data as any });
        await this.syncChange.recordChange(tx as any, userId, 'financeTransaction', row.id, 'CREATE', row.version, row);
        return row;
      }
      const existing = await tx.financeTransaction.findUnique({ where: { id } });
      if (existing) {
        if (existing.userId !== userId) throw new ForbiddenException('id already in use');
        return existing; // idempotent replay by exact id — not a dedup heuristic
      }
      const row = await tx.financeTransaction.create({ data: { ...data, id } as any });
      await this.syncChange.recordChange(tx as any, userId, 'financeTransaction', row.id, 'CREATE', row.version, row);
      return row;
    });
  }

  private async ensureOwnership(userId: string, id: string) {
    const txn = await this.prisma.financeTransaction.findUnique({ where: { id } });
    if (!txn) throw new NotFoundException('Transaction not found');
    if (txn.userId !== userId) throw new ForbiddenException();
    return txn;
  }

  async update(userId: string, id: string, dto: UpdateFinanceTransactionDto) {
    await this.ensureOwnership(userId, id);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.financeTransaction.update({ where: { id }, data: { ...dto, version: { increment: 1 } } as any });
      await this.syncChange.recordChange(tx as any, userId, 'financeTransaction', row.id, 'UPDATE', row.version, row);
      return row;
    });
  }

  async remove(userId: string, id: string) {
    const txn = await this.ensureOwnership(userId, id);
    if (txn.deletedAt) return;
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.financeTransaction.update({ where: { id }, data: { deletedAt: new Date(), version: { increment: 1 } } });
      await this.syncChange.recordChange(tx as any, userId, 'financeTransaction', row.id, 'DELETE', row.version, { id: row.id, deletedAt: row.deletedAt });
    });
  }
}
