import { useMemo } from 'react'
import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { CatalogueView } from '@/components/catalogue/CatalogueView'
import { Seo } from '@/components/shared/Seo'
import { useLocalePath } from '@/hooks/useLang'
import { useCatalogue } from '@/hooks/useVehicles'
import { buildBreadcrumbJsonLd, resolveSiteOrigin } from '@/lib/seoJsonLd'

import NotFoundPage from './NotFoundPage'

/** /marques/:brand — catalogue locked on one brand; unknown brand → 404. */
export default function BrandCataloguePage() {
  const { t } = useTranslation('catalogue')
  const lp = useLocalePath()
  const { brand = '' } = useParams()
  const { data } = useCatalogue()
  const locked = useMemo(() => ({ brands: [brand] }), [brand])
  const name = data?.brands.find((b) => b.slug === brand)?.name
  const origin = resolveSiteOrigin()
  const jsonLd = name
    ? buildBreadcrumbJsonLd(
        [
          { name: t('common:nav.home'), path: lp('/') },
          { name: t('brandsTitle'), path: lp('/marques') },
          { name, path: lp(`/marques/${brand}`) },
        ],
        origin,
      )
    : undefined

  if (data && !name) return <NotFoundPage />
  return (
    <>
      <Seo
        title={name ?? t('brandsTitle')}
        description={`${name ?? t('brandsTitle')} — ALLIANCE AUTO 13`}
        canonicalPath={lp(`/marques/${brand}`)}
        jsonLd={jsonLd}
      />
      <CatalogueView key={brand} title={name ?? '…'} eyebrow={t('brandEyebrow')} locked={locked} />
    </>
  )
}
