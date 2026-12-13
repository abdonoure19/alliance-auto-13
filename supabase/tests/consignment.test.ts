// Phase 11.5: Consignment mandates, commissions, RLS isolation, public intake & 1-click conversion.
import { beforeAll, describe, expect, it } from 'vitest'

import { buildCsv } from '../../src/lib/csvExport.ts'
import {
  computeConsignmentCommission,
  computeConsignmentFloorPrice,
  computeSellerPayoutDzd,
} from '../../src/lib/consignment.ts'
import { validateVehicleForPublish } from '../../src/lib/vehicle/publishValidation.ts'
import { handleSitemap } from '../functions/_shared/sitemap.ts'
import { handleSubmitLead } from '../functions/_shared/submit-lead.ts'
import { asRole, createTestDb, serviceRpc, type TestDb } from './db.ts'

let db: TestDb
let ownerId: string
let adminId: string
let salesId: string
let contentId: string
let brandId: string
let modelId: string

beforeAll(async () => {
  db = await createTestDb()
  for (const [key, role] of [
    ['owner', 'owner'],
    ['admin', 'admin'],
    ['sales', 'sales'],
    ['content', 'content'],
  ] as const) {
    const r = await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data, raw_user_meta_data)
       values ($1, $2, $3) returning id`,
      [`${key}.consign@aa13.test`, JSON.stringify({ role }), JSON.stringify({ full_name: key.toUpperCase() })],
    )
    if (key === 'owner') ownerId = r.rows[0].id
    if (key === 'admin') adminId = r.rows[0].id
    if (key === 'sales') salesId = r.rows[0].id
    if (key === 'content') contentId = r.rows[0].id
  }

  brandId = (await db.query<{ id: string }>(`select id from public.brands where slug = 'volkswagen' limit 1`)).rows[0].id
  modelId = (await db.query<{ id: string }>(`select id from public.models where brand_id = $1 limit 1`, [brandId])).rows[0].id
})

describe('Pure consignment calculators & publish validation', () => {
  it('calculates percentage, fixed, margin commissions, floor price, and seller payout accurately', () => {
    expect(computeConsignmentCommission(6_500_000, 6_000_000, 'percentage', 4)).toBe(260_000)
    expect(computeConsignmentCommission(6_500_000, 6_000_000, 'fixed', 250_000)).toBe(250_000)
    expect(computeConsignmentCommission(6_500_000, 6_000_000, 'margin', 300_000)).toBe(500_000)
    expect(computeConsignmentCommission(5_800_000, 6_000_000, 'margin', 300_000)).toBe(0)

    expect(computeConsignmentFloorPrice(5_000_000, 'percentage', 5, 25_000)).toBe(5_275_000)
    expect(computeConsignmentFloorPrice(5_000_000, 'fixed', 200_000, 0)).toBe(5_200_000)
    expect(computeSellerPayoutDzd(6_500_000, 260_000)).toBe(6_240_000)
  })

  it('requires seller, net price, and commission type in Step 4 when publishing a consignment vehicle', () => {
    const invalid = validateVehicleForPublish({
      images: [{ is_cover: true }, { is_cover: false }, { is_cover: false }, { is_cover: false }],
      brand_id: brandId,
      model_id: modelId,
      year: 2022,
      condition: 'used',
      mileage_km: 40000,
      fuel: 'diesel',
      transmission: 'automatique',
      price_type: 'negotiable',
      price_dzd: 6_500_000,
      ownership_type: 'consignment',
      seller_customer_id: null,
      seller_net_price_dzd: null,
      commission_type: null,
    })
    expect(invalid.valid).toBe(false)
    expect(invalid.errors.map((e) => [e.field, e.step])).toEqual([
      ['seller', 4],
      ['seller_net_price', 4],
      ['commission_type', 4],
    ])
  })
})

describe('Consignment RLS & confidentiality', () => {
  let consignmentVehicleId: string
  let sellerId: string

  beforeAll(async () => {
    const seller = await asRole(
      db,
      'authenticated',
      async () =>
        (
          await db.query<{ s: { id: string } }>(
            `select public.admin_upsert_seller_customer('Hichem Seller', '0555998877', '13') as s`,
          )
        ).rows[0].s,
      ownerId,
    )
    sellerId = seller.id

    consignmentVehicleId = await asRole(
      db,
      'authenticated',
      async () => {
        const vId = (
          await db.query<{ id: string }>(
            `insert into public.vehicles (
              brand_id, model_id, version, year, condition, mileage_km, fuel, transmission,
              price_dzd, price_type, status, ownership_type, mandate_status,
              seller_customer_id, seller_net_price_dzd, commission_type, commission_value, marketing_fee_dzd
            ) values (
              $1, $2, 'GTD', 2022, 'used', 35000, 'diesel', 'automatique',
              6500000, 'negotiable', 'draft', 'consignment', 'active',
              $3, 6000000, 'percentage', 4, 25000
            ) returning id`,
            [brandId, modelId, sellerId],
          )
        ).rows[0].id
        for (let i = 0; i < 4; i++) {
          await db.query(
            `insert into public.vehicle_images (vehicle_id, storage_path, sort_order, is_cover) values ($1, $2, $3, $4)`,
            [vId, `consign/${i}.webp`, i, i === 0],
          )
        }
        await db.query(`update public.vehicles set status = 'available' where id = $1`, [vId])
        return vId
      },
      ownerId,
    )
  })

  it('never exposes seller or commission columns in public_vehicles or to anon', async () => {
    const cols = (
      await db.query<{ column_name: string }>(
        `select column_name from information_schema.columns where table_schema = 'public' and table_name = 'public_vehicles'`,
      )
    ).rows.map((r) => r.column_name)

    for (const forbiddenCol of [
      'seller_customer_id',
      'seller_net_price_dzd',
      'commission_type',
      'commission_value',
      'marketing_fee_dzd',
      'commission_earned_dzd',
      'seller_settled_at',
    ]) {
      expect(cols).not.toContain(forbiddenCol)
    }

    await expect(
      asRole(db, 'anon', () => db.query(`select seller_net_price_dzd from public.vehicles where id = $1`, [consignmentVehicleId])),
    ).rejects.toThrow()
  })

  it('scopes admin_vehicles_staff_view: sales sees floor_price_dzd only, owner/admin see full mandate, content sees null', async () => {
    const salesRow = await asRole(
      db,
      'authenticated',
      async () =>
        (
          await db.query<Record<string, unknown>>(
            `select ownership_type, mandate_status, floor_price_dzd, seller_customer_id, seller_name, seller_phone,
                    seller_net_price_dzd, commission_type, commission_value, commission_earned_dzd
               from public.admin_vehicles_staff_view where id = $1`,
            [consignmentVehicleId],
          )
        ).rows[0],
      salesId,
    )
    expect(salesRow.ownership_type).toBe('consignment')
    expect(salesRow.mandate_status).toBe('active')
    expect(Number(salesRow.floor_price_dzd)).toBe(6_265_000) // 6,000,000 + 4% (240,000) + 25,000 fee
    expect(salesRow.seller_customer_id).toBeNull()
    expect(salesRow.seller_name).toBeNull()
    expect(salesRow.seller_phone).toBeNull()
    expect(salesRow.seller_net_price_dzd).toBeNull()
    expect(salesRow.commission_type).toBeNull()
    expect(salesRow.commission_value).toBeNull()
    expect(salesRow.commission_earned_dzd).toBeNull()

    const adminRow = await asRole(
      db,
      'authenticated',
      async () =>
        (
          await db.query<Record<string, unknown>>(
            `select seller_customer_id, seller_name, seller_phone, seller_net_price_dzd, commission_type
               from public.admin_vehicles_staff_view where id = $1`,
            [consignmentVehicleId],
          )
        ).rows[0],
      adminId,
    )
    expect(adminRow.seller_customer_id).toBe(sellerId)
    expect(adminRow.seller_name).toBe('Hichem Seller')
    expect(adminRow.seller_phone).toBe('+213555998877')
    expect(Number(adminRow.seller_net_price_dzd)).toBe(6_000_000)
    expect(adminRow.commission_type).toBe('percentage')

    const contentRow = await asRole(
      db,
      'authenticated',
      async () =>
        (
          await db.query<Record<string, unknown>>(
            `select floor_price_dzd, seller_net_price_dzd, seller_name from public.admin_vehicles_staff_view where id = $1`,
            [consignmentVehicleId],
          )
        ).rows[0],
      contentId,
    )
    expect(contentRow.floor_price_dzd).toBeNull()
    expect(contentRow.seller_net_price_dzd).toBeNull()
    expect(contentRow.seller_name).toBeNull()
  })

  it('computes commission_earned_dzd on sale, allows owner/admin settlement, blocks sales settlement, and aggregates in analytics', async () => {
    // Sales cannot settle
    await expect(
      asRole(db, 'authenticated', () => db.query(`select public.admin_settle_consignment($1)`, [consignmentVehicleId]), salesId),
    ).rejects.toThrow(/forbidden/)

    // Mark sold at 6,500,000 DA -> 4% = 260,000 DA
    await asRole(
      db,
      'authenticated',
      () => db.query(`select public.admin_mark_vehicle_sold($1, null, 6500000)`, [consignmentVehicleId]),
      ownerId,
    )

    const afterSold = (
      await db.query<{ status: string; commission_earned_dzd: string; seller_settled_at: string | null }>(
        `select status, commission_earned_dzd::text, seller_settled_at from public.vehicles where id = $1`,
        [consignmentVehicleId],
      )
    ).rows[0]
    expect(afterSold.status).toBe('sold')
    expect(Number(afterSold.commission_earned_dzd)).toBe(260_000)
    expect(afterSold.seller_settled_at).toBeNull()

    // Before settlement: pending_dzd = 260,000, settled_dzd = 0
    const start = new Date(Date.now() - 86_400_000).toISOString()
    const end = new Date(Date.now() + 86_400_000).toISOString()
    const repBefore = await asRole(
      db,
      'authenticated',
      async () =>
        (await db.query<{ r: Record<string, any> }>(`select public.admin_analytics_report($1, $2, 'consignment') as r`, [start, end])).rows[0].r,
      ownerId,
    )
    expect(Number(repBefore.kpis.consignment_commissions_dzd)).toBe(260_000)
    expect(Number(repBefore.kpis.consignment_commissions_pending_dzd)).toBe(260_000)
    expect(Number(repBefore.kpis.consignment_commissions_settled_dzd)).toBe(0)

    // Settle consignment with adjusted final commission 280,000 DA
    await asRole(
      db,
      'authenticated',
      () => db.query(`select public.admin_settle_consignment($1, 280000)`, [consignmentVehicleId]),
      adminId,
    )

    const afterSettle = (
      await db.query<{ mandate_status: string; commission_earned_dzd: string; seller_settled_at: string | null }>(
        `select mandate_status, commission_earned_dzd::text, seller_settled_at from public.vehicles where id = $1`,
        [consignmentVehicleId],
      )
    ).rows[0]
    expect(afterSettle.mandate_status).toBe('settled')
    expect(Number(afterSettle.commission_earned_dzd)).toBe(280_000)
    expect(afterSettle.seller_settled_at).not.toBeNull()

    const repAfter = await asRole(
      db,
      'authenticated',
      async () =>
        (
          await db.query<{
            r: {
              kpis: {
                consignment_commissions_dzd: number
                consignment_commissions_settled_dzd: number
                consignment_commissions_pending_dzd: number
              }
              top_vehicles: { reference: string; ownership_type: string | null; commission_earned_dzd: number | null }[]
            }
          }>(`select public.admin_analytics_report($1, $2, 'consignment') as r`, [start, end])
        ).rows[0].r,
      ownerId,
    )
    expect(Number(repAfter.kpis.consignment_commissions_settled_dzd)).toBe(280_000)
    expect(Number(repAfter.kpis.consignment_commissions_pending_dzd)).toBe(0)

    const csv = buildCsv(
      ['Section', 'Reference', 'Origine', 'Commission (DA)'],
      repAfter.top_vehicles.map((v) => [
        'Vehicle',
        v.reference,
        v.ownership_type === 'consignment' ? 'Dépôt-vente' : 'Stock showroom',
        v.commission_earned_dzd ?? '',
      ]),
    )
    expect(csv).toContain('Origine')
    expect(csv).toContain('Commission (DA)')
    expect(csv).toContain('Dépôt-vente')
    expect(csv).toContain('280000')
  })
})

describe('Public consignment_intake submission, 1-click conversion & sitemap', () => {
  it('submits consignment_intake via submit-lead, converts in 1 click to consignment draft, and includes /vendre in sitemap', async () => {
    const req = new Request('https://x.supabase.co/functions/v1/submit-lead', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '41.100.10.22',
      },
      body: JSON.stringify({
        type: 'consignment_intake',
        full_name: 'Nassim Khelil',
        phone: '0661223344',
        wilaya_code: '13',
        message: 'Entretien à jour',
        language: 'fr',
        consent: true,
        intake_vehicle: {
          brand_id: brandId,
          brand_name: 'Volkswagen',
          model_id: modelId,
          model_name: 'Golf',
          version: '8 R-Line',
          year: 2023,
          mileage_km: 24000,
          fuel: 'essence',
          transmission: 'automatique',
          desired_net_price_dzd: 7_200_000,
        },
      }),
    })

    const res = await handleSubmitLead(req, {
      rpc: serviceRpc(db),
      getHours: async () => ({}),
      secret: 'test-secret',
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; reference: string }
    expect(body.ok).toBe(true)

    const leadRow = (
      await db.query<{ id: string; type: string; intake_vehicle: Record<string, unknown> }>(
        `select id, type, intake_vehicle from public.leads where reference = $1`,
        [body.reference],
      )
    ).rows[0]
    expect(leadRow.type).toBe('consignment_intake')
    expect(leadRow.intake_vehicle.brand_name).toBe('Volkswagen')

    // Sales cannot convert intake
    await expect(
      asRole(db, 'authenticated', () => db.query(`select public.admin_convert_intake_to_vehicle($1)`, [leadRow.id]), salesId),
    ).rejects.toThrow(/forbidden/)

    // Admin converts intake in 1 click -> draft consignment vehicle
    const converted = await asRole(
      db,
      'authenticated',
      async () =>
        (
          await db.query<{ r: { vehicle_id: string; reference: string } }>(
            `select public.admin_convert_intake_to_vehicle($1) as r`,
            [leadRow.id],
          )
        ).rows[0].r,
      adminId,
    )
    expect(converted.reference).toMatch(/^AA13-/)

    const draftVeh = (
      await db.query<{
        status: string
        ownership_type: string
        mandate_status: string
        seller_net_price_dzd: string
      }>(
        `select status, ownership_type, mandate_status, seller_net_price_dzd::text from public.vehicles where id = $1`,
        [converted.vehicle_id],
      )
    ).rows[0]
    expect(draftVeh.status).toBe('draft')
    expect(draftVeh.ownership_type).toBe('consignment')
    expect(draftVeh.mandate_status).toBe('active')
    expect(Number(draftVeh.seller_net_price_dzd)).toBe(7_200_000)

    // Sitemap includes /vendre & /ar/vendre
    const smRes = await handleSitemap(new Request('https://allianceauto13.dz/sitemap.xml'), {
      siteUrl: 'https://allianceauto13.dz',
      listPublicVehicles: async () => [],
      listActiveBrandSlugsWithStock: async () => [],
    })
    const xml = await smRes.text()
    expect(xml).toContain('https://allianceauto13.dz/vendre')
    expect(xml).toContain('https://allianceauto13.dz/ar/vendre')
  })
})
