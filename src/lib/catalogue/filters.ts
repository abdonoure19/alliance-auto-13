import type { CatalogueVehicle } from '@/lib/data/types'
import type { BodyType, Fuel, Transmission, VehicleCondition } from '@/types/database'

export const PAGE_SIZE = 12

export const SORTS = ['recent', 'price_asc', 'price_desc', 'km_asc', 'year_desc'] as const
export type SortKey = (typeof SORTS)[number]

export const FUELS: Fuel[] = ['essence', 'diesel', 'gpl', 'hybride', 'electrique']
export const TRANSMISSIONS: Transmission[] = ['manuelle', 'automatique']
export const BODIES: BodyType[] = [
  'citadine',
  'compacte',
  'berline',
  'suv',
  'break',
  'monospace',
  'pickup',
  'utilitaire',
  'coupe',
  'cabriolet',
]
export const AVAILABILITY = ['available', 'reserved'] as const
export type Availability = (typeof AVAILABILITY)[number]
export const KM_STEPS = [20_000, 50_000, 100_000, 150_000, 200_000] as const

export interface Filters {
  q: string
  condition: VehicleCondition | null
  brands: string[]
  model: string | null
  priceMin: number | null
  priceMax: number | null
  yearMin: number | null
  yearMax: number | null
  kmMax: number | null
  fuels: Fuel[]
  transmissions: Transmission[]
  bodies: BodyType[]
  availability: Availability[]
  sort: SortKey
  pages: number
}

export type FilterKey = Exclude<keyof Filters, 'sort' | 'pages'>

export const DEFAULT_FILTERS: Filters = {
  q: '',
  condition: null,
  brands: [],
  model: null,
  priceMin: null,
  priceMax: null,
  yearMin: null,
  yearMax: null,
  kmMax: null,
  fuels: [],
  transmissions: [],
  bodies: [],
  availability: [],
  sort: 'recent',
  pages: 1,
}

/** Filters imposed by the route (/neufs, /occasions, /marques/:brand): hidden from the UI and the URL. */
export type LockedFilters = Partial<Pick<Filters, 'condition' | 'brands'>>

// --- URL <-> Filters -------------------------------------------------------------------------
// French, readable keys: ?marque=toyota&max=4000000&carburant=diesel,hybride&sort=price_asc&page=2

const CONDITION_PARAM: Record<VehicleCondition, string> = { new: 'neuf', used: 'occasion' }
const AVAILABILITY_PARAM: Record<Availability, string> = { available: 'disponible', reserved: 'reserve' }

const list = (v: string | null) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : [])
const int = (v: string | null, min = 0) => {
  if (!v) return null
  const n = Number.parseInt(v.replace(/\D/g, ''), 10)
  return Number.isFinite(n) && n >= min ? n : null
}
const pickAll = <T extends string>(values: string[], allowed: readonly T[]) =>
  values.filter((v): v is T => (allowed as readonly string[]).includes(v))
const invert = <K extends string>(map: Record<K, string>) =>
  Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k])) as Record<string, K>

export function parseFilters(params: URLSearchParams, locked: LockedFilters = {}): Filters {
  const conditionByParam = invert(CONDITION_PARAM)
  const availabilityByParam = invert(AVAILABILITY_PARAM)
  const sort = params.get('sort')
  const brands = list(params.get('marque'))
  return {
    q: (params.get('q') ?? '').slice(0, 80),
    condition: locked.condition ?? conditionByParam[params.get('etat') ?? ''] ?? null,
    brands: locked.brands ?? brands,
    model: (locked.brands ?? brands).length === 1 ? params.get('modele') || null : null,
    priceMin: int(params.get('min')),
    priceMax: int(params.get('max')),
    yearMin: int(params.get('annee_min'), 1950),
    yearMax: int(params.get('annee_max'), 1950),
    kmMax: int(params.get('km_max')),
    fuels: pickAll(list(params.get('carburant')), FUELS),
    transmissions: pickAll(list(params.get('boite')), TRANSMISSIONS),
    bodies: pickAll(list(params.get('carrosserie')), BODIES),
    availability: list(params.get('dispo'))
      .map((v) => availabilityByParam[v])
      .filter((v): v is Availability => !!v),
    sort: (SORTS as readonly string[]).includes(sort ?? '') ? (sort as SortKey) : 'recent',
    pages: Math.min(int(params.get('page'), 1) ?? 1, 50),
  }
}

export function serializeFilters(f: Filters, locked: LockedFilters = {}): URLSearchParams {
  const p = new URLSearchParams()
  const set = (key: string, value: string | number | null | undefined) => {
    if (value !== null && value !== undefined && value !== '') p.set(key, String(value))
  }
  set('q', f.q.trim())
  if (!locked.condition && f.condition) set('etat', CONDITION_PARAM[f.condition])
  if (!locked.brands) set('marque', f.brands.join(','))
  set('modele', f.model)
  set('min', f.priceMin)
  set('max', f.priceMax)
  set('annee_min', f.yearMin)
  set('annee_max', f.yearMax)
  set('km_max', f.kmMax)
  set('carburant', f.fuels.join(','))
  set('boite', f.transmissions.join(','))
  set('carrosserie', f.bodies.join(','))
  set('dispo', f.availability.map((a) => AVAILABILITY_PARAM[a]).join(','))
  if (f.sort !== 'recent') set('sort', f.sort)
  if (f.pages > 1) set('page', f.pages)
  return p
}

// --- Matching ---------------------------------------------------------------------------------

export const normalizeText = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

function haystack(v: CatalogueVehicle) {
  return normalizeText(
    [v.brand_name, v.model_name, v.version, v.reference, v.reference.replace('-', ''), v.year, v.engine]
      .filter(Boolean)
      .join(' '),
  )
}

/** Does `v` match every active filter, ignoring the groups listed in `skip` (used for facet counts)? */
export function matches(v: CatalogueVehicle, f: Filters, skip: FilterKey[] = []): boolean {
  const on = (k: FilterKey) => !skip.includes(k)
  if (on('q') && f.q.trim()) {
    const text = haystack(v)
    if (!normalizeText(f.q).split(/\s+/).filter(Boolean).every((token) => text.includes(token))) return false
  }
  if (on('condition') && f.condition && v.condition !== f.condition) return false
  if (on('brands') && f.brands.length && !f.brands.includes(v.brand_slug)) return false
  if (on('model') && f.model && v.model_slug !== f.model) return false
  if (on('priceMin') && f.priceMin != null && (v.price_dzd == null || v.price_dzd < f.priceMin)) return false
  if (on('priceMax') && f.priceMax != null && (v.price_dzd == null || v.price_dzd > f.priceMax)) return false
  if (on('yearMin') && f.yearMin != null && (v.year ?? 0) < f.yearMin) return false
  if (on('yearMax') && f.yearMax != null && (v.year ?? Infinity) > f.yearMax) return false
  if (on('kmMax') && f.kmMax != null && (v.mileage_km ?? 0) > f.kmMax) return false
  if (on('fuels') && f.fuels.length && (!v.fuel || !f.fuels.includes(v.fuel))) return false
  if (on('transmissions') && f.transmissions.length && (!v.transmission || !f.transmissions.includes(v.transmission)))
    return false
  if (on('bodies') && f.bodies.length && (!v.body_type || !f.bodies.includes(v.body_type))) return false
  if (on('availability') && f.availability.length && !f.availability.includes(v.status as Availability)) return false
  return true
}

/** The catalogue never lists sold vehicles (their page stays reachable for 30 days). */
export const listable = (vehicles: CatalogueVehicle[]) => vehicles.filter((v) => v.status !== 'sold')

const priceForSort = (v: CatalogueVehicle, dir: 1 | -1) => v.price_dzd ?? (dir === 1 ? Infinity : -Infinity)

export function sortVehicles(vehicles: CatalogueVehicle[], sort: SortKey): CatalogueVehicle[] {
  const out = [...vehicles]
  const recent = (a: CatalogueVehicle, b: CatalogueVehicle) => (b.published_at ?? '').localeCompare(a.published_at ?? '')
  const by: Record<SortKey, (a: CatalogueVehicle, b: CatalogueVehicle) => number> = {
    recent,
    price_asc: (a, b) => priceForSort(a, 1) - priceForSort(b, 1) || recent(a, b),
    price_desc: (a, b) => priceForSort(b, -1) - priceForSort(a, -1) || recent(a, b),
    km_asc: (a, b) => (a.mileage_km ?? 0) - (b.mileage_km ?? 0) || recent(a, b),
    year_desc: (a, b) => (b.year ?? 0) - (a.year ?? 0) || recent(a, b),
  }
  return out.sort(by[sort])
}

export function filterVehicles(vehicles: CatalogueVehicle[], f: Filters) {
  return sortVehicles(
    listable(vehicles).filter((v) => matches(v, f)),
    f.sort,
  )
}

/** Count per value of a facet, with every other active filter applied (classic faceting). */
export function facetCounts<K extends string>(
  vehicles: CatalogueVehicle[],
  f: Filters,
  skip: FilterKey,
  pick: (v: CatalogueVehicle) => K | null | undefined,
): Map<K, number> {
  const counts = new Map<K, number>()
  for (const v of listable(vehicles)) {
    if (!matches(v, f, skip === 'brands' ? ['brands', 'model'] : [skip])) continue
    const key = pick(v)
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return counts
}

/** Number of active filter groups, for the "Filtres (n)" button. Locked route filters don't count. */
export function activeFilterCount(f: Filters, locked: LockedFilters = {}): number {
  return [
    !locked.condition && f.condition,
    !locked.brands && f.brands.length,
    f.model,
    f.priceMin != null || f.priceMax != null,
    f.yearMin != null || f.yearMax != null,
    f.kmMax != null,
    f.fuels.length,
    f.transmissions.length,
    f.bodies.length,
    f.availability.length,
  ].filter(Boolean).length
}

export function clearFilters(f: Filters, locked: LockedFilters = {}): Filters {
  return { ...DEFAULT_FILTERS, ...locked, sort: f.sort }
}

/** Slider bounds rounded to 500 000 DA around the listed prices. */
export function priceBounds(vehicles: CatalogueVehicle[]): [number, number] {
  const prices = listable(vehicles)
    .map((v) => v.price_dzd)
    .filter((p): p is number => p != null)
  if (!prices.length) return [0, 10_000_000]
  const step = 500_000
  return [Math.floor(Math.min(...prices) / step) * step, Math.ceil(Math.max(...prices) / step) * step]
}

export function yearBounds(vehicles: CatalogueVehicle[]): [number, number] {
  const years = listable(vehicles)
    .map((v) => v.year)
    .filter((y): y is number => y != null)
  const now = new Date().getFullYear()
  return years.length ? [Math.min(...years), Math.max(...years)] : [now - 10, now]
}
