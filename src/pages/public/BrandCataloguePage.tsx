import { useMemo } from 'react'
import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { CatalogueView } from '@/components/catalogue/CatalogueView'
import { Seo } from '@/components/shared/Seo'
import { useCatalogue } from '@/hooks/useVehicles'

import NotFoundPage from './NotFoundPage'

/** /marques/:brand — catalogue locked on one brand; unknown brand → 404. */
export default function BrandCataloguePage() {
  const { t } = useTranslation('catalogue')
  const { brand = '' } = useParams()
  const { data } = useCatalogue()
  const locked = useMemo(() => ({ brands: [brand] }), [brand])
  const name = data?.brands.find((b) => b.slug === brand)?.name

  if (data && !name) return <NotFoundPage />
  return (
    <>
      <Seo title={name ?? t('brandsTitle')} />
      <CatalogueView key={brand} title={name ?? '…'} eyebrow={t('brandEyebrow')} locked={locked} />
    </>
  )
}
