// Criterion 14: "Ventes déclarées" aggregates ONLY converted leads with
// final_price_dzd — never inquiries or non-converted leads.
import { beforeAll, describe, expect, it } from 'vitest'

import { computeDeclaredSalesDzd } from '../../src/lib/admin/salesMetrics.ts'
import { asRole, createTestDb, type TestDb } from './db.ts'

let db: TestDb
let ownerId: string
let salesId: string
let contentId: string

beforeAll(async () => {
  db = await createTestDb()
  ownerId = (
    await db.query<{ id: string }>(`insert into auth.users (email, raw_app_meta_data) values ('o@aa13.test', '{"role":"owner"}') returning id`)
  ).rows[0].id
  salesId = (
    await db.query<{ id: string }>(`insert into auth.users (email, raw_app_meta_data) values ('s@aa13.test', '{"role":"sales"}') returning id`)
  ).rows[0].id
  contentId = (
    await db.query<{ id: string }>(`insert into auth.users (email, raw_app_meta_data) values ('c@aa13.test', '{"role":"content"}') returning id`)
  ).rows[0].id

  const vId = (await db.query<{ id: string }>(`select id from public.vehicles where status = 'available' limit 1`)).rows[0].id
  const cId = (await db.query<{ id: string }>(`insert into public.customers (full_name, phone) values ('Buyer', '+213555000201') returning id`)).rows[0].id

  // Non-converted leads WITH final_price_dzd set -> must NEVER count in declared_sales_dzd_month
  await db.query(
    `insert into public.leads (customer_id, vehicle_id, type, status, final_price_dzd, assigned_to) values
      ($1, $2, 'info', 'new', 3000000, $3),
      ($1, $2, 'purchase', 'negotiating', 4500000, $3),
      ($1, $2, 'purchase', 'reserved', 5200000, null)`,
    [cId, vId, salesId],
  )
  // Converted lead WITHOUT final_price_dzd -> must NOT add to sum or declared_sales_count_month
  await db.query(
    `insert into public.leads (customer_id, vehicle_id, type, status, final_price_dzd, assigned_to) values
      ($1, $2, 'purchase', 'converted', null, $3)`,
    [cId, vId, salesId],
  )
  // Two converted leads WITH final_price_dzd: one assigned to salesId, one assigned to ownerId
  await db.query(
    `insert into public.leads (customer_id, vehicle_id, type, status, final_price_dzd, assigned_to) values
      ($1, $2, 'purchase', 'converted', 4100000, $3),
      ($1, $2, 'purchase', 'converted', 6900000, $4)`,
    [cId, vId, salesId, ownerId],
  )
})

describe('Criterion 14 — Ventes déclarées', () => {
  it('computeDeclaredSalesDzd ignores non-converted leads and converted leads without price', () => {
    const res = computeDeclaredSalesDzd([
      { status: 'new', final_price_dzd: 9_000_000 },
      { status: 'negotiating', final_price_dzd: 4_500_000 },
      { status: 'reserved', final_price_dzd: 5_200_000 },
      { status: 'lost', final_price_dzd: 3_000_000 },
      { status: 'converted', final_price_dzd: null },
      { status: 'converted', final_price_dzd: 4_100_000 },
      { status: 'converted', final_price_dzd: 6_900_000 },
    ])
    expect(res).toEqual({ totalDzd: 11_000_000, count: 2 })
  })

  it('admin_dashboard() sums only converted leads with final_price_dzd and respects caller RLS', async () => {
    const ownerDash = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ admin_dashboard: { kpi: Record<string, number> } }>(`select public.admin_dashboard()`)).rows[0].admin_dashboard,
      ownerId,
    )
    expect(ownerDash.kpi.leads_converted_month).toBe(3)
    expect(ownerDash.kpi.declared_sales_count_month).toBe(2)
    expect(ownerDash.kpi.declared_sales_dzd_month).toBe(11_000_000)

    const salesDash = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ admin_dashboard: { kpi: Record<string, number> } }>(`select public.admin_dashboard()`)).rows[0].admin_dashboard,
      salesId,
    )
    // Sales sees only their own converted leads (4 100 000), not owner's (6 900 000)
    expect(salesDash.kpi.declared_sales_count_month).toBe(1)
    expect(salesDash.kpi.declared_sales_dzd_month).toBe(4_100_000)

    const contentDash = await asRole(
      db,
      'authenticated',
      async () => (await db.query<{ admin_dashboard: { kpi: Record<string, number> } }>(`select public.admin_dashboard()`)).rows[0].admin_dashboard,
      contentId,
    )
    expect(contentDash.kpi.leads_converted_month).toBe(0)
    expect(contentDash.kpi.declared_sales_dzd_month).toBe(0)
  })
})
