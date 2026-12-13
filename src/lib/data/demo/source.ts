/**
 * DEV fallback when Supabase is not configured: an in-memory mirror of supabase/seed.sql that
 * syncs live with the dev admin stores (settings, vehicles, social, banners, testimonials) so
 * edits in /admin/contenu or /admin/reglages (and demo purge) appear immediately on the site.
 * Never bundled in production builds.
 */
import {
  devGetSettingsSnapshot,
  devListPublicHeroBanners,
  devListPublicSocial,
  devListPublicTestimonials,
} from '@/lib/dev/adminPhase8Store'
import { devListPublicCatalogueVehicles } from '@/lib/dev/adminVehiclesStore'
import type { PublicSiteSettingsRow } from '@/types/database'

import type { CatalogueSnapshot, VehicleDetail } from '../types'
import {
  DEMO_BRANDS,
  DEMO_FEATURES,
  DEMO_IMAGES,
  DEMO_MODELS,
  DEMO_VEHICLE_FEATURES,
  DEMO_VIDEOS,
  DEMO_WILAYAS,
} from './dataset'

export function demoSettings(base: PublicSiteSettingsRow): PublicSiteSettingsRow {
  const s = devGetSettingsSnapshot()
  return {
    ...base,
    business_name: s.business_name,
    logo_path: s.logo_path,
    phone: s.phone,
    whatsapp: s.whatsapp,
    email: s.email,
    address_fr: s.address_fr,
    address_ar: s.address_ar,
    wilaya_code: s.wilaya_code,
    map_url: s.map_url,
    hours: s.hours,
    socials: s.socials,
    default_language: s.default_language,
    demo_mode: s.demo_mode,
    homepage: s.homepage,
    pages: s.pages,
    financing_note_enabled: s.financing_note_enabled,
  }
}

export async function fetchCatalogue(): Promise<CatalogueSnapshot> {
  const demoOn = devGetSettingsSnapshot().demo_mode
  const vehicles = await devListPublicCatalogueVehicles(demoOn)
  return { vehicles, brands: DEMO_BRANDS, models: DEMO_MODELS }
}

export async function fetchVehicleBySlug(slug: string): Promise<VehicleDetail | null> {
  const demoOn = devGetSettingsSnapshot().demo_mode
  const vehicles = await devListPublicCatalogueVehicles(demoOn)
  const vehicle = vehicles.find((v) => v.slug === slug)
  if (!vehicle) return null
  const featureIds = new Set(DEMO_VEHICLE_FEATURES.filter((f) => f.vehicle_id === vehicle.id).map((f) => f.feature_id))
  return {
    vehicle,
    images: DEMO_IMAGES.filter((i) => i.vehicle_id === vehicle.id).sort((a, b) => a.sort_order - b.sort_order),
    videos: DEMO_VIDEOS.filter((v) => v.vehicle_id === vehicle.id),
    features: DEMO_FEATURES.filter((f) => featureIds.has(f.id)),
  }
}

export async function fetchSlugByReference(reference: string): Promise<string | null> {
  const demoOn = devGetSettingsSnapshot().demo_mode
  const vehicles = await devListPublicCatalogueVehicles(demoOn)
  return vehicles.find((v) => v.reference === reference)?.slug ?? null
}

export async function fetchSocialContent() {
  return devListPublicSocial()
}

export async function fetchHeroBanner() {
  return devListPublicHeroBanners()[0] ?? null
}

export async function fetchTestimonials() {
  return devListPublicTestimonials()
}

export async function fetchWilayas() {
  return DEMO_WILAYAS
}
