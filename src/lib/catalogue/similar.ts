import type { CatalogueVehicle } from '@/lib/data/types'

/**
 * Same body type, price within ±20 %, never the current vehicle nor sold ones, closest price first.
 * When nothing matches (e.g. a sold vehicle whose buyers need alternatives), falls back to the
 * closest prices — same body type first — so "Véhicules similaires" is never an empty promise.
 */
export function similarVehicles(all: CatalogueVehicle[], v: CatalogueVehicle, max = 4): CatalogueVehicle[] {
  const price = v.price_dzd
  const gap = (o: CatalogueVehicle) => (price && o.price_dzd ? Math.abs(o.price_dzd - price) / price : 1)
  const pool = all.filter((o) => o.id !== v.id && o.status !== 'sold')
  const strict = pool
    .filter((o) => o.body_type === v.body_type)
    .filter((o) => !price || !o.price_dzd || (o.price_dzd >= price * 0.8 && o.price_dzd <= price * 1.2))
    .sort((a, b) => gap(a) - gap(b))
  if (strict.length) return strict.slice(0, max)
  const sameBody = (o: CatalogueVehicle) => (o.body_type === v.body_type ? 0 : 1)
  return [...pool].sort((a, b) => sameBody(a) - sameBody(b) || gap(a) - gap(b)).slice(0, max)
}
