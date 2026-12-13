import { supabase } from '@/lib/supabase'

import type { CatalogueSnapshot, FeatureLite, VehicleDetail } from './types'

/**
 * Demo fallback: only in development and only while Supabase env vars are missing.
 * The dynamic import keeps the demo dataset out of production bundles.
 */
export const usesDemoData = import.meta.env.DEV && !supabase
const demo = () => import('./demo/source')

const BRAND_COLUMNS = 'id, name, slug, origin, sort_order'
const MODEL_COLUMNS = 'id, brand_id, name, slug, body_type'

export async function fetchCatalogue(): Promise<CatalogueSnapshot> {
  if (usesDemoData) return (await demo()).fetchCatalogue()
  if (!supabase) return { vehicles: [], brands: [], models: [] }
  const [vehicles, brands, models] = await Promise.all([
    supabase.from('public_vehicles').select('*').order('published_at', { ascending: false }),
    supabase.from('brands').select(BRAND_COLUMNS).eq('is_active', true).order('sort_order'),
    supabase.from('models').select(MODEL_COLUMNS).eq('is_active', true).order('name'),
  ])
  if (vehicles.error) throw vehicles.error
  if (brands.error) throw brands.error
  if (models.error) throw models.error
  return { vehicles: vehicles.data ?? [], brands: brands.data ?? [], models: models.data ?? [] }
}

let featuresPromise: Promise<FeatureLite[]> | null = null
function fetchFeatures(): Promise<FeatureLite[]> {
  if (!supabase) return Promise.resolve([])
  featuresPromise ??= (async () => {
    const { data, error } = await supabase!.from('features').select('id, key, category, label_fr, label_ar, sort_order')
    if (error) {
      featuresPromise = null
      throw error
    }
    return data ?? []
  })()
  return featuresPromise
}

/** Public vehicle page. `null` = not public (draft, archived, sold > 30 days) or unknown slug → 404. */
export async function fetchVehicleBySlug(slug: string): Promise<VehicleDetail | null> {
  if (usesDemoData) return (await demo()).fetchVehicleBySlug(slug)
  if (!supabase) return null
  const { data: vehicle, error } = await supabase.from('public_vehicles').select('*').eq('slug', slug).maybeSingle()
  if (error) throw error
  if (!vehicle) return null
  const [images, videos, links, features] = await Promise.all([
    supabase
      .from('vehicle_images')
      .select('id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar')
      .eq('vehicle_id', vehicle.id)
      .order('sort_order'),
    supabase
      .from('vehicle_videos')
      .select('id, kind, url, storage_path, thumbnail_path, sort_order')
      .eq('vehicle_id', vehicle.id)
      .order('sort_order'),
    supabase.from('vehicle_features').select('feature_id').eq('vehicle_id', vehicle.id),
    fetchFeatures(),
  ])
  if (images.error) throw images.error
  if (videos.error) throw videos.error
  if (links.error) throw links.error
  const ids = new Set((links.data ?? []).map((l) => l.feature_id))
  return {
    vehicle,
    images: images.data ?? [],
    videos: videos.data ?? [],
    features: features.filter((f) => ids.has(f.id)),
  }
}

export async function fetchSlugByReference(reference: string): Promise<string | null> {
  if (usesDemoData) return (await demo()).fetchSlugByReference(reference)
  if (!supabase) return null
  const { data, error } = await supabase.from('public_vehicles').select('slug').eq('reference', reference).maybeSingle()
  if (error) throw error
  return data?.slug ?? null
}
