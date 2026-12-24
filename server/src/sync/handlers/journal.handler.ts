import { CreateJournalEntryDto } from '../../journal/dto/create-journal-entry.dto.js';
import { UpdateJournalEntryDto } from '../../journal/dto/update-journal-entry.dto.js';
import { XpService } from '../../common/xp/xp.service.js';
import { XP_REWARDS } from '../../common/xp/xp.constants.js';
import { validateWithDto } from '../utils/validate-dto.js';
import type { ApplyResult, SyncEntityHandler, SyncOperation, SyncTx } from '../interfaces/sync.interfaces.js';

interface JournalLike {
  oneLineMemory?: string | null;
  reflection?: string | null;
  freeWriting?: string | null;
  gratitude?: string[];
  goodThings?: string[];
  prompts?: unknown;
}

/** Mirrors the client's `hasSubstantiveContent` (journalActions.ts) so the daily-journal XP
 *  reward is awarded exactly once per day regardless of which device crosses the threshold. */
function hasSubstantiveContent(e: JournalLike): boolean {
  const prompts = e.prompts && typeof e.prompts === 'object' ? (e.prompts as Record<string, unknown>) : {};
  return !!(
    e.oneLineMemory?.trim() ||
    e.reflection?.trim() ||
    e.freeWriting?.trim() ||
    (e.gratitude?.length ?? 0) > 0 ||
    (e.goodThings?.length ?? 0) > 0 ||
    Object.values(prompts).some((v) => typeof v === 'string' && v.trim())
  );
}

async function syncJournalXp(tx: SyncTx, xp: XpService, userId: string, date: string, wasSubstantive: boolean, nowSubstantive: boolean) {
  if (!wasSubstantive && nowSubstantive) {
    await xp.award(tx, userId, XP_REWARDS.dailyJournal, 'Daily journal entry', 'journal', `journal:${userId}:${date}`);
  } else if (wasSubstantive && !nowSubstantive) {
    await xp.revoke(tx, userId, `journal:${userId}:${date}`);
  }
}

export function createJournalHandler(xp: XpService): SyncEntityHandler {
  return {
    entityType: 'journalEntry',

    async validate(payload, operation) {
      if (operation === 'DELETE') return {};
      const DtoClass = operation === 'UPDATE' ? UpdateJournalEntryDto : CreateJournalEntryDto;
      const dto = await validateWithDto(payload, DtoClass);
      const { id: _id, ...rest } = dto as Record<string, unknown>;
      return rest;
    },

    async apply(tx: SyncTx, userId, entityId, operation: SyncOperation, data, baseVersion): Promise<ApplyResult> {
      const existing = await tx.journalEntry.findUnique({ where: { id: entityId } });

      if (existing && existing.userId !== userId) {
        return { ok: false, conflict: false, entityId, reason: 'not_found' };
      }

      if (operation === 'CREATE') {
        if (existing) {
          return { ok: true, entityId, version: existing.version, snapshot: existing };
        }
        const { date } = data as { date: string };
        // Natural dedup key is (userId, date) — converge on whichever device's entry for
        // this day committed first rather than violating the unique constraint.
        const byNaturalKey = await tx.journalEntry.findUnique({ where: { userId_date: { userId, date } } });
        if (byNaturalKey) {
          return { ok: true, entityId: byNaturalKey.id, version: byNaturalKey.version, snapshot: byNaturalKey };
        }
        const row = await tx.journalEntry.create({ data: { ...(data as any), id: entityId, userId, version: 1 } });
        if (hasSubstantiveContent(row)) {
          await syncJournalXp(tx, xp, userId, row.date, false, true);
        }
        return { ok: true, entityId, version: row.version, snapshot: row };
      }

      if (!existing) return { ok: false, conflict: false, entityId, reason: 'not_found' };
      if (existing.deletedAt) return { ok: false, conflict: false, entityId, reason: 'deleted' };

      if (operation === 'UPDATE' || operation === 'DELETE') {
        if (baseVersion !== undefined && baseVersion !== existing.version) {
          return { ok: false, conflict: true, entityId, serverVersion: existing.version, serverData: existing, reason: 'version_mismatch' };
        }
      }

      if (operation === 'DELETE') {
        const wasSubstantive = hasSubstantiveContent(existing);
        if (wasSubstantive) await xp.revoke(tx, userId, `journal:${userId}:${existing.date}`);
        const row = await tx.journalEntry.update({ where: { id: entityId }, data: { deletedAt: new Date(), version: { increment: 1 } } });
        return { ok: true, entityId, version: row.version, snapshot: { id: row.id, deletedAt: row.deletedAt } };
      }

      // UPDATE / UPSERT
      const wasSubstantive = hasSubstantiveContent(existing);
      const row = await tx.journalEntry.update({ where: { id: entityId }, data: { ...(data as any), version: { increment: 1 } } });
      const nowSubstantive = hasSubstantiveContent(row);
      if (wasSubstantive !== nowSubstantive) {
        await syncJournalXp(tx, xp, userId, row.date, wasSubstantive, nowSubstantive);
      }
      return { ok: true, entityId, version: row.version, snapshot: row };
    },

    async listForBootstrap(tx: SyncTx, userId, skip, take) {
      const [rows, total] = await Promise.all([
        tx.journalEntry.findMany({ where: { userId, deletedAt: null }, orderBy: { date: 'asc' }, skip, take }),
        tx.journalEntry.count({ where: { userId, deletedAt: null } }),
      ]);
      return { rows, total };
    },
  };
}
