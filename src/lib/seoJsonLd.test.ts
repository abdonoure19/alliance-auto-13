import { describe, expect, it } from 'vitest'

import type { PublicSiteSettingsRow, PublicVehicleRow } from '../types/database.ts'
import { buildAutoDealerJsonLd, buildBreadcrumbJsonLd, buildCarOfferJsonLd } from './seoJsonLd.ts'

const emptySettings: PublicSiteSettingsRow = {
  business_name: 'ALLIANCE AUTO 13',
  logo_path: null,
  phone: null,
  whatsapp: null,
  email: null,
  address_fr: null,
  address_ar: null,
  wilaya_code: null,
  map_url: null,
  hours: {},
  socials: {},
  default_language: 'fr',
  demo_mode: true,
  homepage: {},
  pages: {},
  financing_note_enabled: false,
}

describe('Phase 11 — JSON-LD builders (zero invented fields)', () => {
  it('omits empty contact/address/hours/socials from AutoDealer JSON-LD', () => {
    const doc = buildAutoDealerJsonLd(emptySettings, 'https://allianceauto13.dz', 'fr')
    expect(doc['@type']).toBe('AutoDealer')
    expect(doc.name).toBe('ALLIANCE AUTO 13')
    expect(doc).not.toHaveProperty('telephone')
    expect(doc).not.toHaveProperty('email')
    expect(doc).not.toHaveProperty('address')
    expect(doc).not.toHaveProperty('sameAs')
    expect(doc).not.toHaveProperty('openingHoursSpecification')
  })

  it('includes populated fields and hours from site_settings in AutoDealer JSON-LD', () => {
    const filled: PublicSiteSettingsRow = {
      ...emptySettings,
      phone: '+213550123456',
      email: 'contact@allianceauto13.dz',
      address_fr: 'Tlemcen',
      wilaya_code: '13',
      socials: { tiktok: 'https://www.tiktok.com/@aa13' },
      hours: { '0': [{ open: '09:00', close: '18:00' }] },
    }
    const doc = buildAutoDealerJsonLd(filled, 'https://allianceauto13.dz', 'fr')
    expect(doc.telephone).toBe('+213550123456')
    expect(doc.email).toBe('contact@allianceauto13.dz')
    expect(doc.address).toMatchObject({ '@type': 'PostalAddress', streetAddress: 'Tlemcen', addressRegion: '13', addressCountry: 'DZ' })
    expect(doc.sameAs).toEqual(['https://www.tiktok.com/@aa13'])
    expect(doc.openingHoursSpecification).toEqual([
      { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Sunday', opens: '09:00', closes: '18:00' },
    ])
  })

  it('builds Car + Offer and BreadcrumbList JSON-LD accurately', () => {
    const vehicle = {
      id: 'v1',
      reference: 'AA13-0001',
      slug: 'renault-clio-2023-aa13-0001',
      brand_id: 'b1',
      brand_name: 'Renault',
      brand_slug: 'renault',
      brand_origin: 'europe',
      model_id: 'm1',
      model_name: 'Clio',
      model_slug: 'clio',
      version: 'Evolution',
      year: 2023,
      condition: 'used',
      mileage_km: 28000,
      fuel: 'essence',
      transmission: 'manuelle',
      body_type: 'citadine',
      power_hp: 90,
      engine: '1.0 TCe',
      color_ext: 'Gris',
      color_int: null,
      doors: 5,
      seats: 5,
      origin: null,
      first_hand: true,
      wilaya_code: '13',
      price_dzd: 4_200_000,
      price_type: 'negotiable',
      status: 'available',
      is_featured: false,
      description_fr: null,
      description_ar: null,
      inspection_points: [],
      published_at: null,
      sold_at: null,
      is_demo: false,
      cover_path: '/demo/front.svg',
      second_image_path: null,
      image_count: 4,
    } satisfies PublicVehicleRow

    const car = buildCarOfferJsonLd({
      vehicle,
      images: [],
      siteOrigin: 'https://allianceauto13.dz',
      vehiclePath: `/vehicules/${vehicle.slug}`,
      lang: 'fr',
    })
    expect(car['@type']).toBe('Car')
    expect(car.brand).toEqual({ '@type': 'Brand', name: 'Renault' })
    expect(car.offers).toMatchObject({
      '@type': 'Offer',
      priceCurrency: 'DZD',
      price: 4_200_000,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/UsedCondition',
    })

    const bc = buildBreadcrumbJsonLd(
      [
        { name: 'Accueil', path: '/' },
        { name: 'Véhicules', path: '/vehicules' },
      ],
      'https://allianceauto13.dz',
    )
    expect(bc['@type']).toBe('BreadcrumbList')
    expect((bc.itemListElement as unknown[]).length).toBe(2)
  })
})
