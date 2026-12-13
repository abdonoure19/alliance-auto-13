import { Helmet } from 'react-helmet-async'
import { useLocation } from 'react-router'

import { localizePath } from '@/i18n/locale'

const SITE_URL = (import.meta.env.VITE_SITE_URL ?? '').replace(/\/$/, '')

interface SeoProps {
  title?: string
  description?: string
  noindex?: boolean
}

/** Per-route title/description + canonical and fr/ar hreflang alternates (full SEO pass in phase 11). */
export function Seo({ title, description, noindex }: SeoProps) {
  const { pathname } = useLocation()
  const isAdmin = pathname.startsWith('/admin')
  const fullTitle = title ? `${title} | ALLIANCE AUTO 13` : 'ALLIANCE AUTO 13'
  return (
    <Helmet>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      {isAdmin && <link rel="manifest" href="/manifest.webmanifest" />}
      {isAdmin && <meta name="theme-color" content="#0B1630" />}
      {SITE_URL && !noindex && <link rel="canonical" href={SITE_URL + pathname} />}
      {SITE_URL && !noindex && <link rel="alternate" hrefLang="fr" href={SITE_URL + localizePath(pathname, 'fr')} />}
      {SITE_URL && !noindex && <link rel="alternate" hrefLang="ar" href={SITE_URL + localizePath(pathname, 'ar')} />}
      {SITE_URL && !noindex && <link rel="alternate" hrefLang="x-default" href={SITE_URL + localizePath(pathname, 'fr')} />}
    </Helmet>
  )
}
