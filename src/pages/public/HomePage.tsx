import { useTranslation } from 'react-i18next'

import { BrandsSection } from '@/components/home/BrandsSection'
import { ConditionTabsSection } from '@/components/home/ConditionTabsSection'
import { ConsignmentTeaser } from '@/components/home/ConsignmentTeaser'
import { FeaturedSection } from '@/components/home/FeaturedSection'
import { HomeContact } from '@/components/home/HomeContact'
import { HomeHero } from '@/components/home/HomeHero'
import { LatestSection } from '@/components/home/LatestSection'
import { QuickSearch } from '@/components/home/QuickSearch'
import { ShortcutsSection } from '@/components/home/ShortcutsSection'
import { TestimonialsSection } from '@/components/home/TestimonialsSection'
import { VideosSection } from '@/components/home/VideosSection'
import { WhySection } from '@/components/home/WhySection'
import { DemoBanner } from '@/components/layout/DemoBanner'
import { Seo } from '@/components/shared/Seo'
import { ErrorState } from '@/components/shared/States'
import { Skeleton } from '@/components/ui/skeleton'
import { useLang } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { useCatalogue } from '@/hooks/useVehicles'
import { buildAutoDealerJsonLd, resolveSiteOrigin } from '@/lib/seoJsonLd'

/**
 * Homepage — the 11 sections in the blueprint order: hero, quick search, featured, latest
 * arrivals, new/used tabs, brands, budget & body shortcuts, why us, videos, testimonials, contact.
 * Sections without data (no featured vehicle, no video, no testimonial…) are not rendered.
 */
export default function HomePage() {
  const { t } = useTranslation()
  const lang = useLang()
  const { settings } = useSiteSettings()
  const { data: snapshot, isError, refetch } = useCatalogue()
  const autoDealerLd = buildAutoDealerJsonLd(settings, resolveSiteOrigin(), lang)

  return (
    <>
      <Seo description={t('tagline')} jsonLd={autoDealerLd} />
      <HomeHero snapshot={snapshot} />
      <QuickSearch snapshot={snapshot} />
      <DemoBanner className="mt-lg" />
      {snapshot ? (
        <>
          <FeaturedSection vehicles={snapshot.vehicles} />
          <LatestSection vehicles={snapshot.vehicles} />
          <ConditionTabsSection vehicles={snapshot.vehicles} />
          <BrandsSection snapshot={snapshot} />
          <ShortcutsSection vehicles={snapshot.vehicles} />
        </>
      ) : isError ? (
        <div className="container-page py-3xl">
          <ErrorState onRetry={() => void refetch()} />
        </div>
      ) : (
        <div className="container-page grid grid-cols-1 gap-base py-3xl sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/3] w-full" />
          ))}
        </div>
      )}
      <WhySection />
      <VideosSection vehicles={snapshot?.vehicles ?? []} />
      <TestimonialsSection />
      <ConsignmentTeaser />
      <HomeContact />
    </>
  )
}
