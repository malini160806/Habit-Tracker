import { db } from '../db/db'
import { createId } from '../utils/id'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { FinanceTransaction } from '../db/types'

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export type CreateFinanceTransactionInput = Omit<FinanceTransaction, 'id' | 'version'>

export async function createFinanceTransaction(input: CreateFinanceTransactionInput): Promise<FinanceTransaction> {
  const txn: FinanceTransaction = { ...input, id: createId(), version: 1 }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.financeTransactions, db.syncQueue], async () => {
      await db.financeTransactions.add(txn)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'financeTransaction',
        entityId: txn.id,
        operation: 'CREATE',
        payload: txn as unknown as Record<string, unknown>,
      })
    })
    requestSync('finance-create')
  } else {
    await db.financeTransactions.add(txn)
  }
  return txn
}

export async function deleteFinanceTransaction(id: string): Promise<void> {
  const existing = await db.financeTransactions.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.financeTransactions, db.syncQueue], async () => {
      await db.financeTransactions.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'financeTransaction',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('finance-delete')
  } else {
    await db.financeTransactions.delete(id)
  }
}
