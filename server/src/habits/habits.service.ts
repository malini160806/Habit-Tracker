import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { XpService } from '../common/xp/xp.service.js';
import { XP_REWARDS } from '../common/xp/xp.constants.js';
import type { CreateHabitDto } from './dto/create-habit.dto.js';
import type { UpdateHabitDto } from './dto/update-habit.dto.js';
import type { ToggleCompletionDto } from './dto/toggle-completion.dto.js';
import type { BulkImportHabitsDto, BulkImportCompletionsDto } from './dto/bulk-import.dto.js';
import { isHabitDueOn } from './habits.utils.js';

@Injectable()
export class HabitsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly xp: XpService,
  ) {}

  findAll(userId: string, includeArchived = false) {
    return this.prisma.habit.findMany({
      where: { userId, ...(includeArchived ? {} : { archived: false }) },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async create(userId: string, dto: CreateHabitDto) {
    const count = await this.prisma.habit.count({ where: { userId } });
    const { id, ...rest } = dto;
    const data = { ...rest, userId, sortOrder: dto.sortOrder ?? count };

    if (!id) return this.prisma.habit.create({ data });

    // Client-supplied id: upsert so re-sending the same payload (a retry, or a
    // repeated migration attempt) is a safe no-op instead of a duplicate row.
    const existing = await this.prisma.habit.findUnique({ where: { id } });
    if (existing) {
      if (existing.userId !== userId) throw new ForbiddenException('id already in use');
      return existing;
    }
    return this.prisma.habit.create({ data: { ...data, id } });
  }

  /** Idempotent bulk import for guest→account migration. Skips habits whose id already exists. */
  async importHabits(userId: string, dto: BulkImportHabitsDto) {
    let imported = 0;
    let skipped = 0;
    for (const habit of dto.habits) {
      const before = habit.id ? await this.prisma.habit.findUnique({ where: { id: habit.id } }) : null;
      if (before) {
        skipped++;
        continue;
      }
      await this.create(userId, habit);
      imported++;
    }
    return { imported, skipped, total: dto.habits.length };
  }

  /**
   * Idempotent bulk import of historical completions, reconstructing server-side XP via the
   * same sourceId-deduped xp.award() path the live toggle uses — safe to re-run on retry.
   */
  async importCompletions(userId: string, dto: BulkImportCompletionsDto) {
    let imported = 0;
    let skipped = 0;
    let xpAwarded = 0;
    for (const c of dto.completions) {
      const habit = await this.prisma.habit.findUnique({ where: { id: c.habitId } });
      if (!habit || habit.userId !== userId) {
        skipped++;
        continue;
      }
      const existing = await this.prisma.habitCompletion.findUnique({
        where: { habitId_date: { habitId: c.habitId, date: c.date } },
      });
      if (existing) {
        skipped++;
        continue;
      }
      await this.prisma.habitCompletion.create({
        data: {
          userId,
          habitId: c.habitId,
          date: c.date,
          value: c.value,
          completedAt: new Date(c.completedAt),
          xpAwarded: c.xpAwarded,
        },
      });
      const result = await this.xp.award(
        userId,
        c.xpAwarded,
        c.reason ?? `Completed habit: ${habit.name}`,
        'habit',
        `habit:${c.habitId}:${c.date}`,
      );
      if (result.awarded) xpAwarded += result.amount;
      imported++;
    }
    return { imported, skipped, xpAwarded, total: dto.completions.length };
  }

  private async ensureOwnership(userId: string, habitId: string) {
    const habit = await this.prisma.habit.findUnique({ where: { id: habitId } });
    if (!habit) throw new NotFoundException('Habit not found');
    if (habit.userId !== userId) throw new ForbiddenException();
    return habit;
  }

  async update(userId: string, habitId: string, dto: UpdateHabitDto) {
    await this.ensureOwnership(userId, habitId);
    return this.prisma.habit.update({ where: { id: habitId }, data: dto });
  }

  async remove(userId: string, habitId: string) {
    await this.ensureOwnership(userId, habitId);
    await this.prisma.habit.delete({ where: { id: habitId } });
  }

  async toggleCompletion(userId: string, habitId: string, dto: ToggleCompletionDto) {
    const habit = await this.ensureOwnership(userId, habitId);
    const existing = await this.prisma.habitCompletion.findUnique({
      where: { habitId_date: { habitId, date: dto.date } },
    });

    if (existing) {
      await this.prisma.habitCompletion.delete({ where: { id: existing.id } });
      await this.xp.revoke(userId, `habit:${habitId}:${dto.date}`);
      // Un-completing a habit can never leave "all habits complete" true, so claw back that bonus too.
      await this.xp.revoke(userId, `all-habits:${userId}:${dto.date}`);
      return { completed: false, xpAwarded: 0, allHabitsBonus: 0 };
    }

    const value = habit.targetType === 'boolean' ? 1 : (dto.value ?? 1);
    await this.prisma.habitCompletion.create({
      data: { userId, habitId, date: dto.date, value, xpAwarded: XP_REWARDS.habit },
    });

    const result = await this.xp.award(userId, XP_REWARDS.habit, `Completed habit: ${habit.name}`, 'habit', `habit:${habitId}:${dto.date}`);
    const allHabitsBonus = await this.maybeAwardAllHabitsBonus(userId, dto.date);

    return { completed: true, xpAwarded: result.awarded ? result.amount : 0, allHabitsBonus };
  }

  private async maybeAwardAllHabitsBonus(userId: string, date: string): Promise<number> {
    const habits = await this.prisma.habit.findMany({ where: { userId, archived: false } });
    const due = habits.filter((h) => isHabitDueOn(h, new Date(`${date}T12:00:00`)));
    if (due.length === 0) return 0;

    const completions = await this.prisma.habitCompletion.findMany({ where: { userId, date } });
    const completedIds = new Set(completions.map((c) => c.habitId));
    const allDone = due.every((h) => completedIds.has(h.id));
    if (!allDone) return 0;

    const result = await this.xp.award(userId, XP_REWARDS.allDailyHabits, 'All daily habits complete', 'all-habits-bonus', `all-habits:${userId}:${date}`);
    return result.awarded ? result.amount : 0;
  }

  completionsForRange(userId: string, from: string, to: string) {
    return this.prisma.habitCompletion.findMany({
      where: { userId, date: { gte: from, lte: to } },
    });
  }
}
