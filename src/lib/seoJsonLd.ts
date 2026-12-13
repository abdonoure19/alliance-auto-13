import type { OpeningHours, PublicSiteSettingsRow, PublicVehicleRow } from '../types/database'
import type { VehicleImage } from './data/types'
import { mediaUrl } from './supabase'

const ENV_SITE_URL = (import.meta.env.VITE_SITE_URL ?? '').replace(/\/+$/, '')

export function resolveSiteOrigin(): string {
  if (ENV_SITE_URL) return ENV_SITE_URL
  if (typeof window !== 'undefined' && window.location?.origin) return window.location.origin
  return ''
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

const FUEL_LABELS: Record<string, Record<'fr' | 'ar', string>> = {
  essence: { fr: 'Essence', ar: 'بنزين' },
  diesel: { fr: 'Diesel', ar: 'ديزل' },
  gpl: { fr: 'GPL', ar: 'غاز' },
  hybride: { fr: 'Hybride', ar: 'هجين' },
  electrique: { fr: 'Électrique', ar: 'كهربائية' },
}

const TRANS_LABELS: Record<string, Record<'fr' | 'ar', string>> = {
  manuelle: { fr: 'Manuelle', ar: 'يدوية' },
  automatique: { fr: 'Automatique', ar: 'أوتوماتيكية' },
}

function toAbsUrl(src: string | null | undefined, siteOrigin: string): string | null {
  if (!src) return null
  if (/^https?:\/\//i.test(src)) return src
  if (src.startsWith('/') && siteOrigin) return `${siteOrigin.replace(/\/+$/, '')}${src}`
  return null
}

/**
 * Schema.org AutoDealer JSON-LD built strictly from non-empty `site_settings` fields.
 * Never invents missing phone numbers, addresses, hours, or social profiles.
 */
export function buildAutoDealerJsonLd(
  settings: PublicSiteSettingsRow,
  siteOrigin: string,
  lang: 'fr' | 'ar',
): Record<string, unknown> {
  const cleanOrigin = siteOrigin.replace(/\/+$/, '')
  const doc: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    name: settings.business_name,
    url: cleanOrigin ? `${cleanOrigin}${lang === 'ar' ? '/ar' : '/'}` : undefined,
  }

  const logoUrl = toAbsUrl(mediaUrl(settings.logo_path, 'site-media'), cleanOrigin)
  if (logoUrl) {
    doc.image = logoUrl
    doc.logo = logoUrl
  }

  if (settings.phone?.trim()) doc.telephone = settings.phone.trim()
  if (settings.email?.trim()) doc.email = settings.email.trim()

  const street = (lang === 'ar' ? settings.address_ar || settings.address_fr : settings.address_fr || settings.address_ar)?.trim()
  const region = settings.wilaya_code?.trim()
  if (street || region) {
    doc.address = {
      '@type': 'PostalAddress',
      ...(street ? { streetAddress: street } : {}),
      ...(region ? { addressRegion: region } : {}),
      addressCountry: 'DZ',
    }
  }

  const sameAs = Object.values(settings.socials ?? {})
    .map((v) => v?.trim())
    .filter((v): v is string => Boolean(v && /^https?:\/\//i.test(v)))
  if (sameAs.length > 0) doc.sameAs = sameAs

  const hoursSpecs: Record<string, unknown>[] = []
  for (let d = 0; d < DAY_NAMES.length; d++) {
    const key = String(d) as keyof OpeningHours
    const ranges = settings.hours?.[key]
    if (!Array.isArray(ranges)) continue
    for (const r of ranges) {
      if (r?.open && r?.close) {
        hoursSpecs.push({
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: DAY_NAMES[d],
          opens: r.open,
          closes: r.close,
        })
      }
    }
  }
  if (hoursSpecs.length > 0) doc.openingHoursSpecification = hoursSpecs

  return doc
}

/**
 * Schema.org Car + Offer JSON-LD for individual vehicle pages.
 */
export function buildCarOfferJsonLd(params: {
  vehicle: PublicVehicleRow
  images: VehicleImage[]
  siteOrigin: string
  vehiclePath: string
  lang: 'fr' | 'ar'
}): Record<string, unknown> {
  const { vehicle, images, siteOrigin, vehiclePath, lang } = params
  const cleanOrigin = siteOrigin.replace(/\/+$/, '')
  const canonicalUrl = cleanOrigin ? `${cleanOrigin}${vehiclePath}` : vehiclePath
  const name = [vehicle.brand_name, vehicle.model_name, vehicle.version, vehicle.year].filter(Boolean).join(' ')

  const absImages = images
    .map((img) => toAbsUrl(mediaUrl(img.storage_path, 'vehicle-media'), cleanOrigin))
    .filter((u): u is string => Boolean(u))
  if (absImages.length === 0) {
    const coverAbs = toAbsUrl(mediaUrl(vehicle.cover_path, 'vehicle-media'), cleanOrigin)
    if (coverAbs) absImages.push(coverAbs)
  }

  const availability =
    vehicle.status === 'sold'
      ? 'https://schema.org/SoldOut'
      : vehicle.status === 'reserved'
        ? 'https://schema.org/LimitedAvailability'
        : 'https://schema.org/InStock'

  return {
    '@context': 'https://schema.org',
    '@type': 'Car',
    name,
    url: canonicalUrl,
    brand: { '@type': 'Brand', name: vehicle.brand_name },
    ...(vehicle.model_name ? { model: vehicle.model_name } : {}),
    ...(vehicle.year ? { vehicleModelDate: String(vehicle.year) } : {}),
    ...(vehicle.mileage_km != null && vehicle.condition !== 'new'
      ? { mileageFromOdometer: { '@type': 'QuantitativeValue', value: vehicle.mileage_km, unitCode: 'KMT' } }
      : {}),
    ...(vehicle.fuel ? { fuelType: FUEL_LABELS[vehicle.fuel]?.[lang] ?? vehicle.fuel } : {}),
    ...(vehicle.transmission ? { vehicleTransmission: TRANS_LABELS[vehicle.transmission]?.[lang] ?? vehicle.transmission } : {}),
    ...(vehicle.color_ext ? { color: vehicle.color_ext } : {}),
    ...(absImages.length > 0 ? { image: absImages } : {}),
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'DZD',
      ...(vehicle.price_type !== 'on_request' && vehicle.price_dzd != null ? { price: vehicle.price_dzd } : {}),
      availability,
      itemCondition: vehicle.condition === 'new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
    },
  }
}

export function buildBreadcrumbJsonLd(items: { name: string; path: string }[], siteOrigin: string): Record<string, unknown> {
  const cleanOrigin = siteOrigin.replace(/\/+$/, '')
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: cleanOrigin ? `${cleanOrigin}${item.path}` : item.path,
    })),
  }
}
