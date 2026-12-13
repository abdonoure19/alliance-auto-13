import { useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { DemoBanner } from '@/components/layout/DemoBanner'
import { Seo } from '@/components/shared/Seo'
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Button } from '@/components/ui/button'
import { useLang, useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { countPublicVehicles } from '@/lib/data/reference'
import { queryKeys } from '@/lib/query'
import { whatsappUrl } from '@/lib/whatsapp'

/**
 * Phase 1: hero shell only (headline from site_settings, live stock count).
 * Full homepage (photo hero, quick search, featured, brands, videos…) in phase 3.
 */
export default function HomePage() {
  const { t } = useTranslation(['common', 'catalogue'])
  const lp = useLocalePath()
  const lang = useLang()
  const { settings } = useSiteSettings()
  const { data: count } = useQuery({ queryKey: [...queryKeys.publicVehicles(), 'count'], queryFn: countPublicVehicles })
  const headline =
    (lang === 'ar' ? settings.homepage.hero_headline_ar : settings.homepage.hero_headline_fr) ??
    (lang === 'ar' ? 'سيارتك القادمة موجودة لدينا بالفعل.' : 'Votre prochaine voiture est déjà chez nous.')
  const wa = whatsappUrl(settings.whatsapp, t('whatsappMessage.general', { name: settings.business_name }))

  return (
    <>
      <Seo description={t('tagline')} />
      <section className="bg-navy-950 text-white lg:pt-[72px]">
        <div className="container-page flex flex-col gap-base pt-2xl pb-3xl lg:min-h-[480px] lg:justify-center lg:gap-lg lg:py-4xl">
          {count != null && count > 0 && (
            <p className="font-label text-label-sm text-blue-300 uppercase lg:text-label-md">
              {t('catalogue:availableCount', { count })}
            </p>
          )}
          <h1 className="hero-slant max-w-(--container-3xl) font-display text-display-lg-mobile text-balance text-white italic lg:text-display-lg">
            {headline}
          </h1>
          <p className="max-w-prose text-body-md text-silver-300 lg:text-body-lg">{t('tagline')}</p>
          <div className="flex flex-col gap-sm pt-xs sm:flex-row">
            <Button asChild>
              <Link to={lp('/vehicules')}>
                {t('actions.seeVehicles')}
                <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
              </Link>
            </Button>
            {wa && (
              <Button asChild variant="whatsapp">
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon aria-hidden="true" />
                  {t('actions.whatsapp')}
                </a>
              </Button>
            )}
          </div>
        </div>
      </section>
      <DemoBanner />
      <section className="container-page py-3xl">
        <p className="text-center font-label text-label-md text-graphite-500">{t('placeholder.phase', { phase: 3 })}</p>
      </section>
    </>
  )
}
