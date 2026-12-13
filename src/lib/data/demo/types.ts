import type { PublicVehicleRow } from '@/types/database'

/** Demo row as generated from the seed: dates are relative so "sold 5 days ago" stays true. */
export type DemoVehicle = Omit<
  PublicVehicleRow,
  | 'brand_name'
  | 'brand_slug'
  | 'brand_origin'
  | 'model_name'
  | 'model_slug'
  | 'cover_path'
  | 'second_image_path'
  | 'image_count'
  | 'published_at'
  | 'sold_at'
> & {
  published_minutes_ago: number
  sold_days_ago: number | null
}
