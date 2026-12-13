// DEV ONLY — stateful in-memory store for /admin/vehicules when Supabase is not configured.
// Loaded dynamically via `import.meta.env.DEV && !isSupabaseConfigured`; never bundled in `dist/`.
import { computeConsignmentCommission, computeConsignmentFloorPrice } from '@/lib/consignment'
import type {
  AdminVehicleDetail,
  AdminVehicleFormOptions,
  AdminVehicleInput,
  LeadPickItem,
  SellerCustomerOption,
} from '@/lib/data/adminVehicles'
import type { BrandLite, ModelLite, VehicleDetail, VehicleImage, VehicleVideo } from '@/lib/data/types'
import { normalizeDzPhone } from '@/lib/phone'
import type { AdminVehicleSummaryRow, BodyType, VehicleRow, VehicleStatus } from '@/types/database'

import {
  DEMO_BRANDS,
  DEMO_FEATURES,
  DEMO_IMAGES,
  DEMO_MODELS,
  DEMO_VEHICLE_FEATURES,
  DEMO_VEHICLES,
  DEMO_VIDEOS,
  DEMO_WILAYAS,
} from '../data/demo/dataset'

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

interface StoreState {
  brands: BrandLite[]
  models: ModelLite[]
  vehicles: VehicleRow[]
  sellers: SellerCustomerOption[]
  images: (VehicleImage & { vehicle_id: string })[]
  videos: (VehicleVideo & { vehicle_id: string })[]
  featuresByVehicle: Map<string, string[]>
  nextRefNumber: number
  statsByVehicle: Map<string, { views: number; leads: number }>
}

const DEFAULT_DEV_SELLERS: SellerCustomerOption[] = [
  { id: '00000000-0000-4000-8000-000000007001', full_name: 'Hichem Taleb', phone: '+213551223344', wilaya_code: '13' },
  { id: '00000000-0000-4000-8000-000000007002', full_name: 'Riad Mansouri', phone: '+213662556677', wilaya_code: '16' },
]

let state: StoreState | null = null
const DEV_VEHICLES_SESSION_KEY = 'aa13_dev_vehicles_store_v1'

function persistState(s: StoreState): void {
  try {
    if (typeof sessionStorage === 'undefined') return
    sessionStorage.setItem(
      DEV_VEHICLES_SESSION_KEY,
      JSON.stringify({
        vehicles: s.vehicles,
        images: s.images,
        videos: s.videos,
        featuresByVehicle: Array.from(s.featuresByVehicle.entries()),
        nextRefNumber: s.nextRefNumber,
      }),
    )
  } catch {
    // ignore storage quota errors
  }
}

function getState(): StoreState {
  if (state) return state
  const now = Date.now()
  const DAY = 86_400_000
  const vehicles: VehicleRow[] = DEMO_VEHICLES.map((v, idx) => {
    const { published_minutes_ago, sold_days_ago, ...rest } = v
    const ts = new Date(now - published_minutes_ago * 60_000).toISOString()
    const isConsignmentActive = idx === 2
    const isConsignmentSoldUnsettled = v.status === 'sold'
    return {
      ...rest,
      ownership_type: isConsignmentActive || isConsignmentSoldUnsettled ? 'consignment' : 'own_stock',
      seller_customer_id: isConsignmentActive
        ? DEFAULT_DEV_SELLERS[0].id
        : isConsignmentSoldUnsettled
          ? DEFAULT_DEV_SELLERS[1].id
          : null,
      mandate_status: isConsignmentActive || isConsignmentSoldUnsettled ? 'active' : null,
      mandate_expires_at: isConsignmentActive
        ? new Date(now + 45 * DAY).toISOString()
        : isConsignmentSoldUnsettled
          ? new Date(now + 10 * DAY).toISOString()
          : null,
      seller_net_price_dzd: isConsignmentActive ? 5_200_000 : isConsignmentSoldUnsettled ? 6_200_000 : null,
      commission_type: isConsignmentActive ? 'percentage' : isConsignmentSoldUnsettled ? 'fixed' : null,
      commission_value: isConsignmentActive ? 4 : isConsignmentSoldUnsettled ? 250_000 : null,
      marketing_fee_dzd: isConsignmentActive ? 25_000 : 0,
      commission_earned_dzd: isConsignmentSoldUnsettled ? 250_000 : null,
      seller_settled_at: null,
      created_by: null,
      published_at: ts,
      sold_at: sold_days_ago != null ? new Date(now - sold_days_ago * DAY).toISOString() : null,
      archived_at: null,
      created_at: ts,
      updated_at: ts,
    }
  })

  const featuresByVehicle = new Map<string, string[]>()
  for (const vf of DEMO_VEHICLE_FEATURES) {
    const arr = featuresByVehicle.get(vf.vehicle_id) ?? []
    arr.push(vf.feature_id)
    featuresByVehicle.set(vf.vehicle_id, arr)
  }

  const statsByVehicle = new Map<string, { views: number; leads: number }>()
  vehicles.forEach((v, idx) => {
    statsByVehicle.set(v.id, { views: 1240 - idx * 90, leads: Math.max(1, 18 - idx * 2) })
  })

  let restoredVehicles = vehicles
  let restoredImages = DEMO_IMAGES.map((i) => ({ ...i }))
  let restoredVideos = DEMO_VIDEOS.map((v) => ({ ...v }))
  let restoredFeatures = featuresByVehicle
  let restoredRef = vehicles.length + 1

  try {
    const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(DEV_VEHICLES_SESSION_KEY) : null
    if (raw) {
      const parsed = JSON.parse(raw) as {
        vehicles?: VehicleRow[]
        images?: (VehicleImage & { vehicle_id: string })[]
        videos?: (VehicleVideo & { vehicle_id: string })[]
        featuresByVehicle?: [string, string[]][]
        nextRefNumber?: number
      }
      if (Array.isArray(parsed.vehicles)) restoredVehicles = parsed.vehicles
      if (Array.isArray(parsed.images)) restoredImages = parsed.images
      if (Array.isArray(parsed.videos)) restoredVideos = parsed.videos
      if (Array.isArray(parsed.featuresByVehicle)) restoredFeatures = new Map(parsed.featuresByVehicle)
      if (typeof parsed.nextRefNumber === 'number') restoredRef = parsed.nextRefNumber
    }
  } catch {
    // ignore corrupt cache
  }

  state = {
    brands: [...DEMO_BRANDS],
    models: [...DEMO_MODELS],
    vehicles: restoredVehicles,
    sellers: [...DEFAULT_DEV_SELLERS],
    images: restoredImages,
    videos: restoredVideos,
    featuresByVehicle: restoredFeatures,
    nextRefNumber: restoredRef,
    statsByVehicle,
  }
  return state
}

function toSummary(s: StoreState, v: VehicleRow): AdminVehicleSummaryRow {
  const b = s.brands.find((x) => x.id === v.brand_id)
  const m = s.models.find((x) => x.id === v.model_id)
  const seller = v.seller_customer_id ? s.sellers.find((x) => x.id === v.seller_customer_id) : undefined
  const imgs = s.images.filter((i) => i.vehicle_id === v.id).sort((a, b) => a.sort_order - b.sort_order)
  const cover = imgs.find((i) => i.is_cover) ?? imgs[0]
  const stats = s.statsByVehicle.get(v.id) ?? { views: 0, leads: 0 }
  const isConsignment = v.ownership_type === 'consignment'
  return {
    id: v.id,
    reference: v.reference,
    slug: v.slug,
    brand_id: v.brand_id,
    brand_name: b?.name ?? '',
    model_id: v.model_id,
    model_name: m?.name ?? null,
    version: v.version,
    year: v.year,
    condition: v.condition,
    mileage_km: v.mileage_km,
    fuel: v.fuel,
    transmission: v.transmission,
    body_type: v.body_type,
    price_dzd: v.price_dzd,
    price_type: v.price_type,
    status: v.status,
    is_featured: v.is_featured,
    is_demo: v.is_demo,
    published_at: v.published_at,
    sold_at: v.sold_at,
    archived_at: v.archived_at,
    created_at: v.created_at,
    updated_at: v.updated_at,
    cover_path: cover?.storage_path ?? null,
    image_count: imgs.length,
    views_count: stats.views,
    leads_count: stats.leads,
    ownership_type: v.ownership_type,
    mandate_status: v.mandate_status,
    mandate_expires_at: v.mandate_expires_at,
    floor_price_dzd: isConsignment
      ? computeConsignmentFloorPrice(v.seller_net_price_dzd, v.commission_type, v.commission_value, v.marketing_fee_dzd)
      : null,
    seller_customer_id: v.seller_customer_id,
    seller_name: seller?.full_name ?? null,
    seller_phone: seller?.phone ?? null,
    seller_net_price_dzd: v.seller_net_price_dzd,
    commission_type: v.commission_type,
    commission_value: v.commission_value,
    marketing_fee_dzd: v.marketing_fee_dzd,
    commission_earned_dzd: v.commission_earned_dzd,
    seller_settled_at: v.seller_settled_at,
  }
}

export async function devListVehicles(): Promise<AdminVehicleSummaryRow[]> {
  const s = getState()
  return s.vehicles.map((v) => toSummary(s, v))
}

export async function devSetVehicleFeatured(id: string, isFeatured: boolean): Promise<void> {
  const s = getState()
  const v = s.vehicles.find((x) => x.id === id)
  if (!v) return
  v.is_featured = isFeatured
  v.updated_at = new Date().toISOString()
  persistState(s)
}

export async function devPurgeDemoVehicles(): Promise<number> {
  const s = getState()
  const before = s.vehicles.length
  const demoIds = new Set(s.vehicles.filter((v) => v.is_demo).map((v) => v.id))
  s.vehicles = s.vehicles.filter((v) => !v.is_demo)
  s.images = s.images.filter((i) => !demoIds.has(i.vehicle_id))
  s.videos = s.videos.filter((vd) => !demoIds.has(vd.vehicle_id))
  persistState(s)
  return before - s.vehicles.length
}

export async function devListPublicCatalogueVehicles(demoMode: boolean) {
  const s = getState()
  const DAY = 86_400_000
  const now = Date.now()
  return s.vehicles
    .filter((v) => {
      if (v.is_demo && !demoMode) return false
      if (v.status === 'available' || v.status === 'reserved') return true
      return v.status === 'sold' && !!v.sold_at && now - new Date(v.sold_at).getTime() <= 30 * DAY
    })
    .map((v) => {
      const b = s.brands.find((x) => x.id === v.brand_id)!
      const m = s.models.find((x) => x.id === v.model_id) ?? null
      const imgs = s.images.filter((i) => i.vehicle_id === v.id).sort((a, b) => a.sort_order - b.sort_order)
      const cover = imgs.find((i) => i.is_cover) ?? imgs[0]
      const second = imgs.find((i) => i !== cover)
      return {
        ...v,
        status: v.status as 'available' | 'reserved' | 'sold',
        slug: v.slug ?? v.reference.toLowerCase(),
        price_dzd: v.price_type === 'on_request' ? null : v.price_dzd,
        brand_name: b.name,
        brand_slug: b.slug,
        brand_origin: b.origin,
        model_name: m?.name ?? null,
        model_slug: m?.slug ?? null,
        cover_path: cover?.storage_path ?? null,
        second_image_path: second?.storage_path ?? null,
        image_count: imgs.length,
      }
    })
}

export async function devGetPublicVehicleDetail(demoMode: boolean, slug: string): Promise<VehicleDetail | null> {
  const s = getState()
  const list = await devListPublicCatalogueVehicles(demoMode)
  const vehicle = list.find((v) => v.slug === slug)
  if (!vehicle) return null
  const fIds = new Set(s.featuresByVehicle.get(vehicle.id) ?? [])
  return {
    vehicle,
    images: s.images.filter((i) => i.vehicle_id === vehicle.id).sort((a, b) => a.sort_order - b.sort_order),
    videos: s.videos.filter((v) => v.vehicle_id === vehicle.id).sort((a, b) => a.sort_order - b.sort_order),
    features: DEMO_FEATURES.filter((f) => fIds.has(f.id)),
  }
}

export async function devGetVehicle(id: string): Promise<AdminVehicleDetail | null> {
  const s = getState()
  const v = s.vehicles.find((x) => x.id === id)
  if (!v) return null
  const brand = s.brands.find((b) => b.id === v.brand_id)
  const model = s.models.find((m) => m.id === v.model_id) ?? null
  const seller = v.seller_customer_id ? s.sellers.find((x) => x.id === v.seller_customer_id) : undefined
  return {
    vehicle: v,
    brandName: brand?.name ?? '',
    brandSlug: brand?.slug ?? '',
    brandOrigin: brand?.origin ?? 'other',
    modelName: model?.name ?? null,
    modelSlug: model?.slug ?? null,
    sellerName: seller?.full_name ?? null,
    sellerPhone: seller?.phone ?? null,
    floorPriceDzd:
      v.ownership_type === 'consignment'
        ? computeConsignmentFloorPrice(v.seller_net_price_dzd, v.commission_type, v.commission_value, v.marketing_fee_dzd)
        : null,
    images: s.images
      .filter((i) => i.vehicle_id === id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(({ vehicle_id: _vid, ...rest }) => rest),
    videos: s.videos
      .filter((vd) => vd.vehicle_id === id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(({ vehicle_id: _vid, ...rest }) => rest),
    featureIds: [...(s.featuresByVehicle.get(id) ?? [])],
    features: DEMO_FEATURES.filter((f) => (s.featuresByVehicle.get(id) ?? []).includes(f.id)),
  }
}

export async function devGetFormOptions(): Promise<AdminVehicleFormOptions> {
  const s = getState()
  return {
    brands: [...s.brands],
    models: [...s.models],
    features: [...DEMO_FEATURES],
    wilayas: [...DEMO_WILAYAS],
  }
}

export async function devSaveVehicleDraft(id: string | null, input: AdminVehicleInput): Promise<VehicleRow> {
  const s = getState()
  const now = new Date().toISOString()
  const brand = s.brands.find((b) => b.id === input.brand_id)
  const model = s.models.find((m) => m.id === input.model_id)

  if (!id) {
    const ref = `AA13-${String(s.nextRefNumber++).padStart(4, '0')}`
    const newId = crypto.randomUUID()
    const slug = slugify([brand?.name, model?.name, input.version, input.year, ref].filter(Boolean).join(' '))
    const created: VehicleRow = {
      id: newId,
      reference: ref,
      slug,
      brand_id: input.brand_id,
      model_id: input.model_id ?? null,
      version: input.version ?? null,
      year: input.year ?? null,
      condition: input.condition ?? null,
      mileage_km: input.mileage_km ?? null,
      fuel: input.fuel ?? null,
      transmission: input.transmission ?? null,
      body_type: input.body_type ?? null,
      power_hp: input.power_hp ?? null,
      engine: input.engine ?? null,
      color_ext: input.color_ext ?? null,
      color_int: input.color_int ?? null,
      doors: input.doors ?? null,
      seats: input.seats ?? null,
      origin: input.origin ?? null,
      first_hand: input.first_hand ?? null,
      wilaya_code: input.wilaya_code ?? null,
      price_dzd: input.price_dzd ?? null,
      price_type: input.price_type ?? 'negotiable',
      status: input.status ?? 'draft',
      is_featured: input.is_featured ?? false,
      description_fr: input.description_fr ?? null,
      description_ar: input.description_ar ?? null,
      inspection_points: input.inspection_points ?? [],
      ownership_type: input.ownership_type ?? 'own_stock',
      seller_customer_id: input.ownership_type === 'consignment' ? (input.seller_customer_id ?? null) : null,
      mandate_status: input.ownership_type === 'consignment' ? (input.mandate_status ?? 'active') : null,
      mandate_expires_at: input.ownership_type === 'consignment' ? (input.mandate_expires_at ?? null) : null,
      seller_net_price_dzd: input.ownership_type === 'consignment' ? (input.seller_net_price_dzd ?? null) : null,
      commission_type: input.ownership_type === 'consignment' ? (input.commission_type ?? 'percentage') : null,
      commission_value: input.ownership_type === 'consignment' ? (input.commission_value ?? null) : null,
      marketing_fee_dzd: input.ownership_type === 'consignment' ? (input.marketing_fee_dzd ?? 0) : 0,
      commission_earned_dzd: null,
      seller_settled_at: null,
      published_at: input.status && input.status !== 'draft' ? now : null,
      sold_at: input.status === 'sold' ? now : null,
      archived_at: null,
      created_by: null,
      is_demo: false,
      created_at: now,
      updated_at: now,
    }
    s.vehicles.unshift(created)
    if (input.featureIds) s.featuresByVehicle.set(newId, [...input.featureIds])
    persistState(s)
    return created
  }

  const idx = s.vehicles.findIndex((x) => x.id === id)
  if (idx < 0) throw new Error('not_found')
  const prev = s.vehicles[idx]
  const nextStatus = input.status ?? prev.status
  const nextSlug =
    prev.published_at === null && nextStatus === 'draft'
      ? slugify([brand?.name, model?.name, input.version, input.year, prev.reference].filter(Boolean).join(' '))
      : prev.slug

  const nextOwnership = input.ownership_type ?? prev.ownership_type
  const updated: VehicleRow = {
    ...prev,
    ...input,
    ownership_type: nextOwnership,
    mandate_status: nextOwnership === 'consignment' ? (input.mandate_status ?? prev.mandate_status ?? 'active') : null,
    seller_customer_id: nextOwnership === 'consignment' ? (input.seller_customer_id ?? prev.seller_customer_id) : null,
    seller_net_price_dzd: nextOwnership === 'consignment' ? (input.seller_net_price_dzd ?? prev.seller_net_price_dzd) : null,
    commission_type: nextOwnership === 'consignment' ? (input.commission_type ?? prev.commission_type) : null,
    commission_value: nextOwnership === 'consignment' ? (input.commission_value ?? prev.commission_value) : null,
    marketing_fee_dzd: nextOwnership === 'consignment' ? (input.marketing_fee_dzd ?? prev.marketing_fee_dzd ?? 0) : 0,
    seller_settled_at: nextOwnership === 'consignment' ? prev.seller_settled_at : null,
    commission_earned_dzd: nextOwnership === 'consignment' ? prev.commission_earned_dzd : null,
    slug: nextSlug,
    published_at: prev.published_at ?? (nextStatus !== 'draft' && nextStatus !== 'archived' ? now : null),
    sold_at: nextStatus === 'sold' ? prev.sold_at ?? now : null,
    archived_at: nextStatus === 'archived' ? prev.archived_at ?? now : null,
    updated_at: now,
  }
  s.vehicles[idx] = updated
  if (input.featureIds) s.featuresByVehicle.set(id, [...input.featureIds])
  persistState(s)
  return updated
}

export async function devChangeStatus(ids: string[], status: VehicleStatus): Promise<void> {
  const s = getState()
  const now = new Date().toISOString()
  for (const id of ids) {
    const v = s.vehicles.find((x) => x.id === id)
    if (!v) continue
    v.status = status
    v.updated_at = now
    if (status === 'available' || status === 'reserved' || status === 'sold') {
      v.published_at ??= now
    }
    v.sold_at = status === 'sold' ? v.sold_at ?? now : null
    if (status === 'sold' && v.ownership_type === 'consignment') {
      v.commission_earned_dzd = computeConsignmentCommission(
        v.price_dzd,
        v.seller_net_price_dzd,
        v.commission_type,
        v.commission_value,
      )
      if (!v.seller_settled_at) v.mandate_status = 'active'
    } else if (status !== 'sold' && v.ownership_type === 'consignment' && !v.seller_settled_at) {
      v.commission_earned_dzd = null
    }
    v.archived_at = status === 'archived' ? v.archived_at ?? now : null
  }
  persistState(s)
}

export async function devMarkVehicleSold(
  vehicleId: string,
  _leadId: string | null,
  finalPriceDzd: number | null,
): Promise<void> {
  const s = getState()
  const v = s.vehicles.find((x) => x.id === vehicleId)
  if (!v) throw new Error('not_found')
  const now = new Date().toISOString()
  v.status = 'sold'
  v.published_at ??= now
  v.sold_at ??= now
  v.updated_at = now
  if (v.ownership_type === 'consignment') {
    const salePrice = finalPriceDzd ?? v.price_dzd ?? 0
    v.commission_earned_dzd = computeConsignmentCommission(
      salePrice,
      v.seller_net_price_dzd,
      v.commission_type,
      v.commission_value,
    )
    if (!v.seller_settled_at) v.mandate_status = 'active'
  }
  persistState(s)
}

export async function devSettleConsignment(vehicleId: string, finalCommissionDzd: number | null): Promise<void> {
  const s = getState()
  const v = s.vehicles.find((x) => x.id === vehicleId)
  if (!v) throw new Error('not_found')
  if (v.ownership_type !== 'consignment' || v.status !== 'sold') throw new Error('invalid_consignment_state')
  const now = new Date().toISOString()
  v.commission_earned_dzd =
    finalCommissionDzd ??
    v.commission_earned_dzd ??
    computeConsignmentCommission(v.price_dzd, v.seller_net_price_dzd, v.commission_type, v.commission_value)
  v.seller_settled_at = now
  v.mandate_status = 'settled'
  v.updated_at = now
  persistState(s)
}

export async function devListSellerCustomers(): Promise<SellerCustomerOption[]> {
  return [...getState().sellers]
}

export async function devUpsertSellerCustomer(input: {
  full_name: string
  phone: string
  wilaya_code?: string | null
}): Promise<SellerCustomerOption> {
  const s = getState()
  const phone = normalizeDzPhone(input.phone)
  if (!phone) throw new Error('invalid_phone')
  const existing = s.sellers.find((x) => x.phone === phone)
  if (existing) {
    existing.full_name = input.full_name.trim()
    existing.wilaya_code = input.wilaya_code ?? existing.wilaya_code
    return { ...existing }
  }
  const created: SellerCustomerOption = {
    id: crypto.randomUUID(),
    full_name: input.full_name.trim(),
    phone,
    wilaya_code: input.wilaya_code ?? null,
  }
  s.sellers.push(created)
  return { ...created }
}

export async function devUpdatePriceAndStatus(id: string, priceDzd: number | null, priceType: VehicleRow['price_type'], status: VehicleStatus) {
  const s = getState()
  const v = s.vehicles.find((x) => x.id === id)
  if (!v) throw new Error('not_found')
  v.price_dzd = priceDzd
  v.price_type = priceType
  await devChangeStatus([id], status)
}

export async function devDuplicateVehicle(id: string): Promise<string> {
  const s = getState()
  const src = s.vehicles.find((x) => x.id === id)
  if (!src) throw new Error('not_found')
  const now = new Date().toISOString()
  const ref = `AA13-${String(s.nextRefNumber++).padStart(4, '0')}`
  const newId = crypto.randomUUID()
  const b = s.brands.find((x) => x.id === src.brand_id)
  const m = s.models.find((x) => x.id === src.model_id)
  const copy: VehicleRow = {
    ...src,
    id: newId,
    reference: ref,
    slug: slugify([b?.name, m?.name, src.version, src.year, ref].filter(Boolean).join(' ')),
    status: 'draft',
    is_featured: false,
    published_at: null,
    sold_at: null,
    archived_at: null,
    created_at: now,
    updated_at: now,
  }
  s.vehicles.unshift(copy)
  s.featuresByVehicle.set(newId, [...(s.featuresByVehicle.get(id) ?? [])])
  persistState(s)
  return newId
}

export async function devAddModel(brandId: string, name: string, bodyType: BodyType | null): Promise<ModelLite> {
  const s = getState()
  const created: ModelLite = {
    id: crypto.randomUUID(),
    brand_id: brandId,
    name: name.trim(),
    slug: slugify(name),
    body_type: bodyType,
  }
  s.models.push(created)
  return created
}

export async function devAddImage(
  vehicleId: string,
  dataUrl: string,
  width: number,
  height: number,
  isCover: boolean,
): Promise<VehicleImage> {
  const s = getState()
  const existing = s.images.filter((i) => i.vehicle_id === vehicleId)
  if (isCover) {
    for (const img of existing) img.is_cover = false
  }
  const created: VehicleImage & { vehicle_id: string } = {
    id: crypto.randomUUID(),
    vehicle_id: vehicleId,
    storage_path: dataUrl,
    width,
    height,
    sort_order: existing.length,
    is_cover: isCover || existing.length === 0,
    alt_fr: null,
    alt_ar: null,
  }
  s.images.push(created)
  persistState(s)
  const { vehicle_id: _vid, ...rest } = created
  return rest
}

export async function devDeleteImage(imageId: string): Promise<void> {
  const s = getState()
  const idx = s.images.findIndex((i) => i.id === imageId)
  if (idx < 0) return
  const removed = s.images[idx]
  s.images.splice(idx, 1)
  if (removed.is_cover) {
    const next = s.images.find((i) => i.vehicle_id === removed.vehicle_id)
    if (next) next.is_cover = true
  }
  persistState(s)
}

export async function devReorderImages(vehicleId: string, orderedIds: string[]): Promise<void> {
  const s = getState()
  orderedIds.forEach((id, order) => {
    const img = s.images.find((i) => i.id === id && i.vehicle_id === vehicleId)
    if (img) img.sort_order = order
  })
  persistState(s)
}

export async function devSetCover(vehicleId: string, imageId: string): Promise<void> {
  const s = getState()
  for (const img of s.images) {
    if (img.vehicle_id === vehicleId) img.is_cover = img.id === imageId
  }
  persistState(s)
}

export async function devAddVideo(
  vehicleId: string,
  video: { kind: 'upload' | 'tiktok' | 'youtube'; url?: string | null; storage_path?: string | null },
): Promise<VehicleVideo> {
  const s = getState()
  const count = s.videos.filter((v) => v.vehicle_id === vehicleId).length
  const created: VehicleVideo & { vehicle_id: string } = {
    id: crypto.randomUUID(),
    vehicle_id: vehicleId,
    kind: video.kind,
    url: video.url ?? null,
    storage_path: video.storage_path ?? null,
    thumbnail_path: null,
    sort_order: count,
  }
  s.videos.push(created)
  persistState(s)
  const { vehicle_id: _vid, ...rest } = created
  return rest
}

export async function devDeleteVideo(videoId: string): Promise<void> {
  const s = getState()
  const idx = s.videos.findIndex((v) => v.id === videoId)
  if (idx >= 0) {
    s.videos.splice(idx, 1)
    persistState(s)
  }
}

export async function devLeadsForSaleModal(): Promise<LeadPickItem[]> {
  return [
    { id: '00000000-0000-4000-8000-000000000101', reference: 'D-000042', customer_name: 'Karim B.', status: 'negotiating' },
    { id: '00000000-0000-4000-8000-000000000102', reference: 'D-000045', customer_name: 'Amine M.', status: 'reserved' },
  ]
}
