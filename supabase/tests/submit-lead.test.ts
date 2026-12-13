// Criterion 7 (without Telegram): submit-lead end to end on PGlite — validation, honeypot,
// rate limits, customer dedup by phone, lead + source, test-drive appointment, notifications.
import { beforeAll, describe, expect, it } from 'vitest'

import { algiersDate, type OpeningHours } from '../functions/_shared/rules.ts'
import { handleSubmitLead, type SubmitLeadDeps } from '../functions/_shared/submit-lead.ts'
import { asRole, createTestDb, serviceRpc, type TestDb } from './db.ts'

let db: TestDb
let deps: SubmitLeadDeps
let vehicleId: string
let reservedId: string
let hiddenId: string
const alerts: string[] = []
let hours: OpeningHours = {}
let ipCounter = 0

const now = new Date()
const openDay = () => algiersDate(now, 2)

function request(body: unknown, ip = `10.0.0.${++ipCounter}`, init: RequestInit = {}) {
  return new Request('https://x.supabase.co/functions/v1/submit-lead', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `${ip}, 172.16.0.1`, origin: 'https://example.test' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    ...init,
  })
}
async function send(body: unknown, ip?: string) {
  const res = await handleSubmitLead(request(body, ip), deps)
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}
const count = async (sql: string, params: unknown[] = []) => (await db.query<{ n: number }>(`select count(*)::int n from ${sql}`, params)).rows[0].n

beforeAll(async () => {
  db = await createTestDb()
  // Two active staff members (in-app notifications) and one inactive account
  await db.exec(`insert into auth.users (email, raw_app_meta_data) values
    ('owner@t.local', '{"role":"owner"}'), ('sales@t.local', '{"role":"sales"}'), ('nobody@t.local', '{}')`)
  const v = await db.query<{ id: string; reference: string; status: string }>(
    `select id, reference, status from public.vehicles where is_demo order by reference`,
  )
  vehicleId = v.rows.find((r) => r.status === 'available')!.id
  await db.query(`update public.vehicles set status = 'reserved' where id = $1`, [v.rows[1].id])
  reservedId = v.rows[1].id
  await db.query(`update public.vehicles set status = 'archived' where id = $1`, [v.rows[2].id])
  hiddenId = v.rows[2].id

  deps = {
    rpc: serviceRpc(db),
    getHours: async () => hours,
    secret: 'test-salt',
    alerts: [
      { name: 'push', enabled: () => false, send: async () => void alerts.push('push') },
      { name: 'telegram', enabled: () => true, send: async (a) => void alerts.push(`telegram:${a.reference}`) },
    ],
  }
})

const person = { full_name: 'Yacine Test', phone: '0555 12 34 56', consent: true, language: 'fr' }

describe('submit-lead', () => {
  it('test drive → customer + lead with source + requested appointment + notifications', async () => {
    const r = await send({
      ...person,
      type: 'test_drive',
      vehicle_id: vehicleId,
      preferred_date: openDay(),
      preferred_slot: '09:00-12:00',
      wilaya_code: '13',
      src: 'tiktok',
      utm: { utm_campaign: 'promo-hiver' },
      session_id: 'sess-0001-abcd',
    })
    expect(r.status).toBe(200)
    expect(r.body.reference).toMatch(/^D-\d{6}$/)

    const lead = (
      await db.query<Record<string, unknown>>(
        `select l.*, c.phone, c.full_name, c.wilaya_code from public.leads l join public.customers c on c.id = l.customer_id where l.reference = $1`,
        [r.body.reference],
      )
    ).rows[0]
    expect(lead).toMatchObject({
      type: 'test_drive',
      status: 'new',
      source: 'tiktok',
      vehicle_id: vehicleId,
      phone: '+213555123456',
      full_name: 'Yacine Test',
      wilaya_code: '13',
      session_id: 'sess-0001-abcd',
    })
    expect(lead.utm).toEqual({ utm_campaign: 'promo-hiver', src: 'tiktok' })

    const appt = (await db.query<Record<string, unknown>>(`select * from public.appointments where lead_id = $1`, [lead.id])).rows[0]
    expect(appt).toMatchObject({ status: 'requested', slot: 'morning', vehicle_id: vehicleId })
    // 09:00 in Algiers = 08:00 UTC
    expect((appt.starts_at as Date).toISOString()).toBe(`${openDay()}T08:00:00.000Z`)

    expect(await count(`public.notifications where kind = 'new_lead' and payload->>'reference' = $1`, [r.body.reference])).toBe(2)
    expect(alerts).toEqual([`telegram:${r.body.reference}`]) // push not configured → skipped
    expect(await count(`public.activity_logs where entity = 'leads' and entity_id = $1 and actor_channel = 'system'`, [lead.id])).toBe(1)
  })

  it('same phone (other format) → new lead on the existing customer, no duplicate', async () => {
    const before = await count('public.customers')
    const r = await send({ ...person, phone: '+213 555 123 456', full_name: 'Yacine T.', type: 'info', vehicle_id: vehicleId })
    expect(r.status).toBe(200)
    expect(await count('public.customers')).toBe(before)
    expect(await count(`public.leads l join public.customers c on c.id = l.customer_id where c.phone = '+213555123456'`)).toBe(2)
  })

  it('honeypot → silent fake success, nothing stored', async () => {
    const leads = await count('public.leads')
    const r = await send({ ...person, phone: '0666000001', type: 'contact', website: 'http://spam.example' })
    expect(r).toEqual({ status: 200, body: { ok: true, reference: null } })
    expect(await count('public.leads')).toBe(leads)
    expect(await count(`public.customers where phone = '+213666000001'`)).toBe(0)
  })

  it('rate limit: 5 form requests / 10 min per IP', async () => {
    const statuses = []
    for (let i = 0; i < 6; i++) statuses.push((await send({ ...person, phone: `077000000${i}`, type: 'contact' }, '203.0.113.7')).status)
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429])
    // Only salted hashes are stored, never the IP
    expect(await count(`public.rate_limit_hits where key_hash like '%203.0.113.7%'`)).toBe(0)
  })

  it('rate limit: 3 requests / hour per phone, whatever the IP', async () => {
    const statuses = []
    for (let i = 0; i < 4; i++) statuses.push((await send({ ...person, phone: '0699 99 99 99', type: 'purchase' })).status)
    expect(statuses).toEqual([200, 200, 200, 429])
  })

  it('validation errors name the fields without echoing values', async () => {
    const r = await send({ type: 'info', full_name: 'A', phone: '0455 00 00 00', consent: false })
    expect(r.status).toBe(400)
    expect(r.body.fields).toEqual(expect.arrayContaining(['full_name', 'phone', 'consent']))
    expect(JSON.stringify(r.body)).not.toContain('0455')
    expect((await handleSubmitLead(request('{not json'), deps)).status).toBe(400)
  })

  it('test drive on a closed day / outside 14 days → 422', async () => {
    hours = { '6': [{ open: '09:00', close: '18:00' }] } // open on Saturdays only
    const d = [...Array(14)].map((_, i) => algiersDate(now, i + 1))
    const saturday = d.find((x) => new Date(`${x}T12:00:00Z`).getUTCDay() === 6)!
    const closed = d.find((x) => new Date(`${x}T12:00:00Z`).getUTCDay() === 1)!
    const td = { ...person, type: 'test_drive', vehicle_id: vehicleId, preferred_slot: 'afternoon' }
    expect((await send({ ...td, phone: '0550000101', preferred_date: closed })).body.error).toBe('closed_day')
    expect((await send({ ...td, phone: '0550000102', preferred_date: algiersDate(now, 15) })).body.error).toBe('date_out_of_range')
    expect((await send({ ...td, phone: '0550000103', preferred_date: saturday })).status).toBe(200)
    hours = {}
  })

  it('WhatsApp / phone clicks → light lead (no customer, no notification)', async () => {
    const notif = await count('public.notifications')
    const r = await send({ type: 'whatsapp_click', vehicle_id: vehicleId, utm: { utm_source: 'instagram' } })
    expect(r.status).toBe(200)
    const lead = (await db.query<Record<string, unknown>>(`select * from public.leads where reference = $1`, [r.body.reference])).rows[0]
    expect(lead).toMatchObject({ type: 'whatsapp_click', customer_id: null, vehicle_id: vehicleId, source: 'instagram' })
    expect(await count('public.notifications')).toBe(notif)
    expect((await send({ type: 'phone_click' })).status).toBe(200)
  })

  it('reserved-vehicle alert maps to notify; a non-public vehicle is not attached', async () => {
    const r = await send({ ...person, phone: '0770 11 22 33', type: 'reserved_alert', vehicle_id: reservedId })
    const lead = (await db.query<Record<string, unknown>>(`select type, vehicle_id from public.leads where reference = $1`, [r.body.reference])).rows[0]
    expect(lead).toEqual({ type: 'notify', vehicle_id: reservedId })
    const h = await send({ ...person, phone: '0770 11 22 34', type: 'info', vehicle_id: hiddenId })
    const hidden = (await db.query<Record<string, unknown>>(`select vehicle_id from public.leads where reference = $1`, [h.body.reference])).rows[0]
    expect(hidden.vehicle_id).toBeNull()
  })

  it('accepts a sendBeacon body (text/plain), answers CORS preflight, refuses GET', async () => {
    const beacon = new Request('https://x/functions/v1/submit-lead', {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=UTF-8', 'x-forwarded-for': '198.51.100.1' },
      body: JSON.stringify({ type: 'phone_click' }),
    })
    expect((await handleSubmitLead(beacon, deps)).status).toBe(200)
    const pre = await handleSubmitLead(new Request('https://x/', { method: 'OPTIONS', headers: { origin: 'https://example.test' } }), deps)
    expect(pre.status).toBe(204)
    expect(pre.headers.get('access-control-allow-methods')).toContain('POST')
    expect((await handleSubmitLead(new Request('https://x/', { method: 'GET' }), deps)).status).toBe(405)
  })

  it('anon cannot call submit_lead directly (only the Edge Function can)', async () => {
    await expect(
      asRole(db, 'anon', () => db.query(`select public.submit_lead('{"type":"info"}'::jsonb)`)),
    ).rejects.toThrow(/permission denied/)
  })
})
