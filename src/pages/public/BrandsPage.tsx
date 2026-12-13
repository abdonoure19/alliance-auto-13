import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Segmented } from '@/components/catalogue/controls'
import { BrandTile } from '@/components/home/BrandTile'
import { PageHeader } from '@/components/shared/PageHeader'
import { Seo } from '@/components/shared/Seo'
import { EmptyState, ErrorState } from '@/components/shared/States'
import { Skeleton } from '@/components/ui/skeleton'
import { useLocalePath } from '@/hooks/useLang'
import { useCatalogue } from '@/hooks/useVehicles'
import { brandStock } from '@/lib/catalogue/home'
import { buildBreadcrumbJsonLd, resolveSiteOrigin } from '@/lib/seoJsonLd'
import type { BrandOrigin } from '@/types/database'

type OriginFilter = 'all' | Exclude<BrandOrigin, 'other'>
const ORIGINS: OriginFilter[] = ['all', 'europe', 'asia', 'america']

/** /marques — every brand in stock with its live count, filterable by origin. */
export default function BrandsPage() {
  const { t } = useTranslation('pages')
  const lp = useLocalePath()
  const { data, isPending, isError, refetch } = useCatalogue()
  const [origin, setOrigin] = useState<OriginFilter>('all')
  const all = useMemo(() => (data ? brandStock(data.vehicles, data.brands) : []), [data])
  const available = ORIGINS.filter((o) => o === 'all' || all.some((i) => i.brand.origin === o))
  const items = origin === 'all' ? all : all.filter((i) => i.brand.origin === origin)
  const jsonLd = buildBreadcrumbJsonLd(
    [
      { name: t('common:nav.home'), path: lp('/') },
      { name: t('brandsPage.title'), path: lp('/marques') },
    ],
    resolveSiteOrigin(),
  )

  return (
    <div className="flex-1 bg-graphite-100">
      <Seo title={t('brandsPage.title')} description={t('brandsPage.description')} jsonLd={jsonLd} />
      <PageHeader eyebrow={t('brandsPage.eyebrow')} title={t('brandsPage.title')}>
        <p className="max-w-prose text-body-md text-graphite-500">{t('brandsPage.description')}</p>
      </PageHeader>
      <div className="container-page flex flex-col gap-lg py-xl lg:py-2xl">
        {available.length > 2 && (
          <div className="w-full sm:w-auto sm:self-start">
            <Segmented<OriginFilter>
              label={t('brandsPage.originLabel')}
              value={origin}
              onChange={setOrigin}
              options={available.map((o) => ({ value: o, label: t(`brandsPage.origin.${o}`) }))}
            />
          </div>
        )}
        {isPending ? (
          <div className="grid grid-cols-3 gap-sm sm:grid-cols-4 lg:grid-cols-6" aria-busy="true">
            {Array.from({ length: 12 }, (_, i) => (
              <Skeleton key={i} className="h-[72px]" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : items.length ? (
          <ul className="grid grid-cols-3 gap-sm sm:grid-cols-4 lg:grid-cols-6 lg:gap-md">
            {items.map((item) => (
              <li key={item.brand.id} className="flex">
                <BrandTile item={item} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={t('brandsPage.empty')} />
        )}
      </div>
    </div>
  )
}
