import type { VehicleImage, VehicleVideo } from '@/lib/data/types'
import type { Lang } from '@/types/database'

export type MediaItem = { kind: 'image'; image: VehicleImage } | { kind: 'video'; video: VehicleVideo }

/**
 * Cover photo first (the LCP image), then videos (first thumbnail, with a play icon, as in
 * Stitch), then the remaining photos in their saved order.
 */
export function buildMedia(images: VehicleImage[], videos: VehicleVideo[]): MediaItem[] {
  const photos = [...images].sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order)
  const [cover, ...rest] = photos
  return [
    ...(cover ? [{ kind: 'image' as const, image: cover }] : []),
    ...[...videos].sort((a, b) => a.sort_order - b.sort_order).map((video) => ({ kind: 'video' as const, video })),
    ...rest.map((image) => ({ kind: 'image' as const, image })),
  ]
}

export const mediaKey = (m: MediaItem) => (m.kind === 'image' ? m.image.id : m.video.id)

export const imageAlt = (image: VehicleImage, lang: Lang, fallback: string) =>
  (lang === 'ar' ? image.alt_ar || image.alt_fr : image.alt_fr) || fallback

export const PLATFORM_LABEL: Record<VehicleVideo['kind'], string> = {
  tiktok: 'TikTok',
  youtube: 'YouTube',
  upload: '',
}
