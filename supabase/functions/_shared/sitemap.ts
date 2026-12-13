import { escapeHtml } from './share-preview.ts'

export interface SitemapBrand {
  slug: string
}

export interface SitemapVehicle {
  slug: string
  published_at: string | null
  brand_slug: string
}

export interface SitemapDeps {
  siteUrl: string
  listPublicVehicles: () => Promise<SitemapVehicle[]>
  listActiveBrandSlugsWithStock: () => Promise<string[]>
}

const STATIC_PUBLIC_PATHS = [
  '/',
  '/vehicules',
  '/neufs',
  '/occasions',
  '/marques',
  '/vendre',
  '/a-propos',
  '/contact',
  '/faq',
  '/mentions-legales',
  '/confidentialite',
] as const

function buildAlternateUrls(baseSite: string, frPath: string): { fr: string; ar: string } {
  const cleanFr = frPath === '/' ? '' : frPath
  return {
    fr: `${baseSite}${frPath}`,
    ar: `${baseSite}/ar${cleanFr || ''}`,
  }
}

function renderUrlEntry(loc: string, frUrl: string, arUrl: string, changefreq: string, priority: string, lastmod?: string | null): string {
  const safeLoc = escapeHtml(loc)
  const safeFr = escapeHtml(frUrl)
  const safeAr = escapeHtml(arUrl)
  const modLine = lastmod ? `\n    <lastmod>${escapeHtml(lastmod.slice(0, 10))}</lastmod>` : ''
  return [
    '  <url>',
    `    <loc>${safeLoc}</loc>${modLine}`,
    `    <xhtml:link rel="alternate" hreflang="fr" href="${safeFr}" />`,
    `    <xhtml:link rel="alternate" hreflang="ar" href="${safeAr}" />`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${safeFr}" />`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ].join('\n')
}

export function buildSitemapXml(input: {
  siteUrl: string
  brands: string[]
  vehicles: SitemapVehicle[]
}): string {
  const baseSite = input.siteUrl.replace(/\/+$/, '')
  const entries: string[] = []

  const addPair = (frPath: string, changefreq: string, priority: string, lastmod?: string | null) => {
    const { fr, ar } = buildAlternateUrls(baseSite, frPath)
    entries.push(renderUrlEntry(fr, fr, ar, changefreq, priority, lastmod))
    entries.push(renderUrlEntry(ar, fr, ar, changefreq, priority, lastmod))
  }

  for (const path of STATIC_PUBLIC_PATHS) {
    const prio = path === '/' ? '1.0' : path === '/vehicules' ? '0.9' : '0.7'
    const freq = path === '/' || path === '/vehicules' ? 'daily' : 'monthly'
    addPair(path, freq, prio)
  }

  for (const slug of Array.from(new Set(input.brands)).sort()) {
    addPair(`/marques/${slug}`, 'daily', '0.8')
  }

  for (const v of input.vehicles) {
    if (!v.slug) continue
    addPair(`/vehicules/${v.slug}`, 'daily', '0.85', v.published_at)
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
  ].join('\n')
}

export async function handleSitemap(req: Request, deps: SitemapDeps): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 })
  }

  const [vehicles, brands] = await Promise.all([deps.listPublicVehicles(), deps.listActiveBrandSlugsWithStock()])
  const xml = buildSitemapXml({
    siteUrl: deps.siteUrl,
    brands,
    vehicles,
  })

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=900',
    },
  })
}
