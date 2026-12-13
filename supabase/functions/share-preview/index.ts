import { serviceClient, siteUrl } from '../_shared/env.ts'
import { handleSharePreview, type PublicShareVehicle } from '../_shared/share-preview.ts'

const db = serviceClient()

Deno.serve((req) =>
  handleSharePreview(req, {
    siteUrl: siteUrl() || 'https://allianceauto13.dz',
    supabaseUrl: Deno.env.get('SUPABASE_URL'),
    findPublicVehicle: async ({ reference, slug }) => {
      let q = db
        .from('public_vehicles')
        .select(
          'id, reference, slug, brand_name, model_name, version, year, condition, mileage_km, fuel, transmission, color_ext, price_dzd, price_type, status, description_fr, cover_path',
        )
      if (reference) q = q.eq('reference', reference)
      else if (slug) q = q.eq('slug', slug)
      else return null

      const { data, error } = await q.maybeSingle()
      if (error || !data) return null
      return data as unknown as PublicShareVehicle
    },
    getPublicSettings: async () => {
      const { data } = await db.from('public_site_settings').select('business_name, logo_path').limit(1).maybeSingle()
      return {
        business_name: data?.business_name || 'ALLIANCE AUTO 13',
        logo_path: data?.logo_path ?? null,
      }
    },
  }),
)
