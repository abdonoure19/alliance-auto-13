import type { AdminVehicleInput } from '@/lib/data/adminVehicles'
import type { LeadStatus, LostReason, PriceType, VehicleStatus } from '@/types/database'

const DB_NAME = 'aa13-admin-offline'
const DB_VERSION = 1
const STORE_NAME = 'mutations'

export type OfflineMutationPayloads = {
  add_lead_note: { leadId: string; body: string }
  update_lead_status: {
    leadId: string
    status: LeadStatus
    lostReason?: LostReason | null
    finalPriceDzd?: number | null
    depositDzd?: number | null
    reservationExpiresAt?: string | null
  }
  update_vehicle_price_status: {
    vehicleId: string
    priceDzd: number | null
    priceType: PriceType
    status: VehicleStatus
  }
  save_vehicle_draft: {
    vehicleId: string | null
    input: AdminVehicleInput
  }
}

export type OfflineMutationType = keyof OfflineMutationPayloads

export interface OfflineMutationItem<T extends OfflineMutationType = OfflineMutationType> {
  id: string
  type: T
  payload: OfflineMutationPayloads[T]
  createdAt: number
  attempts: number
  status: 'pending' | 'failed'
  lastError: string | null
}

export interface SyncResult {
  synced: number
  failed: number
  remaining: number
}

// In-memory fallback for environments where IndexedDB is disabled/unavailable
const fallbackStore = new Map<string, OfflineMutationItem>()
const listeners = new Set<() => void>()
let activeSync: Promise<SyncResult> | null = null
let lastCreatedAt = 0

function notifyListeners(): void {
  for (const listener of listeners) {
    try {
      listener()
    } catch {
      // ignore listener errors
    }
  }
}

export function subscribeOfflineQueue(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function isNetworkOfflineError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  if (error instanceof TypeError && /fetch|network|load failed/i.test(error.message)) return true
  if (error && typeof error === 'object' && 'message' in error) {
    const msg = String((error as { message: unknown }).message)
    if (/failed to fetch|networkerror|load failed|err_internet_disconnected|network request failed/i.test(msg)) {
      return true
    }
  }
  return false
}

export function isNavigatorOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

function getIdb(factory?: IDBFactory): IDBFactory | null {
  if (factory) return factory
  if (typeof window !== 'undefined' && window.indexedDB) return window.indexedDB
  if (typeof indexedDB !== 'undefined') return indexedDB
  return null
}

function openDb(idbFactory?: IDBFactory): Promise<IDBDatabase | null> {
  const idb = getIdb(idbFactory)
  if (!idb) return Promise.resolve(null)

  return new Promise((resolve) => {
    try {
      const req = idb.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
          store.createIndex('by_created', 'createdAt', { unique: false })
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

async function withStore<T>(
  mode: IDBTransactionMode,
  idbFactory: IDBFactory | undefined,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
  fallbackFn: () => T,
): Promise<T> {
  const db = await openDb(idbFactory)
  if (!db) return fallbackFn()

  return new Promise<T>((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, mode)
      const store = tx.objectStore(STORE_NAME)
      const req = fn(store)
      let result: T
      req.onsuccess = () => {
        result = req.result
      }
      tx.oncomplete = () => {
        db.close()
        resolve(result)
      }
      tx.onerror = () => {
        db.close()
        reject(tx.error ?? new Error('idb_tx_error'))
      }
    } catch (e) {
      db.close()
      reject(e)
    }
  })
}

export async function enqueueOfflineMutation<T extends OfflineMutationType>(
  type: T,
  payload: OfflineMutationPayloads[T],
  idbFactory?: IDBFactory,
): Promise<OfflineMutationItem<T>> {
  lastCreatedAt = Math.max(Date.now(), lastCreatedAt + 1)
  const item: OfflineMutationItem<T> = {
    id: crypto.randomUUID(),
    type,
    payload,
    createdAt: lastCreatedAt,
    attempts: 0,
    status: 'pending',
    lastError: null,
  }

  await withStore(
    'readwrite',
    idbFactory,
    (store) => store.put(item),
    () => {
      fallbackStore.set(item.id, item)
      return item.id
    },
  )

  notifyListeners()
  return item
}

export async function listOfflineMutations(idbFactory?: IDBFactory): Promise<OfflineMutationItem[]> {
  const rows = await withStore<OfflineMutationItem[]>(
    'readonly',
    idbFactory,
    (store) => store.getAll() as IDBRequest<OfflineMutationItem[]>,
    () => Array.from(fallbackStore.values()),
  )
  return rows.sort((a, b) => a.createdAt - b.createdAt)
}

export async function removeOfflineMutation(id: string, idbFactory?: IDBFactory): Promise<void> {
  await withStore(
    'readwrite',
    idbFactory,
    (store) => store.delete(id),
    () => {
      fallbackStore.delete(id)
      return undefined
    },
  )
  notifyListeners()
}

export async function clearOfflineMutations(idbFactory?: IDBFactory): Promise<void> {
  await withStore(
    'readwrite',
    idbFactory,
    (store) => store.clear(),
    () => {
      fallbackStore.clear()
      return undefined
    },
  )
  notifyListeners()
}

async function updateMutationItem(item: OfflineMutationItem, idbFactory?: IDBFactory): Promise<void> {
  await withStore(
    'readwrite',
    idbFactory,
    (store) => store.put(item),
    () => {
      fallbackStore.set(item.id, item)
      return item.id
    },
  )
  notifyListeners()
}

export async function syncOfflineQueue(
  executor: (item: OfflineMutationItem) => Promise<void>,
  options?: { idbFactory?: IDBFactory; forceWhenOfflineCheck?: boolean },
): Promise<SyncResult> {
  if (activeSync) return activeSync

  const run = async (): Promise<SyncResult> => {
    const items = await listOfflineMutations(options?.idbFactory)
    if (items.length === 0) return { synced: 0, failed: 0, remaining: 0 }

    if (options?.forceWhenOfflineCheck !== false && isNavigatorOffline()) {
      return { synced: 0, failed: 0, remaining: items.length }
    }

    let synced = 0
    let failed = 0

    for (const item of items) {
      if (options?.forceWhenOfflineCheck !== false && isNavigatorOffline()) {
        break
      }
      try {
        await executor(item)
        await removeOfflineMutation(item.id, options?.idbFactory)
        synced++
      } catch (err) {
        if (isNetworkOfflineError(err)) {
          break
        }
        failed++
        const msg = err instanceof Error ? err.message : 'sync_error'
        await updateMutationItem(
          {
            ...item,
            attempts: item.attempts + 1,
            status: 'failed',
            lastError: msg.slice(0, 140),
          },
          options?.idbFactory,
        )
      }
    }

    const left = await listOfflineMutations(options?.idbFactory)
    return { synced, failed, remaining: left.length }
  }

  activeSync = run().finally(() => {
    activeSync = null
  })
  return activeSync
}
