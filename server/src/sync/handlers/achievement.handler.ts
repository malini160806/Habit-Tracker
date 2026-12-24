import type { ApplyResult, SyncEntityHandler, SyncTx } from '../interfaces/sync.interfaces.js';

/** Pull-only: achievements are unlocked exclusively by AchievementsService.evaluateAndUnlock
 *  (called from inside the sync push transaction after any accepted mutation — see
 *  sync.service.ts), never by a client-pushed mutation. Any push naming this entityType is
 *  rejected outright rather than silently accepted, so a buggy or malicious client can
 *  never forge an unlock. */
export const achievementHandler: SyncEntityHandler = {
  entityType: 'achievement',

  async validate() {
    return {};
  },

  async apply(_tx: SyncTx, _userId, entityId): Promise<ApplyResult> {
    return { ok: false, conflict: false, entityId, reason: 'achievements_are_server_authoritative' };
  },

  async listForBootstrap(tx: SyncTx, userId, skip, take) {
    const [rows, total] = await Promise.all([
      tx.achievement.findMany({ where: { userId }, orderBy: { unlockedAt: 'asc' }, skip, take }),
      tx.achievement.count({ where: { userId } }),
    ]);
    return { rows, total };
  },
};
