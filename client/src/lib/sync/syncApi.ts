import { api } from '@/lib/api/client'
import type { SyncEntityType, SyncOperation } from '@/lib/db/types'

export interface PushMutation {
  mutationId: string
  entityType: SyncEntityType
  entityId: string
  operation: SyncOperation
  baseVersion?: number
  payload?: Record<string, unknown>
}

export interface PushResponse {
  accepted: { mutationId: string; entityId: string; version: number; seq: number }[]
  conflicts: { mutationId: string; entityId: string; serverVersion: number; serverData: Record<string, unknown> | null; reason: string }[]
  rejected: { mutationId: string; entityId: string; reason: string }[]
  serverTime: string
}

export interface PullResponse {
  changes: {
    id: string
    seq: number
    entityType: SyncEntityType
    entityId: string
    operation: SyncOperation
    version: number
    payload: Record<string, unknown> | null
    createdAt: string
  }[]
  nextCursor: number
  hasMore: boolean
  serverTime: string
}

export interface BootstrapResponse {
  entityType: SyncEntityType
  rows: Record<string, unknown>[]
  total: number
  skip: number
  nextSkip: number
  nextEntityType: SyncEntityType | null
  done: boolean
  cursor: number
  allEntityTypes: SyncEntityType[]
  serverTime: string
}

export interface StatusResponse {
  serverSeq: number
  bootstrapRequired: boolean
  devices: { deviceId: string; lastSeenAt: string }[]
  pendingConflicts: number
  protocolVersion: number
  serverTime: string
}

// All /sync/* calls are genuinely safe to retry blindly on a transient network blip:
// push is deduped server-side by mutationId, pull/bootstrap/status are pure reads
// (bootstrap only mutates the lightweight device-registry row, not business data).
export function push(deviceId: string, mutations: PushMutation[]): Promise<PushResponse> {
  return api.post<PushResponse>('/sync/push', { deviceId, mutations }, { idempotent: true })
}

export function pull(cursor: number, limit = 200): Promise<PullResponse> {
  return api.get<PullResponse>(`/sync/pull?cursor=${cursor}&limit=${limit}`, { idempotent: true })
}

export function bootstrap(
  deviceId: string,
  entityType: SyncEntityType | undefined,
  skip: number,
  take = 200,
  cursorHint?: number,
): Promise<BootstrapResponse> {
  const params = new URLSearchParams({ skip: String(skip), take: String(take) })
  if (entityType) params.set('entityType', entityType)
  if (cursorHint !== undefined) params.set('cursor', String(cursorHint))
  return api.post<BootstrapResponse>(`/sync/bootstrap?${params}`, { deviceId }, { idempotent: true })
}

export function status(): Promise<StatusResponse> {
  return api.get<StatusResponse>('/sync/status', { idempotent: true })
}
