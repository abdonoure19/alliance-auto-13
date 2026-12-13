import { serviceClient, siteUrl } from '../_shared/env.ts'
import { handleSitemap, type SitemapVehicle } from '../_shared/sitemap.ts'

const db = serviceClient()

Deno.serve((req) =>
  handleSitemap(req, {
    siteUrl: siteUrl() || 'https://allianceauto13.dz',
    listPublicVehicles: async () => {
      const { data } = await db
        .from('public_vehicles')
        .select('slug, published_at, brand_slug')
        .order('published_at', { ascending: false })
        .limit(2000)
      return (data ?? []) as unknown as SitemapVehicle[]
    },
    listActiveBrandSlugsWithStock: async () => {
      const { data } = await db
        .from('public_vehicles')
        .select('brand_slug')
        .in('status', ['available', 'reserved'])
      return Array.from(new Set((data ?? []).map((r) => String(r.brand_slug)).filter(Boolean)))
    },
  }),
)
