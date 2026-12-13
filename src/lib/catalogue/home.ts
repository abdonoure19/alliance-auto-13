import type { BrandLite, CatalogueVehicle } from '@/lib/data/types'

const DAY = 86_400_000

/** Listed vehicles = public and not sold (sold ones only live on their own page for 30 days). */
export const inStock = (vehicles: CatalogueVehicle[]) => vehicles.filter((v) => v.status !== 'sold')

const publishedTime = (v: CatalogueVehicle) => (v.published_at ? new Date(v.published_at).getTime() : 0)

export const byNewest = (a: CatalogueVehicle, b: CatalogueVehicle) => publishedTime(b) - publishedTime(a)

/** Published within the last 7 days → "Nouveau" badge. */
export const isRecent = (v: CatalogueVehicle, now = Date.now()) =>
  !!v.published_at && now - publishedTime(v) <= 7 * DAY

export function featuredVehicles(vehicles: CatalogueVehicle[], featuredOrder?: string[]) {
  const rank = new Map((featuredOrder ?? []).map((id, idx) => [id, idx]))
  return inStock(vehicles)
    .filter((v) => v.is_featured)
    .sort((a, b) => {
      const ra = rank.get(a.id)
      const rb = rank.get(b.id)
      if (ra != null && rb != null) return ra - rb
      if (ra != null) return -1
      if (rb != null) return 1
      return byNewest(a, b)
    })
}

export interface BrandStock {
  brand: BrandLite
  count: number
}

/** Brands with at least one available or reserved vehicle, most stocked first. */
export function brandStock(vehicles: CatalogueVehicle[], brands: BrandLite[]): BrandStock[] {
  const counts = new Map<string, number>()
  for (const v of inStock(vehicles)) counts.set(v.brand_id, (counts.get(v.brand_id) ?? 0) + 1)
  return brands
    .filter((b) => counts.has(b.id))
    .map((brand) => ({ brand, count: counts.get(brand.id)! }))
    .sort((a, b) => b.count - a.count || a.brand.name.localeCompare(b.brand.name))
}
