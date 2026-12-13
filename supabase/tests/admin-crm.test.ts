// Checkpoint Phase 7: CRM lifecycle (new -> reserved -> converted/sold),
// lost_reason constraint, customer history, notes/timeline, and sales RLS.
import { beforeAll, describe, expect, it } from 'vitest'

import { normalizeDzMobile } from '../functions/_shared/rules.ts'
import { asRole, createTestDb, serviceRpc, type TestDb } from './db.ts'

let db: TestDb
let ownerId: string
let sales1Id: string
let sales2Id: string
let vehicleId: string
let vehicle2Id: string

beforeAll(async () => {
  db = await createTestDb()
  ownerId = (
    await db.query<{ id: string }>(`insert into auth.users (email, raw_app_meta_data) values ('o7@aa13.test', '{"role":"owner"}') returning id`)
  ).rows[0].id
  sales1Id = (
    await db.query<{ id: string }>(`insert into auth.users (email, raw_app_meta_data) values ('s7a@aa13.test', '{"role":"sales"}') returning id`)
  ).rows[0].id
  sales2Id = (
    await db.query<{ id: string }>(`insert into auth.users (email, raw_app_meta_data) values ('s7b@aa13.test', '{"role":"sales"}') returning id`)
  ).rows[0].id

  const vs = (await db.query<{ id: string }>(`select id from public.vehicles where status = 'available' order by reference limit 2`)).rows
  vehicleId = vs[0].id
  vehicle2Id = vs[1].id
})

describe('Checkpoint Phase 7 — CRM pipeline & triggers', () => {
  it('transitions lead new -> contacted -> negotiating -> test_drive_scheduled -> reserved -> converted (marks vehicle sold & counts in Ventes déclarées)', async () => {
    const rpc = serviceRpc(db)
    const created = await rpc<{ lead_id: string }>('submit_lead', {
      p: {
        type: 'test_drive',
        vehicle_id: vehicleId,
        full_name: 'Karim Client',
        phone: '+213555778899',
        source: 'tiktok',
        preferred_date: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
        preferred_slot: 'morning',
      },
    })
    const leadId = created.lead_id
    const apptId = (await db.query<{ id: string }>(`select id from public.appointments where lead_id = $1`, [leadId])).rows[0].id

    await asRole(
      db,
      'authenticated',
      async () => {
        await db.query(`select public.admin_update_lead_status($1, 'contacted')`, [leadId])
        await db.query(`select public.admin_update_lead_status($1, 'negotiating')`, [leadId])
        // Confirming appointment moves lead to test_drive_scheduled
        await db.query(`select public.admin_update_appointment_status($1, 'confirmed')`, [apptId])
        const afterAppt = (await db.query<{ status: string }>(`select status from public.leads where id = $1`, [leadId])).rows[0]
        expect(afterAppt.status).toBe('test_drive_scheduled')

        // Reserved -> creates active reservation and sets vehicle reserved
        await db.query(`select public.admin_update_lead_status($1, 'reserved', null, null, 200000, null)`, [leadId])
        const vehRes = (await db.query<{ status: string }>(`select status from public.vehicles where id = $1`, [vehicleId])).rows[0]
        expect(vehRes.status).toBe('reserved')

        // Add internal note
        await db.query(`insert into public.lead_notes (lead_id, author_id, body, via) values ($1, $2, 'Acompte validé', 'app')`, [
          leadId,
          sales1Id,
        ])

        // Converted with final price -> sets vehicle sold + sold_at + counts in declared_sales_dzd_month
        await db.query(`select public.admin_update_lead_status($1, 'converted', null, 4850000)`, [leadId])
      },
      sales1Id,
    )

    const leadRow = (
      await db.query<{ status: string; final_price_dzd: string; converted_at: string | null; assigned_to: string | null }>(
        `select status, final_price_dzd, converted_at, assigned_to from public.leads where id = $1`,
        [leadId],
      )
    ).rows[0]
    expect(leadRow.status).toBe('converted')
    expect(Number(leadRow.final_price_dzd)).toBe(4_850_000)
    expect(leadRow.converted_at).not.toBeNull()
    expect(leadRow.assigned_to).toBe(sales1Id)

    const vehRow = (await db.query<{ status: string; sold_at: string | null }>(`select status, sold_at from public.vehicles where id = $1`, [vehicleId])).rows[0]
    expect(vehRow.status).toBe('sold')
    expect(vehRow.sold_at).not.toBeNull()

    const dash = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ admin_dashboard: { kpi: { declared_sales_dzd_month: number } } }>(`select public.admin_dashboard()`)).rows[0].admin_dashboard,
      ownerId,
    )
    expect(dash.kpi.declared_sales_dzd_month).toBe(4_850_000)

    const timeline = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ admin_lead_timeline: { kind: string }[] }>(`select public.admin_lead_timeline($1)`, [leadId])).rows[0].admin_lead_timeline,
      sales1Id,
    )
    expect(timeline.some((i) => i.kind === 'note')).toBe(true)
    expect(timeline.some((i) => i.kind === 'status')).toBe(true)
    expect(timeline.some((i) => i.kind === 'appointment')).toBe(true)
  })

  it('requires lost_reason when moving a lead to lost', async () => {
    const rpc = serviceRpc(db)
    const { lead_id: leadId } = await rpc<{ lead_id: string }>('submit_lead', {
      p: { type: 'info', vehicle_id: vehicle2Id, full_name: 'Lost Test', phone: '+213555009911', source: 'direct' },
    })

    await expect(
      asRole(db, 'authenticated', () => db.query(`select public.admin_update_lead_status($1, 'lost')`, [leadId]), ownerId),
    ).rejects.toThrow(/lost_reason_required/)

    await asRole(db, 'authenticated', () => db.query(`select public.admin_update_lead_status($1, 'lost', 'price')`, [leadId]), ownerId)
    const row = (await db.query<{ status: string; lost_reason: string }>(`select status, lost_reason from public.leads where id = $1`, [leadId])).rows[0]
    expect(row).toEqual({ status: 'lost', lost_reason: 'price' })
  })

  it('links multiple inquiries from the same phone number to the same customer for customer history', async () => {
    const rpc = serviceRpc(db)
    const l1 = await rpc<{ lead_id: string }>('submit_lead', {
      p: { type: 'info', vehicle_id: vehicle2Id, full_name: 'Nadia Repeat', phone: normalizeDzMobile('0661 11 22 33'), source: 'instagram' },
    })
    const l2 = await rpc<{ lead_id: string }>('submit_lead', {
      p: { type: 'purchase', vehicle_id: vehicle2Id, full_name: 'Nadia Repeat', phone: '+213661112233', source: 'whatsapp' },
    })

    const rows = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ id: string; customer_id: string }>(`select id, customer_id from public.admin_leads_summary where id = any($1)`, [[l1.lead_id, l2.lead_id]])).rows,
      ownerId,
    )
    expect(rows).toHaveLength(2)
    expect(rows[0].customer_id).toBe(rows[1].customer_id)
  })

  it('enforces sales isolation on leads, lead_notes, timelines, and appointments', async () => {
    const rpc = serviceRpc(db)
    const other = await rpc<{ lead_id: string }>('submit_lead', {
      p: {
        type: 'test_drive',
        vehicle_id: vehicle2Id,
        full_name: 'Other Sales Client',
        phone: '+213770998877',
        source: 'google',
        preferred_date: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
        preferred_slot: 'afternoon',
      },
    })
    await db.query(`update public.leads set assigned_to = $1 where id = $2`, [sales2Id, other.lead_id])
    const apptId = (await db.query<{ id: string }>(`select id from public.appointments where lead_id = $1`, [other.lead_id])).rows[0].id

    // sales1 cannot see other's lead or appointment
    const visibleLeads = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ id: string }>(`select id from public.admin_leads_summary where id = $1`, [other.lead_id])).rows,
      sales1Id,
    )
    expect(visibleLeads).toHaveLength(0)

    const visibleAppts = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ id: string }>(`select id from public.admin_appointments_summary where id = $1`, [apptId])).rows,
      sales1Id,
    )
    expect(visibleAppts).toHaveLength(0)

    // sales1 cannot mutate other's lead, timeline, notes, or appointment
    await expect(
      asRole(db, 'authenticated', () => db.query(`select public.admin_update_lead_status($1, 'contacted')`, [other.lead_id]), sales1Id),
    ).rejects.toThrow(/forbidden/)

    await expect(
      asRole(db, 'authenticated', () => db.query(`select public.admin_lead_timeline($1)`, [other.lead_id]), sales1Id),
    ).rejects.toThrow(/forbidden/)

    await expect(
      asRole(
        db,
        'authenticated',
        () => db.query(`insert into public.lead_notes (lead_id, author_id, body) values ($1, $2, 'Sneaky')`, [other.lead_id, sales1Id]),
        sales1Id,
      ),
    ).rejects.toThrow()

    await expect(
      asRole(db, 'authenticated', () => db.query(`select public.admin_update_appointment_status($1, 'confirmed')`, [apptId]), sales1Id),
    ).rejects.toThrow(/forbidden/)
  })
})
