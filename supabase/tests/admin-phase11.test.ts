// Criterion 11: share-preview OG/JSON-LD/crawler vs human redirect + 404 on draft/archived/missing,
// and dynamic bilingual sitemap XML exclusion of draft/archived/demo-off vehicles.
import { beforeAll, describe, expect, it } from 'vitest'

import { handleSharePreview, type PublicShareVehicle } from '../functions/_shared/share-preview.ts'
import { handleSitemap, type SitemapVehicle } from '../functions/_shared/sitemap.ts'
import { asRole, createTestDb, type TestDb } from './db.ts'

let db: TestDb
let ownerId: string
let brandId: string
let modelId: string
let draftRef: string
let archivedRef: string
let pubSlug: string
let pubRef: string

beforeAll(async () => {
  db = await createTestDb()
  ownerId = (
    await db.query<{ id: string }>(
      `insert into auth.users (email, raw_app_meta_data) values ('o11@aa13.test', '{"role":"owner"}') returning id`,
    )
  ).rows[0].id
  brandId = (await db.query<{ id: string }>(`select id from public.brands limit 1`)).rows[0].id
  modelId = (await db.query<{ id: string }>(`select id from public.models where brand_id = $1 limit 1`, [brandId])).rows[0].id

  const firstPub = (
    await db.query<{ reference: string; slug: string }>(
      `select reference, slug from public.public_vehicles where status = 'available' and price_dzd is not null limit 1`,
    )
  ).rows[0]
  pubRef = firstPub.reference
  pubSlug = firstPub.slug

  const draft = (
    await db.query<{ reference: string }>(
      `insert into public.vehicles (brand_id, model_id, year, condition, mileage_km, fuel, transmission, price_dzd, status)
       values ($1, $2, 2024, 'used', 10000, 'essence', 'automatique', 4500000, 'draft') returning reference`,
      [brandId, modelId],
    )
  ).rows[0]
  draftRef = draft.reference

  const archived = (
    await db.query<{ reference: string }>(
      `insert into public.vehicles (brand_id, model_id, year, condition, mileage_km, fuel, transmission, price_dzd, status)
       values ($1, $2, 2021, 'used', 65000, 'diesel', 'manuelle', 3100000, 'archived') returning reference`,
      [brandId, modelId],
    )
  ).rows[0]
  archivedRef = archived.reference
})

function shareDeps() {
  return {
    siteUrl: 'https://allianceauto13.dz',
    supabaseUrl: 'https://proj.supabase.co',
    findPublicVehicle: async ({ reference, slug }: { reference?: string; slug?: string }) =>
      asRole(db, 'anon', async () => {
        const res = await db.query<PublicShareVehicle>(
          `select id, reference, slug, brand_name, model_name, version, year, condition, mileage_km, fuel, transmission, color_ext, price_dzd::int, price_type, status, description_fr, cover_path
           from public.public_vehicles
           where ${reference ? 'reference = $1' : 'slug = $1'}
           limit 1`,
          [reference ?? slug],
        )
        return res.rows[0] ?? null
      }),
    getPublicSettings: async () =>
      asRole(db, 'anon', async () => {
        const res = await db.query<{ business_name: string; logo_path: string | null }>(
          `select business_name, logo_path from public.public_site_settings limit 1`,
        )
        return res.rows[0]
      }),
  }
}

describe('Criterion 11 — share-preview Edge Function', () => {
  it('serves 200 HTML with OG tags, DA price, and Car/Offer JSON-LD without redirect for crawlers', async () => {
    const res = await handleSharePreview(
      new Request(`https://x/functions/v1/share-preview?ref=${pubRef}`, {
        headers: { 'user-agent': 'WhatsApp/2.23.20 A' },
      }),
      shareDeps(),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')

    const html = await res.text()
    expect(html).toContain('<meta property="og:title"')
    expect(html).toContain('<meta property="og:image"')
    expect(html).toContain('DA (')
    expect(html).toContain('"@type":"Car"')
    expect(html).toContain('"priceCurrency":"DZD"')
    expect(html).not.toContain('http-equiv="refresh"')
    expect(html).not.toContain('window.location.replace')
  })

  it('redirects human browsers to /vehicules/:slug preserving attribution params and supports /v/:ref path', async () => {
    const res = await handleSharePreview(
      new Request(`https://allianceauto13.dz/v/${pubRef}?src=tiktok&utm_campaign=promo13`, {
        headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) Safari/604.1' },
      }),
      shareDeps(),
    )
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain(`https://allianceauto13.dz/vehicules/${pubSlug}?src=tiktok&amp;utm_campaign=promo13`)
    expect(html).toContain('window.location.replace(')
  })

  it('returns 404 for draft, archived, and unknown references', async () => {
    for (const ref of [draftRef, archivedRef, 'AA13-9999']) {
      const res = await handleSharePreview(
        new Request(`https://x/functions/v1/share-preview?ref=${ref}`, {
          headers: { 'user-agent': 'facebookexternalhit/1.1' },
        }),
        shareDeps(),
      )
      expect(res.status).toBe(404)
    }
  })
})

describe('Phase 11 — dynamic sitemap XML & hreflang', () => {
  it('generates bilingual sitemap XML with hreflang and excludes draft/archived and demo-off vehicles', async () => {
    const deps = {
      siteUrl: 'https://allianceauto13.dz',
      listPublicVehicles: () =>
        asRole(db, 'anon', async () => {
          const r = await db.query<SitemapVehicle>(`select slug, published_at::text, brand_slug from public.public_vehicles`)
          return r.rows
        }),
      listActiveBrandSlugsWithStock: () =>
        asRole(db, 'anon', async () => {
          const r = await db.query<{ brand_slug: string }>(
            `select distinct brand_slug from public.public_vehicles where status in ('available', 'reserved')`,
          )
          return r.rows.map((x) => x.brand_slug)
        }),
    }

    const res = await handleSitemap(new Request('https://x/functions/v1/sitemap'), deps)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/xml')

    const xml = await res.text()
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(xml).toContain(`<loc>https://allianceauto13.dz/vehicules/${pubSlug}</loc>`)
    expect(xml).toContain(`<loc>https://allianceauto13.dz/ar/vehicules/${pubSlug}</loc>`)
    expect(xml).toContain('hreflang="fr"')
    expect(xml).toContain('hreflang="ar"')
    expect(xml).toContain('hreflang="x-default"')
    expect(xml).not.toContain('/admin')
    expect(xml).not.toContain(draftRef.toLowerCase())
    expect(xml).not.toContain(archivedRef.toLowerCase())

    // Disable demo_mode -> demo vehicles disappear from sitemap automatically
    await asRole(db, 'authenticated', () => db.query(`update public.site_settings set demo_mode = false where id = 1`), ownerId)
    const resNoDemo = await handleSitemap(new Request('https://x/functions/v1/sitemap'), deps)
    const xmlNoDemo = await resNoDemo.text()
    expect(xmlNoDemo).not.toContain(pubSlug)
  })
})
