import { formatDzdBot, formatNum } from './telegram-api.ts'

export interface PublicShareVehicle {
  id: string
  reference: string
  slug: string
  brand_name: string
  model_name: string | null
  version: string | null
  year: number | null
  condition: 'new' | 'used' | null
  mileage_km: number | null
  fuel: string | null
  transmission: string | null
  color_ext: string | null
  price_dzd: number | null
  price_type: 'fixed' | 'negotiable' | 'on_request'
  status: 'available' | 'reserved' | 'sold'
  description_fr: string | null
  cover_path: string | null
}

export interface PublicShareSettings {
  business_name: string
  logo_path: string | null
}

export interface SharePreviewDeps {
  findPublicVehicle: (query: { reference?: string; slug?: string }) => Promise<PublicShareVehicle | null>
  getPublicSettings: () => Promise<PublicShareSettings>
  siteUrl: string
  supabaseUrl?: string
}

const CRAWLER_UA_RE =
  /WhatsApp|facebookexternalhit|Facebot|Twitterbot|LinkedInBot|TelegramBot|TikTok|Bytespider|Slackbot|Discordbot|Googlebot|bingbot|Applebot|Pinterestbot|MetaInspector/i

const FUEL_LABELS_FR: Record<string, string> = {
  essence: 'Essence',
  diesel: 'Diesel',
  gpl: 'GPL',
  hybride: 'Hybride',
  electrique: 'Électrique',
}

const TRANS_LABELS_FR: Record<string, string> = {
  manuelle: 'Manuelle',
  automatique: 'Automatique',
}

export function isCrawlerUserAgent(ua: string | null | undefined): boolean {
  return Boolean(ua && CRAWLER_UA_RE.test(ua))
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Resolves a cover image or logo path to a 1200x630 Open Graph URL when stored in Supabase Storage. */
export function resolveOgImageUrl(
  coverPath: string | null,
  logoPath: string | null,
  siteUrl: string,
  supabaseUrl?: string,
): string {
  const baseSite = siteUrl.replace(/\/+$/, '')
  const chosen = coverPath || logoPath
  if (!chosen) return `${baseSite}/apple-touch-icon.png`
  if (/^https?:\/\//i.test(chosen)) return chosen
  if (chosen.startsWith('/')) return `${baseSite}${chosen}`

  const sb = supabaseUrl?.replace(/\/+$/, '')
  if (sb) {
    const bucket = coverPath ? 'vehicle-media' : 'site-media'
    const encoded = chosen.split('/').map(encodeURIComponent).join('/')
    if (coverPath) {
      return `${sb}/storage/v1/render/image/public/${bucket}/${encoded}?width=1200&height=630&resize=cover&quality=80`
    }
    return `${sb}/storage/v1/object/public/${bucket}/${encoded}`
  }
  return `${baseSite}/apple-touch-icon.png`
}

function parseQueryTarget(url: URL): { reference?: string; slug?: string; isArabic: boolean } {
  const refParam = url.searchParams.get('ref')?.trim()
  const slugParam = url.searchParams.get('slug')?.trim()
  const p = url.pathname
  const isArabic = p.startsWith('/ar/') || url.searchParams.get('lang') === 'ar'

  if (refParam && /^AA13-\d{4,}$/i.test(refParam)) {
    return { reference: refParam.toUpperCase(), isArabic }
  }
  if (slugParam && /^[a-z0-9-]+$/i.test(slugParam)) {
    return { slug: slugParam.toLowerCase(), isArabic }
  }

  const refMatch = p.match(/\/(?:ar\/)?v\/(AA13-\d{4,})/i)
  if (refMatch) return { reference: refMatch[1].toUpperCase(), isArabic }

  const slugMatch = p.match(/\/(?:ar\/)?p\/vehicules\/([a-z0-9-]+)/i)
  if (slugMatch) return { slug: slugMatch[1].toLowerCase(), isArabic }

  return { isArabic }
}

function buildHumanRedirectUrl(baseSite: string, slug: string, isArabic: boolean, searchParams: URLSearchParams): string {
  const cleanBase = baseSite.replace(/\/+$/, '')
  const prefix = isArabic ? '/ar' : ''
  const target = new URL(`${cleanBase}${prefix}/vehicules/${slug}`)

  if (!searchParams.has('src')) {
    target.searchParams.set('src', 'share')
  }
  for (const [k, v] of searchParams.entries()) {
    if (k === 'ref' || k === 'slug' || k === 'lang') continue
    if (k === 'src' || k.startsWith('utm_')) {
      target.searchParams.set(k, v)
    }
  }
  return target.toString()
}

function htmlResponse(html: string, status: number): Response {
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': status === 200 ? 'public, max-age=120, s-maxage=300' : 'no-store',
    },
  })
}

export async function handleSharePreview(req: Request, deps: SharePreviewDeps): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 })
  }

  const url = new URL(req.url)
  const target = parseQueryTarget(url)
  const crawler = isCrawlerUserAgent(req.headers.get('user-agent'))
  const baseSite = deps.siteUrl.replace(/\/+$/, '')

  if (!target.reference && !target.slug) {
    return notFoundShareResponse(baseSite, target.isArabic, crawler)
  }

  const [vehicle, settings] = await Promise.all([
    deps.findPublicVehicle({ reference: target.reference, slug: target.slug }),
    deps.getPublicSettings(),
  ])

  if (!vehicle) {
    return notFoundShareResponse(baseSite, target.isArabic, crawler)
  }

  const brandModel = [vehicle.brand_name, vehicle.model_name, vehicle.version, vehicle.year].filter(Boolean).join(' ')
  const priceText = formatDzdBot(vehicle.price_dzd, vehicle.price_type, 'fr')
  const title = `${brandModel} — ${priceText} | ${settings.business_name || 'ALLIANCE AUTO 13'}`

  const specs = [
    vehicle.year ? String(vehicle.year) : null,
    vehicle.mileage_km != null && vehicle.condition !== 'new' ? `${formatNum(vehicle.mileage_km)} km` : vehicle.condition === 'new' ? 'Neuf' : null,
    vehicle.fuel ? FUEL_LABELS_FR[vehicle.fuel] ?? vehicle.fuel : null,
    vehicle.transmission ? TRANS_LABELS_FR[vehicle.transmission] ?? vehicle.transmission : null,
    `Réf. ${vehicle.reference}`,
  ].filter(Boolean)
  const description = [specs.join(' · '), vehicle.description_fr?.trim()].filter(Boolean).join(' — ').slice(0, 200)

  const ogImage = resolveOgImageUrl(vehicle.cover_path, settings.logo_path, baseSite, deps.supabaseUrl)
  const redirectUrl = buildHumanRedirectUrl(baseSite, vehicle.slug, target.isArabic, url.searchParams)
  const canonicalUrl = `${baseSite}/vehicules/${vehicle.slug}`

  const availability =
    vehicle.status === 'sold'
      ? 'https://schema.org/SoldOut'
      : vehicle.status === 'reserved'
        ? 'https://schema.org/LimitedAvailability'
        : 'https://schema.org/InStock'

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Car',
    name: brandModel,
    brand: { '@type': 'Brand', name: vehicle.brand_name },
    ...(vehicle.model_name ? { model: vehicle.model_name } : {}),
    ...(vehicle.year ? { vehicleModelDate: String(vehicle.year) } : {}),
    ...(vehicle.mileage_km != null ? { mileageFromOdometer: { '@type': 'QuantitativeValue', value: vehicle.mileage_km, unitCode: 'KMT' } } : {}),
    ...(vehicle.fuel ? { fuelType: FUEL_LABELS_FR[vehicle.fuel] ?? vehicle.fuel } : {}),
    ...(vehicle.transmission ? { vehicleTransmission: TRANS_LABELS_FR[vehicle.transmission] ?? vehicle.transmission } : {}),
    ...(vehicle.color_ext ? { color: vehicle.color_ext } : {}),
    image: ogImage,
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'DZD',
      ...(vehicle.price_type !== 'on_request' && vehicle.price_dzd != null ? { price: vehicle.price_dzd } : {}),
      availability,
      itemCondition: vehicle.condition === 'new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
    },
  }

  const redirectTags = crawler
    ? ''
    : `\n  <meta http-equiv="refresh" content="0;url=${escapeHtml(redirectUrl)}" />\n  <script>window.location.replace(${JSON.stringify(redirectUrl)});</script>`

  const safeTitle = escapeHtml(title)
  const safeDesc = escapeHtml(description)
  const safeImg = escapeHtml(ogImage)
  const safeUrl = escapeHtml(canonicalUrl)
  const safeSiteName = escapeHtml(settings.business_name || 'ALLIANCE AUTO 13')

  const html = `<!doctype html>
<html lang="${target.isArabic ? 'ar' : 'fr'}" dir="${target.isArabic ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <meta name="description" content="${safeDesc}" />
  <link rel="canonical" href="${safeUrl}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${safeSiteName}" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDesc}" />
  <meta property="og:image" content="${safeImg}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:url" content="${safeUrl}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDesc}" />
  <meta name="twitter:image" content="${safeImg}" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>${redirectTags}
</head>
<body>
  <p><a href="${escapeHtml(redirectUrl)}">${safeTitle}</a></p>
</body>
</html>`

  return htmlResponse(html, 200)
}

function notFoundShareResponse(baseSite: string, isArabic: boolean, crawler: boolean): Response {
  const target404 = `${baseSite}${isArabic ? '/ar' : ''}/404`
  const redirectTags = crawler
    ? ''
    : `\n  <meta http-equiv="refresh" content="0;url=${escapeHtml(target404)}" />\n  <script>window.location.replace(${JSON.stringify(target404)});</script>`
  const html = `<!doctype html>
<html lang="${isArabic ? 'ar' : 'fr'}">
<head>
  <meta charset="utf-8" />
  <title>Véhicule introuvable | ALLIANCE AUTO 13</title>
  <meta name="robots" content="noindex, nofollow" />${redirectTags}
</head>
<body>
  <p>404 — Véhicule introuvable ou retiré du catalogue.</p>
</body>
</html>`
  return htmlResponse(html, 404)
}
