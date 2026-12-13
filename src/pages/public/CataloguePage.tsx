import { useTranslation } from 'react-i18next'

import { CatalogueView } from '@/components/catalogue/CatalogueView'
import { Seo } from '@/components/shared/Seo'
import type { LockedFilters } from '@/lib/catalogue/filters'

const LOCKS: Record<'all' | 'new' | 'used', LockedFilters> = {
  all: {},
  new: { condition: 'new' },
  used: { condition: 'used' },
}
const TITLES = { all: 'title', new: 'titleNew', used: 'titleUsed' } as const

/** /vehicules, /neufs, /occasions (and /ar/…): same view, condition locked by the route. */
export default function CataloguePage({ variant }: { variant: 'all' | 'new' | 'used' }) {
  const { t } = useTranslation('catalogue')
  const title = t(TITLES[variant])
  return (
    <>
      <Seo title={title} />
      <CatalogueView key={variant} title={title} eyebrow={t('eyebrow')} locked={LOCKS[variant]} />
    </>
  )
}
