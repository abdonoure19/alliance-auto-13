import { mediaUrl } from '@/lib/supabase'

/** Widths generated for vehicle photos (blueprint: 480 / 960 / 1600 / 2400). */
export const IMAGE_WIDTHS = [480, 960, 1600, 2400] as const
export type ImageWidth = (typeof IMAGE_WIDTHS)[number]

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/$/, '')
const MODE = import.meta.env.VITE_IMAGE_MODE === 'variants' ? 'variants' : 'transform'

/** Common `sizes` hints, matched to the layouts that use them. */
export const SIZES = {
  card: '(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw',
  galleryMain: '(min-width: 1024px) 58vw, 100vw',
  galleryThumb: '(min-width: 1024px) 20vw, 50vw',
  full: '100vw',
} as const

export interface ImageSources {
  src: string
  srcSet?: string
  sizes?: string
}

const isPassthrough = (path: string) => path.startsWith('/') || /^https?:\/\//.test(path)

type Bucket = 'vehicle-media' | 'site-media'

function urlForWidth(path: string, bucket: Bucket, width: ImageWidth): string {
  if (MODE === 'variants') {
    // vehicles/<id>/<uuid>.webp → vehicles/<id>/<uuid>-960.webp
    const variant = path.replace(/(\.[a-z0-9]+)?$/i, `-${width}.webp`)
    return mediaUrl(variant, bucket) ?? ''
  }
  return `${SUPABASE_URL}/storage/v1/render/image/public/${bucket}/${path}?width=${width}&quality=75`
}

/**
 * Responsive sources for a stored image.
 * - Local assets (`/demo/…`) and absolute URLs are returned as-is (no srcset).
 * - Storage paths get a 480/960/1600/2400 srcset, either via Supabase image
 *   transformations or via pre-generated WebP variants (VITE_IMAGE_MODE).
 */
export function imageSources(
  path: string | null | undefined,
  { bucket = 'vehicle-media', sizes = SIZES.card, maxWidth = 2400 }: { bucket?: Bucket; sizes?: string; maxWidth?: number } = {},
): ImageSources | null {
  if (!path) return null
  if (isPassthrough(path) || !SUPABASE_URL) return { src: mediaUrl(path, bucket) ?? path }
  const widths = IMAGE_WIDTHS.filter((w) => w <= maxWidth)
  return {
    src: urlForWidth(path, bucket, widths.includes(960) ? 960 : widths[widths.length - 1]),
    srcSet: widths.map((w) => `${urlForWidth(path, bucket, w)} ${w}w`).join(', '),
    sizes,
  }
}
