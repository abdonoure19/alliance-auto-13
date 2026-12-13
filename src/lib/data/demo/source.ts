/**
 * DEV fallback when Supabase is not configured: an in-memory mirror of supabase/seed.sql that
 * applies the same visibility rules as the `public_vehicles` view (available / reserved, sold
 * for 30 days, demo rows only while demo_mode is on). Never bundled in production builds.
 */
import type { PublicSiteSettingsRow } from '@/types/database'
import { normalizeDzPhone } from '@/lib/phone'

import type { CatalogueSnapshot, CatalogueVehicle, VehicleDetail } from '../types'
import {
  DEMO_BRANDS,
  DEMO_FEATURES,
  DEMO_HOMEPAGE,
  DEMO_IMAGES,
  DEMO_MODELS,
  DEMO_SOCIAL,
  DEMO_VEHICLE_FEATURES,
  DEMO_VEHICLES,
  DEMO_VIDEOS,
  DEMO_WILAYAS,
} from './dataset'

const DAY = 86_400_000

/** Mirror of the seeded site_settings row: demo mode on, every contact field empty. */
export function demoSettings(base: PublicSiteSettingsRow): PublicSiteSettingsRow {
  return {
    ...base,
    demo_mode: true,
    homepage: DEMO_HOMEPAGE,
    // Test numbers from .env.local, DEV only (see .env.example). Empty → contact actions hidden.
    whatsapp: normalizeDzPhone(import.meta.env.VITE_DEV_WHATSAPP ?? '') ?? null,
    phone: normalizeDzPhone(import.meta.env.VITE_DEV_PHONE ?? '') ?? null,
  }
}

function isPublic(status: string, soldAt: string | null): boolean {
  if (status === 'available' || status === 'reserved') return true
  return status === 'sold' && !!soldAt && Date.now() - new Date(soldAt).getTime() <= 30 * DAY
}

let cache: CatalogueVehicle[] | null = null

function allPublicVehicles(): CatalogueVehicle[] {
  if (cache) return cache
  const now = Date.now()
  cache = DEMO_VEHICLES.map((v) => {
    const brand = DEMO_BRANDS.find((b) => b.id === v.brand_id)!
    const model = DEMO_MODELS.find((m) => m.id === v.model_id) ?? null
    const images = DEMO_IMAGES.filter((i) => i.vehicle_id === v.id).sort((a, b) => a.sort_order - b.sort_order)
    const cover = images.find((i) => i.is_cover) ?? images[0]
    const second = images.find((i) => i !== cover)
    const { published_minutes_ago, sold_days_ago, ...row } = v
    return {
      ...row,
      price_dzd: v.price_type === 'on_request' ? null : v.price_dzd,
      brand_name: brand.name,
      brand_slug: brand.slug,
      brand_origin: brand.origin,
      model_name: model?.name ?? null,
      model_slug: model?.slug ?? null,
      published_at: new Date(now - published_minutes_ago * 60_000).toISOString(),
      sold_at: sold_days_ago != null ? new Date(now - sold_days_ago * DAY).toISOString() : null,
      cover_path: cover?.storage_path ?? null,
      second_image_path: second?.storage_path ?? null,
      image_count: images.length,
    }
  }).filter((v) => isPublic(v.status, v.sold_at))
  return cache
}

const delay = <T,>(value: T) => new Promise<T>((r) => setTimeout(() => r(value), 150))

export function fetchCatalogue(): Promise<CatalogueSnapshot> {
  return delay({ vehicles: allPublicVehicles(), brands: DEMO_BRANDS, models: DEMO_MODELS })
}

export function fetchVehicleBySlug(slug: string): Promise<VehicleDetail | null> {
  const vehicle = allPublicVehicles().find((v) => v.slug === slug)
  if (!vehicle) return delay(null)
  const featureIds = new Set(DEMO_VEHICLE_FEATURES.filter((f) => f.vehicle_id === vehicle.id).map((f) => f.feature_id))
  return delay({
    vehicle,
    images: DEMO_IMAGES.filter((i) => i.vehicle_id === vehicle.id).sort((a, b) => a.sort_order - b.sort_order),
    videos: DEMO_VIDEOS.filter((v) => v.vehicle_id === vehicle.id),
    features: DEMO_FEATURES.filter((f) => featureIds.has(f.id)),
  })
}

export function fetchSlugByReference(reference: string): Promise<string | null> {
  return delay(allPublicVehicles().find((v) => v.reference === reference)?.slug ?? null)
}

/** Seeded demo social_content (no banners, no testimonials in the seed). */
export function fetchSocialContent() {
  return delay([...DEMO_SOCIAL].sort((a, b) => a.sort_order - b.sort_order))
}

export async function fetchWilayas() {
  return DEMO_WILAYAS
}
