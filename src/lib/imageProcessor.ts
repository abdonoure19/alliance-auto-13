export const MAX_IMAGE_EDGE = 2400
export const MIN_RECOMMENDED_WIDTH = 1200
export const DARK_LUMA_THRESHOLD = 40
export const DEFAULT_IMAGE_QUALITY = 0.85

export type ImageWarning = 'low_resolution' | 'too_dark'

export interface ProcessedVehicleImage {
  blob: Blob
  extension: 'webp' | 'jpg'
  mimeType: 'image/webp' | 'image/jpeg'
  filename: string
  width: number
  height: number
  originalWidth: number
  originalHeight: number
  warnings: ImageWarning[]
}

/**
 * Computes resized dimensions capped at `maxEdge` on the longest side.
 * Never upscales smaller images.
 */
export function computeTargetDimensions(
  width: number,
  height: number,
  maxEdge = MAX_IMAGE_EDGE,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 1, height: 1 }
  const longest = Math.max(width, height)
  if (longest <= maxEdge) return { width: Math.round(width), height: Math.round(height) }
  const scale = maxEdge / longest
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export function detectImageWarnings(params: {
  width: number
  height: number
  meanLuminance?: number | null
}): ImageWarning[] {
  const warnings: ImageWarning[] = []
  if (params.width < MIN_RECOMMENDED_WIDTH) warnings.push('low_resolution')
  if (params.meanLuminance != null && params.meanLuminance < DARK_LUMA_THRESHOLD) warnings.push('too_dark')
  return warnings
}

export function computeMeanLuminance(rgba: Uint8ClampedArray): number {
  if (rgba.length < 4) return 255
  let sum = 0
  let count = 0
  for (let i = 0; i < rgba.length; i += 4) {
    sum += 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2]
    count += 1
  }
  return count > 0 ? sum / count : 255
}

async function decodeImage(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      }
    } catch {
      /* fallback to HTMLImageElement below */
    }
  }

  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('image_decode_failed'))
      el.src = url
    })
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    }
  } catch (err) {
    URL.revokeObjectURL(url)
    throw err
  }
}

function encodeCanvas(canvas: HTMLCanvasElement, mime: 'image/webp' | 'image/jpeg', quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), mime, quality))
}

function sampleLuminance(source: CanvasImageSource): number | null {
  try {
    const sample = document.createElement('canvas')
    sample.width = 48
    sample.height = 48
    const sctx = sample.getContext('2d')
    if (!sctx) return null
    sctx.drawImage(source, 0, 0, 48, 48)
    const imgData = sctx.getImageData(0, 0, 48, 48)
    return computeMeanLuminance(imgData.data)
  } catch {
    return null
  }
}

/**
 * 100% browser-side image pipeline:
 * 1. Decodes image (camera or gallery)
 * 2. Downscales to max 2400px longest side (never upscales)
 * 3. Re-encodes via Canvas (strips EXIF & GPS metadata completely)
 * 4. Compresses to WebP 0.85 (falls back to JPEG 0.85 if WebP encoding unsupported)
 * 5. Emits non-blocking warnings if < 1200px wide or too dark
 */
export async function processVehicleImage(file: File): Promise<ProcessedVehicleImage> {
  const decoded = await decodeImage(file)
  try {
    const target = computeTargetDimensions(decoded.width, decoded.height, MAX_IMAGE_EDGE)
    const canvas = document.createElement('canvas')
    canvas.width = target.width
    canvas.height = target.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas_unavailable')

    ctx.drawImage(decoded.source, 0, 0, target.width, target.height)
    const meanLuminance = sampleLuminance(canvas)

    let blob = await encodeCanvas(canvas, 'image/webp', DEFAULT_IMAGE_QUALITY)
    let extension: 'webp' | 'jpg' = 'webp'
    let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp'

    if (!blob || blob.type !== 'image/webp') {
      blob = await encodeCanvas(canvas, 'image/jpeg', DEFAULT_IMAGE_QUALITY)
      extension = 'jpg'
      mimeType = 'image/jpeg'
    }
    if (!blob) throw new Error('image_encode_failed')

    return {
      blob,
      extension,
      mimeType,
      filename: `${crypto.randomUUID()}.${extension}`,
      width: target.width,
      height: target.height,
      originalWidth: decoded.width,
      originalHeight: decoded.height,
      warnings: detectImageWarnings({ width: target.width, height: target.height, meanLuminance }),
    }
  } finally {
    decoded.release()
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('read_failed'))
    reader.readAsDataURL(blob)
  })
}
