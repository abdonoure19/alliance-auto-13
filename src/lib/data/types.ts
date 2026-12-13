import type {
  BrandRow,
  FeatureRow,
  ModelRow,
  PublicVehicleRow,
  VehicleImageRow,
  VehicleVideoRow,
} from '@/types/database'

export type CatalogueVehicle = PublicVehicleRow
export type BrandLite = Pick<BrandRow, 'id' | 'name' | 'slug' | 'origin' | 'sort_order'>
export type ModelLite = Pick<ModelRow, 'id' | 'brand_id' | 'name' | 'slug' | 'body_type'>
export type FeatureLite = Pick<FeatureRow, 'id' | 'key' | 'category' | 'label_fr' | 'label_ar' | 'sort_order'>
export type VehicleImage = Pick<
  VehicleImageRow,
  'id' | 'storage_path' | 'width' | 'height' | 'sort_order' | 'is_cover' | 'alt_fr' | 'alt_ar'
>
export type VehicleVideo = Pick<VehicleVideoRow, 'id' | 'kind' | 'url' | 'storage_path' | 'thumbnail_path' | 'sort_order'>

/**
 * Everything the public catalogue needs in one round trip. A single dealer stock stays small
 * (hundreds of rows at most), so filtering, sorting and facet counts run client-side: instant
 * live counts ("Voir 12 véhicules") with no request per keystroke.
 * Includes sold vehicles (public for 30 days); the catalogue itself excludes them.
 */
export interface CatalogueSnapshot {
  vehicles: CatalogueVehicle[]
  brands: BrandLite[]
  models: ModelLite[]
}

export interface VehicleDetail {
  vehicle: CatalogueVehicle
  images: VehicleImage[]
  videos: VehicleVideo[]
  features: FeatureLite[]
}
