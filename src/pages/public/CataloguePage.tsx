import { useTranslation } from 'react-i18next'

import { CatalogueView } from '@/components/catalogue/CatalogueView'
import { Seo } from '@/components/shared/Seo'
import { useLocalePath } from '@/hooks/useLang'
import type { LockedFilters } from '@/lib/catalogue/filters'
import { buildBreadcrumbJsonLd, resolveSiteOrigin } from '@/lib/seoJsonLd'

const LOCKS: Record<'all' | 'new' | 'used', LockedFilters> = {
  all: {},
  new: { condition: 'new' },
  used: { condition: 'used' },
}
const TITLES = { all: 'title', new: 'titleNew', used: 'titleUsed' } as const
const PATHS = { all: '/vehicules', new: '/neufs', used: '/occasions' } as const

/** /vehicules, /neufs, /occasions (and /ar/…): same view, condition locked by the route. */
export default function CataloguePage({ variant }: { variant: 'all' | 'new' | 'used' }) {
  const { t } = useTranslation('catalogue')
  const lp = useLocalePath()
  const title = t(TITLES[variant])
  const canonicalPath = lp(PATHS[variant])
  const jsonLd = buildBreadcrumbJsonLd(
    [
      { name: t('common:nav.home'), path: lp('/') },
      { name: title, path: canonicalPath },
    ],
    resolveSiteOrigin(),
  )
  return (
    <>
      <Seo title={title} description={t('common:tagline')} canonicalPath={canonicalPath} jsonLd={jsonLd} />
      <CatalogueView key={variant} title={title} eyebrow={t('eyebrow')} locked={LOCKS[variant]} />
    </>
  )
}
