import { useTranslation } from 'react-i18next'

import { Reveal } from '@/components/shared/Reveal'
import { useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { featuredVehicles } from '@/lib/catalogue/home'
import type { CatalogueVehicle } from '@/lib/data/types'

import { FeaturedCard } from './FeaturedCard'
import { SectionHeader } from './SectionHeader'

/** Featured (is_featured): mobile snap carousel (≈1.15 card visible), desktop 1 large + 2 small. */
export function FeaturedSection({ vehicles }: { vehicles: CatalogueVehicle[] }) {
  const { t } = useTranslation('pages')
  const lp = useLocalePath()
  const { settings } = useSiteSettings()
  const featured = featuredVehicles(vehicles, settings.homepage.featured_order).slice(0, 6)
  if (!featured.length) return null
  const [lead, ...rest] = featured

  return (
    <Reveal aria-labelledby="featured-title" className="py-3xl lg:py-4xl">
      <SectionHeader
        id="featured-title"
        eyebrow={t('home.featured.eyebrow')}
        title={t('home.featured.title')}
        action={{ to: lp('/vehicules'), label: t('home.featured.seeAll') }}
        className="container-page"
      />
      {/* Mobile / tablet: horizontal snap carousel */}
      <div className="flex snap-x snap-mandatory scroll-px-5 gap-base overflow-x-auto px-5 pb-xs [scrollbar-width:none] md:scroll-px-8 md:px-8 lg:hidden [&::-webkit-scrollbar]:hidden">
        {featured.map((v) => (
          <FeaturedCard key={v.id} vehicle={v} variant="carousel" className="w-[85%] shrink-0 snap-start sm:w-[60%] md:w-[45%]" />
        ))}
      </div>
      {/* Desktop: editorial row */}
      <div className="container-page hidden lg:grid lg:grid-cols-12 lg:gap-lg">
        <FeaturedCard vehicle={lead} variant="large" className={rest.length ? 'col-span-7' : 'col-span-12'} />
        {rest.length > 0 && (
          <div className="col-span-5 grid grid-rows-2 gap-lg">
            {rest.slice(0, 2).map((v) => (
              <FeaturedCard key={v.id} vehicle={v} variant="small" />
            ))}
          </div>
        )}
      </div>
    </Reveal>
  )
}
