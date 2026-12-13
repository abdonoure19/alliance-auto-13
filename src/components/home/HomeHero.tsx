import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Button } from '@/components/ui/button'
import { useHeroBanner } from '@/hooks/useContent'
import { useLang, useLocalePath } from '@/hooks/useLang'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { featuredVehicles, inStock } from '@/lib/catalogue/home'
import type { CatalogueSnapshot } from '@/lib/data/types'
import { imageSources } from '@/lib/images'
import { trackContactClick } from '@/lib/leads'
import { whatsappUrl } from '@/lib/whatsapp'

/**
 * Hero (Stitch). Photo = active `hero` banner, else the cover of the latest featured vehicle.
 * Mobile: static 16:10 picture, text BELOW it. Desktop: full-bleed composition in 3 depth layers
 * (blurred background, vehicle, reflection) driven by CSS scroll timelines (see index.css).
 */
export function HomeHero({ snapshot }: { snapshot: CatalogueSnapshot | undefined }) {
  const { t } = useTranslation(['pages', 'common'])
  const lang = useLang()
  const lp = useLocalePath()
  const { settings } = useSiteSettings()
  const { data: banner, isPending: bannerPending } = useHeroBanner()
  const desktop = useMediaQuery('(min-width: 64rem)')

  const featured = snapshot ? featuredVehicles(snapshot.vehicles, settings.homepage.featured_order) : []
  const fallback = featured[0] ?? (snapshot ? inStock(snapshot.vehicles)[0] : undefined)
  const src = banner
    ? imageSources(banner.image_path, { bucket: 'site-media', sizes: '100vw' })
    : fallback
      ? imageSources(fallback.cover_path, { sizes: desktop ? '60vw' : '100vw' })
      : null
  const image = !bannerPending ? src : null
  const alt =
    (banner && (lang === 'ar' ? banner.title_ar || banner.title_fr : banner.title_fr)) ||
    (fallback ? [fallback.brand_name, fallback.model_name].filter(Boolean).join(' ') : t('home.hero.imageAlt'))

  const hp = settings.homepage
  const headline = (lang === 'ar' ? hp.hero_headline_ar : hp.hero_headline_fr)?.trim() || t('home.hero.defaultHeadline')
  const subtitle = (lang === 'ar' ? hp.hero_subtitle_ar : hp.hero_subtitle_fr)?.trim() || t('common:tagline')
  const count = snapshot ? inStock(snapshot.vehicles).length : null
  const wa = whatsappUrl(settings.whatsapp, t('common:whatsappMessage.general', { name: settings.business_name }))

  const text = (
    <>
      <p className="min-h-4 font-label text-label-sm text-blue-300 uppercase tabular-nums lg:text-label-md">
        {count !== null && count > 0 && t('home.hero.available', { count })}
      </p>
      <h1 id="hero-title" className="hero-slant line-clamp-3 font-display text-display-lg-mobile text-balance text-white italic lg:line-clamp-2 lg:pb-sm lg:text-display-lg">
        {headline}
      </h1>
      <p className="hidden max-w-[36rem] text-body-lg text-pretty text-silver-300 lg:block">{subtitle}</p>
      <div className="flex flex-col gap-sm pt-xs sm:flex-row lg:gap-base lg:pt-sm">
        <Button asChild>
          <Link to={lp('/vehicules')}>
            {t('common:actions.seeVehicles')}
            <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
          </Link>
        </Button>
        {wa && (
          <Button asChild variant="whatsapp">
            <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick('whatsapp')}>
              <WhatsAppIcon aria-hidden="true" />
              {t('common:actions.whatsapp')}
            </a>
          </Button>
        )}
      </div>
    </>
  )

  if (!desktop) {
    return (
      <section aria-labelledby="hero-title" className="bg-navy-950 text-white">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-navy-900 cut-8deg-sm">
          {image && (
            <img {...image} alt={alt} width={1600} height={1000} loading="eager" fetchPriority="high" decoding="async" className="size-full object-cover" />
          )}
          <div className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-navy-950 to-transparent" />
        </div>
        <div className="flex flex-col gap-base px-5 pt-base pb-2xl">
          {text}
        </div>
      </section>
    )
  }

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-navy-950 text-white">
      {image && (
        <>
          {/* Layer 1 — background: same photo, blurred and dimmed */}
          <img
            src={image.src}
            alt=""
            aria-hidden="true"
            decoding="async"
            className="hero-layer-bg absolute inset-0 -z-10 size-full scale-110 object-cover opacity-50 blur-2xl"
          />
          {/* Layer 2 — vehicle, 8° signature cut */}
          <div className="hero-layer-car absolute end-0 top-[96px] -z-10 aspect-[16/10] w-[60%] overflow-hidden cut-8deg">
            <img {...image} alt={alt} width={1600} height={1000} loading="eager" fetchPriority="high" decoding="async" className="size-full object-cover" />
          </div>
          {/* Layer 3 — floor reflection */}
          <div
            aria-hidden="true"
            className="hero-layer-reflect absolute end-0 top-[calc(96px+60vw*10/16)] -z-10 aspect-[16/10] w-[60%] -scale-y-100 overflow-hidden opacity-60 [mask-image:linear-gradient(to_top,rgb(0_0_0/0.45),transparent_45%)]"
          >
            <img src={image.src} alt="" decoding="async" className="size-full object-cover blur-[2px]" />
          </div>
        </>
      )}
      {/* Scrims: navy → transparent only (inline-start for the text, bottom for the quick search) */}
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-navy-950 via-navy-950/85 to-transparent rtl:bg-linear-to-l" />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-navy-950 via-transparent to-transparent" />
      <div className="container-page flex min-h-[600px] items-center pt-[72px]">
        <div className="flex max-w-[56rem] flex-col gap-lg py-4xl">
          {text}
        </div>
      </div>
    </section>
  )
}
