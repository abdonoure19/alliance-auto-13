import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  clearOfflineMutations,
  enqueueOfflineMutation,
  listOfflineMutations,
  removeOfflineMutation,
  syncOfflineQueue,
} from './offlineQueue.ts'
import {
  dismissIosInstallGuide,
  getWebPushAvailability,
  isIosSafari,
  isStandaloneMode,
  shouldShowIosInstallGuide,
} from './pwa.ts'

describe('Phase 9 — IndexedDB offline queue', () => {
  beforeEach(async () => {
    await clearOfflineMutations()
    vi.unstubAllGlobals()
  })

  it('enqueues critical mutations, counts them, and replays chronologically on sync', async () => {
    await enqueueOfflineMutation('add_lead_note', { leadId: 'lead-1', body: 'Première note' })
    await enqueueOfflineMutation('update_lead_status', { leadId: 'lead-1', status: 'contacted' })
    await enqueueOfflineMutation('update_vehicle_price_status', {
      vehicleId: 'veh-1',
      priceDzd: 4_500_000,
      priceType: 'negotiable',
      status: 'available',
    })
    await enqueueOfflineMutation('save_vehicle_draft', {
      vehicleId: null,
      input: { brand_id: 'b-1', status: 'draft' },
    })

    const queued = await listOfflineMutations()
    expect(queued).toHaveLength(4)
    expect(queued.map((q) => q.type)).toEqual([
      'add_lead_note',
      'update_lead_status',
      'update_vehicle_price_status',
      'save_vehicle_draft',
    ])

    const executed: string[] = []
    const res = await syncOfflineQueue(
      async (item) => {
        executed.push(item.type)
      },
      { forceWhenOfflineCheck: false },
    )

    expect(res).toEqual({ synced: 4, failed: 0, remaining: 0 })
    expect(executed).toEqual(['add_lead_note', 'update_lead_status', 'update_vehicle_price_status', 'save_vehicle_draft'])
    expect(await listOfflineMutations()).toHaveLength(0)
  })

  it('pauses gracefully on network failure and marks server validation errors without blocking later items', async () => {
    const first = await enqueueOfflineMutation('add_lead_note', { leadId: 'l1', body: 'Will fail server' })
    await enqueueOfflineMutation('add_lead_note', { leadId: 'l2', body: 'Should succeed' })

    const res1 = await syncOfflineQueue(
      async (item) => {
        if (item.id === first.id) throw new Error('forbidden_or_invalid')
      },
      { forceWhenOfflineCheck: false },
    )

    expect(res1).toEqual({ synced: 1, failed: 1, remaining: 1 })
    const left = await listOfflineMutations()
    expect(left).toHaveLength(1)
    expect(left[0]).toMatchObject({
      id: first.id,
      attempts: 1,
      status: 'failed',
      lastError: 'forbidden_or_invalid',
    })

    // Removing the failed item empties the queue cleanly
    await removeOfflineMutation(first.id)
    expect(await listOfflineMutations()).toHaveLength(0)

    // Network drop stops early and preserves remaining pending items
    await enqueueOfflineMutation('add_lead_note', { leadId: 'l3', body: 'Offline net drop' })
    const resNet = await syncOfflineQueue(
      async () => {
        throw new TypeError('Failed to fetch')
      },
      { forceWhenOfflineCheck: false },
    )
    expect(resNet).toEqual({ synced: 0, failed: 0, remaining: 1 })
    const pendingAfterNet = await listOfflineMutations()
    expect(pendingAfterNet[0].status).toBe('pending')
  })
})

describe('Phase 9 — iOS Safari vs Standalone & Web Push availability', () => {
  const iosSafariUa =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1'
  const iosChromeUa =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/123.0.0.0 Mobile/15E148 Safari/604.1'
  const androidChromeUa =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Mobile Safari/537.36'

  it('detects iOS Safari browser vs standalone mode and respects localStorage dismissal', () => {
    const store = new Map<string, string>()
    const memStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v)
      },
    }
    const nonStandaloneWin = { matchMedia: () => ({ matches: false }) }
    const standaloneWin = { matchMedia: () => ({ matches: true }) }

    expect(isIosSafari({ userAgent: iosSafariUa })).toBe(true)
    expect(isIosSafari({ userAgent: iosChromeUa })).toBe(false)
    expect(isIosSafari({ userAgent: androidChromeUa })).toBe(false)

    expect(shouldShowIosInstallGuide(nonStandaloneWin, { userAgent: iosSafariUa }, memStorage)).toBe(true)
    expect(shouldShowIosInstallGuide(standaloneWin, { userAgent: iosSafariUa, standalone: true }, memStorage)).toBe(false)
    expect(isStandaloneMode(standaloneWin, { userAgent: iosSafariUa })).toBe(true)

    dismissIosInstallGuide(memStorage)
    expect(shouldShowIosInstallGuide(nonStandaloneWin, { userAgent: iosSafariUa }, memStorage)).toBe(false)
  })

  it('requires standalone mode for Web Push on iOS while allowing Push-capable browsers otherwise', () => {
    const pushApis = { PushManager: {}, Notification: {} }

    expect(
      getWebPushAvailability({ matchMedia: () => ({ matches: false }), ...pushApis }, { userAgent: iosSafariUa, serviceWorker: {} }),
    ).toEqual({ supported: false, reason: 'ios_needs_install' })

    expect(
      getWebPushAvailability(
        { matchMedia: () => ({ matches: true }), ...pushApis },
        { userAgent: iosSafariUa, standalone: true, serviceWorker: {} },
      ),
    ).toEqual({ supported: true, reason: 'ok' })

    expect(
      getWebPushAvailability({ matchMedia: () => ({ matches: false }), ...pushApis }, { userAgent: androidChromeUa, serviceWorker: {} }),
    ).toEqual({ supported: true, reason: 'ok' })
  })
})
