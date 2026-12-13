import { useTranslation } from 'react-i18next'

import { Reveal } from '@/components/shared/Reveal'
import { useLocalePath } from '@/hooks/useLang'
import { brandStock } from '@/lib/catalogue/home'
import type { CatalogueSnapshot } from '@/lib/data/types'

import { BrandTile } from './BrandTile'
import { SectionHeader } from './SectionHeader'

/** Brands with ≥ 1 available/reserved vehicle only — 4 columns mobile, 8 desktop. */
export function BrandsSection({ snapshot }: { snapshot: CatalogueSnapshot }) {
  const { t } = useTranslation('pages')
  const lp = useLocalePath()
  const items = brandStock(snapshot.vehicles, snapshot.brands)
  if (!items.length) return null
  return (
    <Reveal aria-labelledby="brands-title" className="container-page">
      <SectionHeader
        id="brands-title"
        eyebrow={t('home.brands.eyebrow')}
        title={t('home.brands.title')}
        action={{ to: lp('/marques'), label: t('home.brands.all') }}
      />
      <div className="grid grid-cols-4 gap-sm lg:grid-cols-8 lg:gap-md">
        {items.slice(0, 16).map((item) => (
          <BrandTile key={item.brand.id} item={item} />
        ))}
      </div>
    </Reveal>
  )
}
