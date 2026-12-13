// track-event: batch validation, source resolution, PII-free storage, rate limit, RLS.
import { beforeAll, describe, expect, it } from 'vitest'

import { handleTrackEvent, type TrackEventDeps } from '../functions/_shared/track-event.ts'
import { asRole, createTestDb, serviceRpc, type TestDb } from './db.ts'

let db: TestDb
let deps: TrackEventDeps
let vehicleId: string

const post = (body: unknown, ip = '192.0.2.10') =>
  handleTrackEvent(
    new Request('https://x/functions/v1/track-event', {
      method: 'POST',
      headers: { 'content-type': 'text/plain', 'x-forwarded-for': ip },
      body: JSON.stringify(body),
    }),
    deps,
  )

beforeAll(async () => {
  db = await createTestDb()
  vehicleId = (await db.query<{ id: string }>(`select id from public.vehicles limit 1`)).rows[0].id
  deps = { rpc: serviceRpc(db), secret: 'test-salt', siteHost: 'alliance.test' }
})

const base = { session_id: '0b6f3a4e-9d1c-4f6a-8a51-2f7e1c9d0a11', language: 'fr', device: 'mobile' }

describe('track-event', () => {
  it('stores a valid batch, drops invalid events, resolves the source', async () => {
    const res = await post({
      events: [
        { ...base, event: 'page_view', path: '/vehicules?marque=toyota', referrer: 'https://www.tiktok.com/@x?token=secret' },
        { ...base, event: 'vehicle_view', vehicle_id: vehicleId, source: 'instagram' },
        { ...base, event: 'form_submit', props: { form: 'test_drive' } },
        { ...base, event: 'not_an_event' },
        { event: 'page_view' }, // no session id
      ],
    })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true, recorded: 3, dropped: 2 })

    const rows = (await db.query<Record<string, unknown>>(`select event, path, referrer, source, vehicle_id, props from public.analytics_events order by event`)).rows
    expect(rows).toEqual([
      { event: 'form_submit', path: null, referrer: null, source: 'direct', vehicle_id: null, props: { form: 'test_drive' } },
      { event: 'page_view', path: '/vehicules', referrer: 'https://www.tiktok.com/@x', source: 'tiktok', vehicle_id: null, props: {} },
      { event: 'vehicle_view', path: null, referrer: null, source: 'instagram', vehicle_id: vehicleId, props: {} },
    ])
  })

  it('unknown vehicle ids are nulled instead of failing the batch', async () => {
    const res = await post([{ ...base, event: 'gallery_open', vehicle_id: '00000000-0000-4000-8000-000000000000' }])
    expect(res.status).toBe(200)
    const r = await db.query<{ vehicle_id: string | null }>(`select vehicle_id from public.analytics_events where event = 'gallery_open'`)
    expect(r.rows).toEqual([{ vehicle_id: null }])
  })

  it('rejects empty / oversized batches and rate-limits per IP', async () => {
    expect((await post({ events: [] })).status).toBe(400)
    expect((await post({ events: Array(26).fill({ ...base, event: 'page_view' }) })).status).toBe(400)
    const statuses = []
    for (let i = 0; i < 61; i++) statuses.push((await post([{ ...base, event: 'search' }], '192.0.2.99')).status)
    expect(statuses.filter((s) => s === 200)).toHaveLength(60)
    expect(statuses.at(-1)).toBe(429)
  })

  it('anon can neither insert nor read analytics events', async () => {
    await expect(asRole(db, 'anon', () => db.query(`select * from public.analytics_events`))).rejects.toThrow(/permission denied/)
    await expect(
      asRole(db, 'anon', () => db.query(`select public.record_events('[]'::jsonb)`)),
    ).rejects.toThrow(/permission denied/)
  })
})
