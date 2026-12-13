// Checkpoint Phase 8: Content (testimonials consent), Detailed Analytics RPC + role scoping,
// CSV injection safety, Settings RLS guard, tiktok-oembed edge handler, and admin_purge_demo_data.
import { beforeAll, describe, expect, it } from 'vitest'

import { buildCsv, escapeCsvCell } from '../../src/lib/csvExport.ts'
import { handleTiktokOembed } from '../functions/_shared/tiktok-oembed.ts'
import { handleTrackEvent } from '../functions/_shared/track-event.ts'
import { asRole, createTestDb, serviceRpc, type TestDb } from './db.ts'

let db: TestDb
let ownerId: string
let adminId: string
let sales1Id: string
let sales2Id: string
let contentId: string
let vehicleRealId: string

beforeAll(async () => {
  db = await createTestDb()

  ownerId = (
    await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data) values ('o8@aa13.test', '{"role":"owner"}') returning id`,
    )
  ).rows[0].id
  adminId = (
    await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data) values ('a8@aa13.test', '{"role":"admin"}') returning id`,
    )
  ).rows[0].id
  sales1Id = (
    await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data) values ('s8a@aa13.test', '{"role":"sales"}') returning id`,
    )
  ).rows[0].id
  sales2Id = (
    await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data) values ('s8b@aa13.test', '{"role":"sales"}') returning id`,
    )
  ).rows[0].id
  contentId = (
    await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data) values ('c8@aa13.test', '{"role":"content"}') returning id`,
    )
  ).rows[0].id

  const brandId = (await db.query<{ id: string }>(`select id from public.brands limit 1`)).rows[0].id
  const modelId = (await db.query<{ id: string }>(`select id from public.models where brand_id = $1 limit 1`, [brandId])).rows[0].id

  vehicleRealId = (
    await db.query<{ id: string }>(
      `insert into public.vehicles
         (reference, slug, brand_id, model_id, condition, status, year, mileage_km, price_dzd, fuel, transmission, is_demo)
       values ('AA13-9001', 'real-vehicle-9001', $1, $2, 'used', 'draft', 2023, 25000, 5200000, 'essence', 'automatique', false)
       returning id`,
      [brandId, modelId],
    )
  ).rows[0].id

  for (let i = 0; i < 4; i++) {
    await db.query(
      `insert into public.vehicle_images (vehicle_id, storage_path, is_cover, sort_order)
       values ($1, $2, $3, $4)`,
      [vehicleRealId, `real/${vehicleRealId}/${i}.webp`, i === 0, i],
    )
  }
  await db.query(`update public.vehicles set status = 'available' where id = $1`, [vehicleRealId])
})

describe('Checkpoint Phase 8 — Testimonials & site_settings RLS guard', () => {
  it('blocks publishing a testimonial without consent_given = true and allows with consent', async () => {
    await asRole(
      db,
      'authenticated',
      async () => {
        await expect(
          db.query(
            `insert into public.testimonials (author_name, city, rating, body_fr, consent_given, is_published)
             values ('Client Sans Accord', 'Tlemcen', 5, 'Super voiture', false, true)`,
          ),
        ).rejects.toThrow(/testimonials_consent_to_publish/)

        const res = await db.query<{ id: string; is_published: boolean }>(
          `insert into public.testimonials (author_name, city, rating, body_fr, consent_given, is_published)
           values ('Client Avec Accord', 'Tlemcen', 5, 'Service impeccable', true, true)
           returning id, is_published`,
        )
        expect(res.rows[0].is_published).toBe(true)
      },
      contentId,
    )
  })

  it('restricts site_settings identity/demo changes to owner while letting admin/content edit homepage/pages', async () => {
    // sales cannot update anything in site_settings (RLS filters row out -> 0 affected)
    await asRole(
      db,
      'authenticated',
      async () => {
        const res = await db.query(`update public.site_settings set business_name = 'Hijack' where id = 1`)
        expect(res.affectedRows).toBe(0)
      },
      sales1Id,
    )
    const afterSales = (await db.query<{ business_name: string }>(`select business_name from public.site_settings where id = 1`)).rows[0]
    expect(afterSales.business_name).not.toBe('Hijack')

    // admin / content cannot modify phone or demo_mode
    await asRole(
      db,
      'authenticated',
      async () => {
        await expect(
          db.query(`update public.site_settings set phone = '+213555000000' where id = 1`),
        ).rejects.toThrow(/forbidden_settings_change/)
        await expect(
          db.query(`update public.site_settings set demo_mode = false where id = 1`),
        ).rejects.toThrow(/forbidden_settings_change/)

        // Allowed: update homepage
        await db.query(
          `update public.site_settings set homepage = jsonb_set(homepage, '{hero,fr,headline}', '"Titre Test"') where id = 1`,
        )
      },
      contentId,
    )

    // admin also blocked from changing phone
    await asRole(
      db,
      'authenticated',
      async () => {
        await expect(
          db.query(`update public.site_settings set phone = '+213555111111' where id = 1`),
        ).rejects.toThrow(/forbidden_settings_change/)
      },
      adminId,
    )

    // owner can edit identity/phone/hours
    await asRole(
      db,
      'authenticated',
      async () => {
        await db.query(`update public.site_settings set phone = '+213550123456' where id = 1`)
        const row = (await db.query<{ phone: string }>(`select phone from public.site_settings where id = 1`)).rows[0]
        expect(row.phone).toBe('+213550123456')
      },
      ownerId,
    )
  })
})

describe('Checkpoint Phase 8 — admin_analytics_report role scoping & metrics', () => {
  beforeAll(async () => {
    const rpc = serviceRpc(db)
    const deps = { rpc, secret: 'phase8-salt', siteHost: 'alliance.test' }
    const trackRes = await handleTrackEvent(
      new Request('https://x/functions/v1/track-event', {
        method: 'POST',
        headers: { 'content-type': 'text/plain', 'x-forwarded-for': '192.0.2.88' },
        body: JSON.stringify({
          events: [
            {
              session_id: '11111111-1111-4111-8111-111111111111',
              language: 'fr',
              device: 'mobile',
              event: 'vehicle_view',
              vehicle_id: vehicleRealId,
              path: '/vehicules/real-vehicle-9001',
            },
            {
              session_id: '11111111-1111-4111-8111-111111111111',
              language: 'fr',
              device: 'mobile',
              event: 'whatsapp_click',
              vehicle_id: vehicleRealId,
              path: '/vehicules/real-vehicle-9001',
            },
            {
              session_id: '22222222-2222-4222-8222-222222222222',
              language: 'fr',
              device: 'desktop',
              event: 'vehicle_view',
              vehicle_id: vehicleRealId,
              path: '/vehicules/real-vehicle-9001',
            },
          ],
        }),
      }),
      deps,
    )
    expect(trackRes.status).toBe(200)

    const l1 = await rpc<{ lead_id: string }>('submit_lead', {
      p: {
        type: 'purchase',
        vehicle_id: vehicleRealId,
        full_name: 'Buyer One',
        phone: '+213551223344',
        source: 'tiktok',
      },
    })
    const l2 = await rpc<{ lead_id: string }>('submit_lead', {
      p: {
        type: 'info',
        vehicle_id: vehicleRealId,
        full_name: 'Buyer Two',
        phone: '+213551223355',
        source: 'instagram',
      },
    })

    await asRole(
      db,
      'authenticated',
      async () => {
        await db.query(`update public.leads set assigned_to = $1 where id = $2`, [sales1Id, l1.lead_id])
        await db.query(`update public.leads set assigned_to = $1 where id = $2`, [sales2Id, l2.lead_id])
        await db.query(`select public.admin_update_lead_status($1, 'converted', null, 5150000)`, [l1.lead_id])
      },
      ownerId,
    )
  })

  it('computes funnel, conversion rate, and declared sales accurately for owner', async () => {
    const report = await asRole(
      db,
      'authenticated',
      async () => {
        const start = new Date(Date.now() - 86_400_000).toISOString()
        const end = new Date(Date.now() + 86_400_000).toISOString()
        const r = await db.query<{ rep: Record<string, any> }>(`select public.admin_analytics_report($1, $2) as rep`, [
          start,
          end,
        ])
        return r.rows[0].rep
      },
      ownerId,
    )

    expect(report.role).toBe('owner')
    expect(report.kpis.sessions).toBeGreaterThanOrEqual(2)
    expect(report.kpis.vehicle_views).toBeGreaterThanOrEqual(2)
    expect(report.kpis.whatsapp_clicks).toBeGreaterThanOrEqual(1)
    expect(report.kpis.leads_converted).toBe(1)
    expect(Number(report.kpis.declared_sales_dzd)).toBe(5150000)
    expect(Number(report.kpis.conversion_rate)).toBeGreaterThan(0)
    expect(report.funnel.converted).toBe(1)
  })

  it('scopes sales to own leads/sales and content to traffic only', async () => {
    const start = new Date(Date.now() - 86_400_000).toISOString()
    const end = new Date(Date.now() + 86_400_000).toISOString()

    const sales2Rep = await asRole(
      db,
      'authenticated',
      async () =>
        (
          await db.query<{ rep: Record<string, any> }>(`select public.admin_analytics_report($1, $2) as rep`, [
            start,
            end,
          ])
        ).rows[0].rep,
      sales2Id,
    )
    expect(sales2Rep.kpis.leads_total).toBe(1)
    expect(sales2Rep.kpis.leads_converted).toBe(0)
    expect(Number(sales2Rep.kpis.declared_sales_dzd)).toBe(0)

    const contentRep = await asRole(
      db,
      'authenticated',
      async () =>
        (
          await db.query<{ rep: Record<string, any> }>(`select public.admin_analytics_report($1, $2) as rep`, [
            start,
            end,
          ])
        ).rows[0].rep,
      contentId,
    )
    expect(contentRep.kpis.vehicle_views).toBeGreaterThanOrEqual(2)
    expect(contentRep.kpis.leads_total).toBe(0)
    expect(Number(contentRep.kpis.declared_sales_dzd)).toBe(0)
  })
})

describe('Checkpoint Phase 8 — admin_purge_demo_data()', () => {
  it('forbids admin, sales, and content from purging demo data', async () => {
    for (const actor of [adminId, sales1Id, contentId]) {
      await asRole(
        db,
        'authenticated',
        async () => {
          await expect(db.query(`select public.admin_purge_demo_data()`)).rejects.toThrow(/forbidden/)
        },
        actor,
      )
    }
  })

  it('allows owner to purge demo vehicles & social content while preserving real vehicles', async () => {
    const demoBefore = (await db.query<{ c: string }>(`select count(*)::text as c from public.vehicles where is_demo`)).rows[0]
      .c
    expect(Number(demoBefore)).toBeGreaterThan(0)

    const result = await asRole(
      db,
      'authenticated',
      async () =>
        (await db.query<{ r: { vehicles_deleted: number; social_deleted: number } }>(`select public.admin_purge_demo_data() as r`))
          .rows[0].r,
      ownerId,
    )

    expect(result.vehicles_deleted).toBe(Number(demoBefore))
    const demoAfter = (await db.query<{ c: string }>(`select count(*)::text as c from public.vehicles where is_demo`)).rows[0].c
    const realAfter = (
      await db.query<{ c: string }>(`select count(*)::text as c from public.vehicles where id = $1`, [vehicleRealId])
    ).rows[0].c
    const settingsRow = (await db.query<{ demo_mode: boolean }>(`select demo_mode from public.site_settings where id = 1`))
      .rows[0]

    expect(Number(demoAfter)).toBe(0)
    expect(Number(realAfter)).toBe(1)
    expect(settingsRow.demo_mode).toBe(false)
  })
})

describe('Checkpoint Phase 8 — tiktok-oembed edge handler & CSV security', () => {
  it('enforces auth, role guard, URL validation, and returns normalized oEmbed payload', async () => {
    const baseDeps = {
      getUser: async (jwt: string) => (jwt === 'good' ? { id: 'u-1' } : null),
      getActorRole: async () => 'content' as const,
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            title: 'Essai Golf 8 GTD',
            thumbnail_url: 'https://p16-sign.tiktokcdn.com/thumb.jpg',
            author_name: 'Alliance Auto 13',
          }),
          { status: 200 },
        ),
    }

    const r401 = await handleTiktokOembed(
      new Request('https://x/functions/v1/tiktok-oembed', { method: 'POST', body: '{}' }),
      baseDeps,
    )
    expect(r401.status).toBe(401)

    const r403 = await handleTiktokOembed(
      new Request('https://x/functions/v1/tiktok-oembed', {
        method: 'POST',
        headers: { authorization: 'Bearer good', 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://www.tiktok.com/@aa13/video/123' }),
      }),
      { ...baseDeps, getActorRole: async () => 'sales' },
    )
    expect(r403.status).toBe(403)

    const r400 = await handleTiktokOembed(
      new Request('https://x/functions/v1/tiktok-oembed', {
        method: 'POST',
        headers: { authorization: 'Bearer good', 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://evil.example.com/watch?v=1' }),
      }),
      baseDeps,
    )
    expect(r400.status).toBe(400)

    const r200 = await handleTiktokOembed(
      new Request('https://x/functions/v1/tiktok-oembed', {
        method: 'POST',
        headers: { authorization: 'Bearer good', 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://www.tiktok.com/@aa13/video/123456' }),
      }),
      baseDeps,
    )
    expect(r200.status).toBe(200)
    const body = await r200.json()
    expect(body).toMatchObject({
      ok: true,
      title: 'Essai Golf 8 GTD',
      thumbnail_url: 'https://p16-sign.tiktokcdn.com/thumb.jpg',
      author_name: 'Alliance Auto 13',
    })
  })

  it('escapes formula injection characters and adds UTF-8 BOM in CSV output', () => {
    expect(escapeCsvCell('=cmd|"/C calc"!A0')).toBe(`"'=cmd|""/C calc""!A0"`)
    expect(escapeCsvCell('+213550123456')).toBe(`'+213550123456`)
    expect(escapeCsvCell('-100')).toBe(`'-100`)
    expect(escapeCsvCell('@SUM(A1)')).toBe(`'@SUM(A1)`)
    expect(escapeCsvCell('Golf 8, "GTD"')).toBe(`"Golf 8, ""GTD"""`)

    const csv = buildCsv(['Col1', 'Col2'], [['=HYPERLINK("http://x")', 42]])
    expect(csv.startsWith('\uFEFFCol1,Col2\r\n')).toBe(true)
    expect(csv).toContain(`"'=HYPERLINK(""http://x"")",42`)
  })
})
