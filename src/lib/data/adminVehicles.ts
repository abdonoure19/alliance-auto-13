import { enqueueOfflineMutation, isNavigatorOffline, isNetworkOfflineError } from '@/lib/offlineQueue'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type {
  AdminVehicleSummaryRow,
  BodyType,
  BrandOrigin,
  CommissionType,
  InspectionPoint,
  MandateStatus,
  OwnershipType,
  PriceType,
  VehicleRow,
  VehicleStatus,
} from '@/types/database'

import type { Wilaya } from './reference'
import type { BrandLite, FeatureLite, ModelLite, VehicleDetail, VehicleImage, VehicleVideo } from './types'

export interface AdminVehicleDetail {
  vehicle: VehicleRow
  brandName: string
  brandSlug: string
  brandOrigin: BrandOrigin
  modelName: string | null
  modelSlug: string | null
  sellerName?: string | null
  sellerPhone?: string | null
  floorPriceDzd?: number | null
  images: VehicleImage[]
  videos: VehicleVideo[]
  featureIds: string[]
  features: FeatureLite[]
}

export interface SellerCustomerOption {
  id: string
  full_name: string | null
  phone: string | null
  wilaya_code?: string | null
}

export interface AdminVehicleFormOptions {
  brands: BrandLite[]
  models: ModelLite[]
  features: FeatureLite[]
  wilayas: Wilaya[]
}

export interface AdminVehicleInput {
  brand_id: string
  model_id?: string | null
  version?: string | null
  year?: number | null
  condition?: 'new' | 'used' | null
  mileage_km?: number | null
  fuel?: VehicleRow['fuel']
  transmission?: VehicleRow['transmission']
  body_type?: VehicleRow['body_type']
  power_hp?: number | null
  engine?: string | null
  color_ext?: string | null
  color_int?: string | null
  doors?: number | null
  seats?: number | null
  origin?: VehicleRow['origin']
  first_hand?: boolean | null
  wilaya_code?: string | null
  price_dzd?: number | null
  price_type?: PriceType
  status?: VehicleStatus
  is_featured?: boolean
  description_fr?: string | null
  description_ar?: string | null
  inspection_points?: InspectionPoint[]
  featureIds?: string[]
  ownership_type?: OwnershipType
  seller_customer_id?: string | null
  mandate_status?: MandateStatus | null
  mandate_expires_at?: string | null
  seller_net_price_dzd?: number | null
  commission_type?: CommissionType | null
  commission_value?: number | null
  marketing_fee_dzd?: number
}

export interface LeadPickItem {
  id: string
  reference: string
  customer_name: string | null
  status: string
}

const useDevStore = import.meta.env.DEV && !isSupabaseConfigured
const devStore = () => import('@/lib/dev/adminVehiclesStore')

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function fetchAdminVehicles(): Promise<AdminVehicleSummaryRow[]> {
  if (useDevStore) return (await devStore()).devListVehicles()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('admin_vehicles_staff_view')
    .select(
      'id, reference, slug, brand_id, brand_name, model_id, model_name, version, year, condition, mileage_km, fuel, transmission, body_type, price_dzd, price_type, status, is_featured, is_demo, published_at, sold_at, archived_at, created_at, updated_at, cover_path, image_count, views_count, leads_count, ownership_type, mandate_status, mandate_expires_at, floor_price_dzd, seller_customer_id, seller_name, seller_phone, seller_net_price_dzd, commission_type, commission_value, marketing_fee_dzd, commission_earned_dzd, seller_settled_at',
    )
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as AdminVehicleSummaryRow[]
}

export async function fetchAdminVehicle(id: string): Promise<AdminVehicleDetail | null> {
  if (useDevStore) return (await devStore()).devGetVehicle(id)
  if (!supabase) return null

  const { data: staffRow, error } = await supabase
    .from('admin_vehicles_staff_view')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!staffRow) return null

  const vehicle: VehicleRow = {
    id: staffRow.id,
    reference: staffRow.reference,
    slug: staffRow.slug,
    brand_id: staffRow.brand_id,
    model_id: staffRow.model_id,
    version: staffRow.version,
    year: staffRow.year,
    condition: staffRow.condition,
    mileage_km: staffRow.mileage_km,
    fuel: staffRow.fuel,
    transmission: staffRow.transmission,
    body_type: staffRow.body_type,
    power_hp: staffRow.power_hp,
    engine: staffRow.engine,
    color_ext: staffRow.color_ext,
    color_int: staffRow.color_int,
    doors: staffRow.doors,
    seats: staffRow.seats,
    origin: staffRow.origin,
    first_hand: staffRow.first_hand,
    wilaya_code: staffRow.wilaya_code,
    price_dzd: staffRow.price_dzd,
    price_type: staffRow.price_type,
    status: staffRow.status,
    is_featured: staffRow.is_featured,
    description_fr: staffRow.description_fr,
    description_ar: staffRow.description_ar,
    inspection_points: staffRow.inspection_points ?? [],
    ownership_type: staffRow.ownership_type ?? 'own_stock',
    seller_customer_id: staffRow.seller_customer_id ?? null,
    mandate_status: staffRow.mandate_status ?? null,
    mandate_expires_at: staffRow.mandate_expires_at ?? null,
    seller_net_price_dzd: staffRow.seller_net_price_dzd ?? null,
    commission_type: staffRow.commission_type ?? null,
    commission_value: staffRow.commission_value ?? null,
    marketing_fee_dzd: staffRow.marketing_fee_dzd ?? 0,
    commission_earned_dzd: staffRow.commission_earned_dzd ?? null,
    seller_settled_at: staffRow.seller_settled_at ?? null,
    published_at: staffRow.published_at,
    sold_at: staffRow.sold_at,
    archived_at: staffRow.archived_at,
    created_by: staffRow.created_by,
    is_demo: staffRow.is_demo,
    created_at: staffRow.created_at,
    updated_at: staffRow.updated_at,
  }

  const [imgRes, vidRes, featLinksRes, featuresRes] = await Promise.all([
    supabase
      .from('vehicle_images')
      .select('id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar')
      .eq('vehicle_id', id)
      .order('sort_order'),
    supabase
      .from('vehicle_videos')
      .select('id, kind, url, storage_path, thumbnail_path, sort_order')
      .eq('vehicle_id', id)
      .order('sort_order'),
    supabase.from('vehicle_features').select('feature_id').eq('vehicle_id', id),
    supabase.from('features').select('id, key, category, label_fr, label_ar, sort_order').order('sort_order'),
  ])

  if (imgRes.error) throw imgRes.error
  if (vidRes.error) throw vidRes.error
  if (featLinksRes.error) throw featLinksRes.error
  if (featuresRes.error) throw featuresRes.error

  const featureIds = (featLinksRes.data ?? []).map((f) => f.feature_id)
  const idSet = new Set(featureIds)

  return {
    vehicle,
    brandName: staffRow.brand_name,
    brandSlug: staffRow.brand_slug,
    brandOrigin: staffRow.brand_origin,
    modelName: staffRow.model_name ?? null,
    modelSlug: staffRow.model_slug ?? null,
    sellerName: staffRow.seller_name ?? null,
    sellerPhone: staffRow.seller_phone ?? null,
    floorPriceDzd: staffRow.floor_price_dzd ?? null,
    images: imgRes.data ?? [],
    videos: vidRes.data ?? [],
    featureIds,
    features: (featuresRes.data ?? []).filter((f) => idSet.has(f.id)),
  }
}

export function toPublicPreviewDetail(d: AdminVehicleDetail): VehicleDetail {
  const v = d.vehicle
  const cover = d.images.find((i) => i.is_cover) ?? d.images[0]
  const second = d.images.find((i) => i !== cover)
  return {
    vehicle: {
      id: v.id,
      reference: v.reference,
      slug: v.slug ?? v.reference.toLowerCase(),
      brand_id: v.brand_id,
      brand_name: d.brandName,
      brand_slug: d.brandSlug,
      brand_origin: d.brandOrigin,
      model_id: v.model_id,
      model_name: d.modelName,
      model_slug: d.modelSlug,
      version: v.version,
      year: v.year,
      condition: v.condition,
      mileage_km: v.mileage_km,
      fuel: v.fuel,
      transmission: v.transmission,
      body_type: v.body_type,
      power_hp: v.power_hp,
      engine: v.engine,
      color_ext: v.color_ext,
      color_int: v.color_int,
      doors: v.doors,
      seats: v.seats,
      origin: v.origin,
      first_hand: v.first_hand,
      wilaya_code: v.wilaya_code,
      price_dzd: v.price_type === 'on_request' ? null : v.price_dzd,
      price_type: v.price_type,
      status: (v.status === 'reserved' || v.status === 'sold' ? v.status : 'available'),
      is_featured: v.is_featured,
      description_fr: v.description_fr,
      description_ar: v.description_ar,
      inspection_points: v.inspection_points,
      published_at: v.published_at,
      sold_at: v.sold_at,
      is_demo: v.is_demo,
      cover_path: cover?.storage_path ?? null,
      second_image_path: second?.storage_path ?? null,
      image_count: d.images.length,
    },
    images: d.images,
    videos: d.videos,
    features: d.features,
  }
}

export async function fetchAdminVehicleFormOptions(): Promise<AdminVehicleFormOptions> {
  if (useDevStore) return (await devStore()).devGetFormOptions()
  if (!supabase) return { brands: [], models: [], features: [], wilayas: [] }
  const [brands, models, features, wilayas] = await Promise.all([
    supabase.from('brands').select('id, name, slug, origin, sort_order').eq('is_active', true).order('sort_order'),
    supabase.from('models').select('id, brand_id, name, slug, body_type').eq('is_active', true).order('name'),
    supabase.from('features').select('id, key, category, label_fr, label_ar, sort_order').order('sort_order'),
    supabase.from('wilayas').select('code, name_fr, name_ar').order('code'),
  ])
  if (brands.error) throw brands.error
  if (models.error) throw models.error
  if (features.error) throw features.error
  if (wilayas.error) throw wilayas.error
  return {
    brands: brands.data ?? [],
    models: models.data ?? [],
    features: features.data ?? [],
    wilayas: wilayas.data ?? [],
  }
}

export async function saveVehicleDraftDirect(id: string | null, input: AdminVehicleInput): Promise<VehicleRow> {
  if (useDevStore) return (await devStore()).devSaveVehicleDraft(id, input)
  if (!supabase) throw new Error('supabase_unavailable')

  const { featureIds, ...fields } = input
  let vehicleRow: VehicleRow

  if (!id) {
    const { data, error } = await supabase
      .from('vehicles')
      .insert({ ...fields, status: fields.status ?? 'draft' })
      .select('*')
      .single()
    if (error) throw error
    vehicleRow = data
  } else {
    const { data, error } = await supabase.from('vehicles').update(fields).eq('id', id).select('*').single()
    if (error) throw error
    vehicleRow = data
  }

  if (featureIds !== undefined) {
    const { error: delErr } = await supabase.from('vehicle_features').delete().eq('vehicle_id', vehicleRow.id)
    if (delErr) throw delErr
    if (featureIds.length > 0) {
      const { error: insErr } = await supabase
        .from('vehicle_features')
        .insert(featureIds.map((feature_id) => ({ vehicle_id: vehicleRow.id, feature_id })))
      if (insErr) throw insErr
    }
  }

  return vehicleRow
}

function buildOfflineDraftStub(id: string | null, input: AdminVehicleInput): VehicleRow {
  const now = new Date().toISOString()
  return {
    id: id ?? crypto.randomUUID(),
    reference: id ? 'AA13-OFFLINE' : 'AA13-PENDING',
    slug: null,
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
    price_type: input.price_type ?? 'fixed',
    status: input.status ?? 'draft',
    is_featured: input.is_featured ?? false,
    description_fr: input.description_fr ?? null,
    description_ar: input.description_ar ?? null,
    inspection_points: input.inspection_points ?? [],
    ownership_type: input.ownership_type ?? 'own_stock',
    seller_customer_id: input.seller_customer_id ?? null,
    mandate_status: input.ownership_type === 'consignment' ? (input.mandate_status ?? 'active') : null,
    mandate_expires_at: input.mandate_expires_at ?? null,
    seller_net_price_dzd: input.seller_net_price_dzd ?? null,
    commission_type: input.commission_type ?? null,
    commission_value: input.commission_value ?? null,
    marketing_fee_dzd: input.marketing_fee_dzd ?? 0,
    commission_earned_dzd: null,
    seller_settled_at: null,
    published_at: null,
    sold_at: null,
    archived_at: null,
    created_by: null,
    is_demo: false,
    created_at: now,
    updated_at: now,
  }
}

export async function saveVehicleDraft(id: string | null, input: AdminVehicleInput): Promise<VehicleRow> {
  if (isNavigatorOffline()) {
    await enqueueOfflineMutation('save_vehicle_draft', { vehicleId: id, input })
    return buildOfflineDraftStub(id, input)
  }
  try {
    return await saveVehicleDraftDirect(id, input)
  } catch (err) {
    if (isNetworkOfflineError(err)) {
      await enqueueOfflineMutation('save_vehicle_draft', { vehicleId: id, input })
      return buildOfflineDraftStub(id, input)
    }
    throw err
  }
}

export async function changeVehicleStatus(ids: string[], status: VehicleStatus): Promise<void> {
  if (ids.length === 0) return
  if (useDevStore) return (await devStore()).devChangeStatus(ids, status)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('vehicles').update({ status }).in('id', ids)
  if (error) throw error
}

export async function updateVehiclePriceAndStatusDirect(
  id: string,
  priceDzd: number | null,
  priceType: PriceType,
  status: VehicleStatus,
): Promise<void> {
  if (useDevStore) return (await devStore()).devUpdatePriceAndStatus(id, priceDzd, priceType, status)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('vehicles').update({ price_dzd: priceDzd, price_type: priceType, status }).eq('id', id)
  if (error) throw error
}

export async function updateVehiclePriceAndStatus(
  id: string,
  priceDzd: number | null,
  priceType: PriceType,
  status: VehicleStatus,
): Promise<void> {
  if (isNavigatorOffline()) {
    await enqueueOfflineMutation('update_vehicle_price_status', { vehicleId: id, priceDzd, priceType, status })
    return
  }
  try {
    await updateVehiclePriceAndStatusDirect(id, priceDzd, priceType, status)
  } catch (err) {
    if (isNetworkOfflineError(err)) {
      await enqueueOfflineMutation('update_vehicle_price_status', { vehicleId: id, priceDzd, priceType, status })
      return
    }
    throw err
  }
}

export async function markVehicleSold(vehicleId: string, leadId?: string | null, finalPriceDzd?: number | null): Promise<void> {
  if (useDevStore) {
    await (await devStore()).devMarkVehicleSold(vehicleId, leadId ?? null, finalPriceDzd ?? null)
    return
  }
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.rpc('admin_mark_vehicle_sold', {
    p_vehicle_id: vehicleId,
    p_lead_id: leadId || null,
    p_final_price_dzd: finalPriceDzd ?? null,
  })
  if (error) throw error
}

export async function settleConsignment(vehicleId: string, finalCommissionDzd?: number | null): Promise<void> {
  if (useDevStore) {
    await (await devStore()).devSettleConsignment(vehicleId, finalCommissionDzd ?? null)
    return
  }
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.rpc('admin_settle_consignment', {
    p_vehicle_id: vehicleId,
    p_final_commission_dzd: finalCommissionDzd ?? null,
  })
  if (error) throw error
}

export async function fetchSellerCustomers(): Promise<SellerCustomerOption[]> {
  if (useDevStore) return (await devStore()).devListSellerCustomers()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('customers')
    .select('id, full_name, phone, wilaya_code')
    .is('anonymized_at', null)
    .order('full_name', { ascending: true })
    .limit(100)
  if (error) throw error
  return data ?? []
}

export async function upsertSellerCustomer(input: {
  full_name: string
  phone: string
  wilaya_code?: string | null
}): Promise<SellerCustomerOption> {
  if (useDevStore) return (await devStore()).devUpsertSellerCustomer(input)
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase.rpc('admin_upsert_seller_customer', {
    p_full_name: input.full_name,
    p_phone: input.phone,
    p_wilaya_code: input.wilaya_code ?? null,
  })
  if (error) throw error
  return data as unknown as SellerCustomerOption
}

export async function duplicateVehicle(vehicleId: string): Promise<string> {
  if (useDevStore) return (await devStore()).devDuplicateVehicle(vehicleId)
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase.rpc('admin_duplicate_vehicle', { p_vehicle_id: vehicleId })
  if (error) throw error
  return data
}

export async function addBrandModel(brandId: string, name: string, bodyType: BodyType | null): Promise<ModelLite> {
  if (useDevStore) return (await devStore()).devAddModel(brandId, name, bodyType)
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase
    .from('models')
    .insert({ brand_id: brandId, name: name.trim(), slug: slugify(name), body_type: bodyType, is_active: true })
    .select('id, brand_id, name, slug, body_type')
    .single()
  if (error) throw error
  return data
}

export async function uploadVehicleImageFile(params: {
  vehicleId: string
  blob: Blob
  extension: 'webp' | 'jpg'
  width: number
  height: number
  isCover: boolean
  sortOrder: number
  previewDataUrl?: string
}): Promise<VehicleImage> {
  if (useDevStore) {
    return (await devStore()).devAddImage(
      params.vehicleId,
      params.previewDataUrl ?? '',
      params.width,
      params.height,
      params.isCover,
    )
  }
  if (!supabase) throw new Error('supabase_unavailable')

  const path = `${params.vehicleId}/${crypto.randomUUID()}.${params.extension}`
  const contentType = params.extension === 'webp' ? 'image/webp' : 'image/jpeg'
  const { error: upErr } = await supabase.storage.from('vehicle-media').upload(path, params.blob, {
    contentType,
    cacheControl: '31536000',
    upsert: false,
  })
  if (upErr) throw upErr

  const { data, error } = await supabase
    .from('vehicle_images')
    .insert({
      vehicle_id: params.vehicleId,
      storage_path: path,
      width: params.width,
      height: params.height,
      sort_order: params.sortOrder,
      is_cover: params.isCover,
    })
    .select('id, storage_path, width, height, sort_order, is_cover, alt_fr, alt_ar')
    .single()
  if (error) throw error
  return data
}

export async function deleteVehicleImage(imageId: string, storagePath: string): Promise<void> {
  if (useDevStore) return (await devStore()).devDeleteImage(imageId)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('vehicle_images').delete().eq('id', imageId)
  if (error) throw error
  if (storagePath && !storagePath.startsWith('/')) {
    await supabase.storage.from('vehicle-media').remove([storagePath])
  }
}

export async function reorderVehicleImages(vehicleId: string, orderedIds: string[]): Promise<void> {
  if (useDevStore) return (await devStore()).devReorderImages(vehicleId, orderedIds)
  if (!supabase) throw new Error('supabase_unavailable')
  await Promise.all(
    orderedIds.map((id, idx) => supabase!.from('vehicle_images').update({ sort_order: idx }).eq('id', id).eq('vehicle_id', vehicleId)),
  )
}

export async function setVehicleCover(vehicleId: string, imageId: string): Promise<void> {
  if (useDevStore) return (await devStore()).devSetCover(vehicleId, imageId)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.rpc('admin_set_vehicle_cover', { p_vehicle_id: vehicleId, p_image_id: imageId })
  if (error) throw error
}

export async function uploadVehicleVideoFile(vehicleId: string, file: File): Promise<VehicleVideo> {
  if (useDevStore) {
    const url = URL.createObjectURL(file)
    return (await devStore()).devAddVideo(vehicleId, { kind: 'upload', storage_path: url })
  }
  if (!supabase) throw new Error('supabase_unavailable')
  const path = `${vehicleId}/${crypto.randomUUID()}.mp4`
  const { error: upErr } = await supabase.storage.from('vehicle-media').upload(path, file, {
    contentType: file.type || 'video/mp4',
    cacheControl: '31536000',
    upsert: false,
  })
  if (upErr) throw upErr

  const { data, error } = await supabase
    .from('vehicle_videos')
    .insert({ vehicle_id: vehicleId, kind: 'upload', storage_path: path })
    .select('id, kind, url, storage_path, thumbnail_path, sort_order')
    .single()
  if (error) throw error
  return data
}

export async function addVehicleVideoLink(vehicleId: string, kind: 'tiktok' | 'youtube', url: string): Promise<VehicleVideo> {
  if (useDevStore) return (await devStore()).devAddVideo(vehicleId, { kind, url: url.trim() })
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase
    .from('vehicle_videos')
    .insert({ vehicle_id: vehicleId, kind, url: url.trim() })
    .select('id, kind, url, storage_path, thumbnail_path, sort_order')
    .single()
  if (error) throw error
  return data
}

export async function deleteVehicleVideo(videoId: string, storagePath: string | null): Promise<void> {
  if (useDevStore) return (await devStore()).devDeleteVideo(videoId)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('vehicle_videos').delete().eq('id', videoId)
  if (error) throw error
  if (storagePath && !storagePath.startsWith('/') && !storagePath.startsWith('blob:')) {
    await supabase.storage.from('vehicle-media').remove([storagePath])
  }
}

export async function fetchLeadsForSaleModal(vehicleId: string): Promise<LeadPickItem[]> {
  if (useDevStore) return (await devStore()).devLeadsForSaleModal()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('leads')
    .select('id, reference, status, customers(full_name)')
    .or(`vehicle_id.eq.${vehicleId},vehicle_id.is.null`)
    .not('status', 'in', '("converted","lost")')
    .order('created_at', { ascending: false })
    .limit(25)
  if (error) throw error
  return (data ?? []).map((row) => ({
    id: row.id,
    reference: row.reference,
    status: row.status,
    customer_name: (row as { customers?: { full_name?: string | null } | null }).customers?.full_name ?? null,
  }))
}
