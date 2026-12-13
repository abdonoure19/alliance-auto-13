import { Helmet } from 'react-helmet-async'
import { useLocation } from 'react-router'

import { localizePath } from '@/i18n/locale'
import { resolveSiteOrigin } from '@/lib/seoJsonLd'

function normalizeCanonicalPath(raw: string): string {
  if (raw === '/' || raw === '') return '/'
  return raw.replace(/\/+$/, '') || '/'
}

interface SeoProps {
  title?: string
  description?: string
  noindex?: boolean
  canonicalPath?: string
  ogImage?: string | null
  jsonLd?: Record<string, unknown> | Record<string, unknown>[]
}

/** Per-route title/description, canonical, fr/ar/x-default hreflang, Open Graph, and JSON-LD. */
export function Seo({ title, description, noindex, canonicalPath, ogImage, jsonLd }: SeoProps) {
  const { pathname } = useLocation()
  const isAdmin = pathname.startsWith('/admin')
  const origin = resolveSiteOrigin()
  const cleanPath = normalizeCanonicalPath(canonicalPath ?? pathname)
  const fullTitle = title ? `${title} | ALLIANCE AUTO 13` : 'ALLIANCE AUTO 13'
  const canonicalUrl = origin ? `${origin}${cleanPath}` : ''
  const frUrl = origin ? `${origin}${localizePath(cleanPath, 'fr')}` : ''
  const arUrl = origin ? `${origin}${localizePath(cleanPath, 'ar')}` : ''
  const absOgImg =
    ogImage && /^https?:\/\//i.test(ogImage)
      ? ogImage
      : ogImage && ogImage.startsWith('/') && origin
        ? `${origin}${ogImage}`
        : origin
          ? `${origin}/apple-touch-icon.png`
          : ''

  const schemas = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : []

  return (
    <Helmet>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      {isAdmin && <link rel="manifest" href="/manifest.webmanifest" />}
      {isAdmin && <meta name="theme-color" content="#0B1630" />}
      {!noindex && canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
      {!noindex && frUrl && <link rel="alternate" hrefLang="fr" href={frUrl} />}
      {!noindex && arUrl && <link rel="alternate" hrefLang="ar" href={arUrl} />}
      {!noindex && frUrl && <link rel="alternate" hrefLang="x-default" href={frUrl} />}
      {!noindex && <meta property="og:type" content="website" />}
      {!noindex && <meta property="og:site_name" content="ALLIANCE AUTO 13" />}
      {!noindex && <meta property="og:title" content={fullTitle} />}
      {!noindex && description && <meta property="og:description" content={description} />}
      {!noindex && canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      {!noindex && absOgImg && <meta property="og:image" content={absOgImg} />}
      {!noindex && <meta name="twitter:card" content="summary_large_image" />}
      {schemas.map((schema, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  )
}
