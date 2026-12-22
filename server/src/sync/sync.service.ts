import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { XpService } from '../common/xp/xp.service.js';
import { habitHandler } from './handlers/habit.handler.js';
import { createTaskHandler } from './handlers/task.handler.js';
import { createHabitCompletionHandler } from './handlers/habit-completion.handler.js';
import { createGoalHandler } from './handlers/goal.handler.js';
import { projectHandler } from './handlers/project.handler.js';
import { SyncChangeService } from './sync-change.service.js';
import type { SyncEntityHandler } from './interfaces/sync.interfaces.js';
import type { PushMutationDto, PushRequestDto } from './dto/push.dto.js';

export interface AcceptedResult {
  mutationId: string;
  entityId: string;
  version: number;
  seq: number;
}
export interface ConflictResult {
  mutationId: string;
  entityId: string;
  serverVersion: number;
  serverData: unknown;
  reason: string;
}
export interface RejectedResult {
  mutationId: string;
  entityId: string;
  reason: string;
}

const SYNC_PROTOCOL_VERSION = 1;

@Injectable()
export class SyncService {
  private readonly handlers: Record<string, SyncEntityHandler>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly syncChange: SyncChangeService,
    xp: XpService,
  ) {
    this.handlers = {
      habit: habitHandler,
      task: createTaskHandler(xp),
      habitCompletion: createHabitCompletionHandler(xp),
      goal: createGoalHandler(xp),
      project: projectHandler,
    };
  }

  private async touchDevice(userId: string, deviceId: string): Promise<void> {
    await this.prisma.syncDevice.upsert({
      where: { id: deviceId },
      create: { id: deviceId, userId, lastSeenAt: new Date() },
      update: { lastSeenAt: new Date(), userId },
    });
  }

  async push(userId: string, dto: PushRequestDto) {
    await this.touchDevice(userId, dto.deviceId);

    const accepted: AcceptedResult[] = [];
    const conflicts: ConflictResult[] = [];
    const rejected: RejectedResult[] = [];

    // Mutations are applied sequentially (not in parallel) so a later mutation in the
    // same batch that depends on an earlier one (e.g. a completion for a habit created
    // earlier in this same batch) always sees it already committed.
    for (const m of dto.mutations) {
      const outcome = await this.applyOneMutation(userId, m);
      if (outcome.kind === 'accepted') accepted.push(outcome.value);
      else if (outcome.kind === 'conflict') conflicts.push(outcome.value);
      else rejected.push(outcome.value);
    }

    return { accepted, conflicts, rejected, serverTime: new Date().toISOString() };
  }

  private async applyOneMutation(
    userId: string,
    m: PushMutationDto,
  ): Promise<
    | { kind: 'accepted'; value: AcceptedResult }
    | { kind: 'conflict'; value: ConflictResult }
    | { kind: 'rejected'; value: RejectedResult }
  > {
    return this.prisma.$transaction(async (tx) => {
      // Idempotent replay: a mutation already processed (client retried after a dropped
      // response, e.g.) returns its stored result verbatim instead of re-executing.
      const already = await tx.syncMutationLog.findUnique({ where: { mutationId: m.mutationId } });
      if (already) {
        const snap = already.resultSnapshot as Record<string, unknown>;
        if (already.status === 'APPLIED') return { kind: 'accepted', value: { mutationId: m.mutationId, ...(snap as any) } };
        if (already.status === 'CONFLICT') return { kind: 'conflict', value: { mutationId: m.mutationId, entityId: m.entityId, ...(snap as any) } };
        return { kind: 'rejected', value: { mutationId: m.mutationId, entityId: m.entityId, reason: (snap as any)?.reason ?? 'rejected' } };
      }

      const handler = this.handlers[m.entityType];
      if (!handler) throw new BadRequestException(`Unknown sync entityType "${m.entityType}"`);

      let data: Record<string, unknown>;
      try {
        data = await handler.validate(m.payload, m.operation);
      } catch (err) {
        const reason = err instanceof Error ? err.message : 'invalid_payload';
        await tx.syncMutationLog.create({
          data: { mutationId: m.mutationId, userId, entityType: m.entityType, entityId: m.entityId, status: 'REJECTED', resultSnapshot: { reason } },
        });
        return { kind: 'rejected', value: { mutationId: m.mutationId, entityId: m.entityId, reason } };
      }

      const applied = await handler.apply(tx as any, userId, m.entityId, m.operation, data, m.baseVersion);

      if (!applied.ok && applied.conflict) {
        const value: ConflictResult = {
          mutationId: m.mutationId,
          entityId: applied.entityId,
          serverVersion: applied.serverVersion,
          serverData: applied.serverData,
          reason: applied.reason,
        };
        await tx.syncMutationLog.create({
          data: { mutationId: m.mutationId, userId, entityType: m.entityType, entityId: applied.entityId, status: 'CONFLICT', resultSnapshot: value as any },
        });
        return { kind: 'conflict', value };
      }

      if (!applied.ok && !applied.conflict) {
        const value: RejectedResult = { mutationId: m.mutationId, entityId: applied.entityId, reason: applied.reason };
        await tx.syncMutationLog.create({
          data: { mutationId: m.mutationId, userId, entityType: m.entityType, entityId: applied.entityId, status: 'REJECTED', resultSnapshot: value as any },
        });
        return { kind: 'rejected', value };
      }

      // Applied successfully — assign the next transactionally-serialized seq for this
      // user (see SYNC_ARCHITECTURE.md for why this is safe against out-of-order commits)
      // and append the change-log row, all inside this same transaction.
      const seq = await this.syncChange.recordChange(
        tx as any,
        userId,
        m.entityType,
        applied.entityId,
        m.operation,
        applied.version,
        applied.snapshot,
      );

      const value: AcceptedResult = { mutationId: m.mutationId, entityId: applied.entityId, version: applied.version, seq };
      await tx.syncMutationLog.create({
        data: { mutationId: m.mutationId, userId, entityType: m.entityType, entityId: applied.entityId, status: 'APPLIED', resultSnapshot: value as any },
      });
      return { kind: 'accepted', value };
    });
  }

  async pull(userId: string, cursor: number, limit: number) {
    const changes = await this.prisma.syncChange.findMany({
      where: { userId, seq: { gt: cursor } },
      orderBy: { seq: 'asc' },
      take: limit,
    });
    const nextCursor = changes.length ? changes[changes.length - 1].seq : cursor;
    return {
      changes,
      nextCursor,
      hasMore: changes.length === limit,
      serverTime: new Date().toISOString(),
    };
  }

  async bootstrap(userId: string, deviceId: string, entityType: string | undefined, skip: number, take: number, cursorHint: number | undefined) {
    await this.touchDevice(userId, deviceId);

    // Capture the snapshot boundary ONCE per bootstrap session — the client must pass the
    // first response's cursor back on subsequent resumed/paginated calls (cursorHint).
    // See SYNC_ARCHITECTURE.md "Bootstrap" for why re-reading it on every page would be unsafe.
    const cursor = cursorHint ?? (await this.prisma.syncCounter.upsert({ where: { userId }, create: { userId, value: 0 }, update: {} })).value;

    const allTypes = Object.keys(this.handlers);
    const targetType = entityType ?? allTypes[0];
    const handler = this.handlers[targetType];
    if (!handler) throw new BadRequestException(`Unknown sync entityType "${targetType}"`);

    const { rows, total } = await handler.listForBootstrap(this.prisma as any, userId, skip, take);
    const nextSkip = skip + rows.length;
    const typeIndex = allTypes.indexOf(targetType);
    const isLastPageOfType = nextSkip >= total;
    const nextEntityType = isLastPageOfType ? allTypes[typeIndex + 1] : targetType;
    const done = isLastPageOfType && typeIndex === allTypes.length - 1;

    return {
      entityType: targetType,
      rows,
      total,
      skip,
      nextSkip: isLastPageOfType ? 0 : nextSkip,
      nextEntityType: done ? null : nextEntityType,
      done,
      cursor,
      allEntityTypes: allTypes,
      serverTime: new Date().toISOString(),
    };
  }

  async status(userId: string) {
    const [counter, devices, pendingConflicts] = await Promise.all([
      this.prisma.syncCounter.findUnique({ where: { userId } }),
      this.prisma.syncDevice.findMany({ where: { userId }, orderBy: { lastSeenAt: 'desc' }, take: 10 }),
      this.prisma.syncMutationLog.count({ where: { userId, status: 'CONFLICT' } }),
    ]);
    return {
      serverSeq: counter?.value ?? 0,
      bootstrapRequired: !counter,
      devices: devices.map((d) => ({ deviceId: d.id, lastSeenAt: d.lastSeenAt })),
      pendingConflicts,
      protocolVersion: SYNC_PROTOCOL_VERSION,
      serverTime: new Date().toISOString(),
    };
  }
}
