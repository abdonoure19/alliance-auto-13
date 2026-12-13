import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { WhySection } from '@/components/home/WhySection'
import { LocalizedText } from '@/components/shared/LocalizedText'
import { PageHeader } from '@/components/shared/PageHeader'
import { Reveal } from '@/components/shared/Reveal'
import { Seo } from '@/components/shared/Seo'
import { Button } from '@/components/ui/button'
import { useLang, useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { buildBreadcrumbJsonLd, resolveSiteOrigin } from '@/lib/seoJsonLd'
import { mediaUrl } from '@/lib/supabase'

const h2 = 'font-headline text-headline-lg-mobile text-navy-900 lg:text-headline-md'

/**
 * /a-propos — story, values, showroom gallery and team, all from site_settings.pages.about.
 * Nothing is invented: until the owner writes them, only a neutral description and the
 * homepage "why" points (site_settings.homepage) are shown.
 */
export default function AboutPage() {
  const { t } = useTranslation('pages')
  const lang = useLang()
  const lp = useLocalePath()
  const { settings } = useSiteSettings()
  const about = settings.pages?.about ?? {}
  const values = (about.values ?? []).filter((v) => v.title_fr || v.title_ar)
  const gallery = (about.gallery ?? []).filter((g) => g.path)
  const team = (about.team ?? []).filter((m) => m.name?.trim())
  const hasStory = !!(about.story_fr?.trim() || about.story_ar?.trim())

  const jsonLd = buildBreadcrumbJsonLd(
    [
      { name: t('common:nav.home'), path: lp('/') },
      { name: t('about.title'), path: lp('/a-propos') },
    ],
    resolveSiteOrigin(),
  )

  return (
    <>
      <Seo title={t('about.title')} description={t('about.intro', { name: settings.business_name })} jsonLd={jsonLd} />
      <PageHeader eyebrow={t('about.eyebrow')} title={t('about.title')}>
        <p className="max-w-prose text-body-lg text-graphite-700">{t('about.intro', { name: settings.business_name })}</p>
      </PageHeader>

      {hasStory && (
        <Reveal aria-labelledby="story-title" className="container-page py-3xl lg:py-4xl">
          <h2 id="story-title" className={h2}>
            {t('about.story')}
          </h2>
          <LocalizedText
            as="p"
            fr={about.story_fr}
            ar={about.story_ar}
            className="mt-base max-w-prose text-body-lg whitespace-pre-line text-graphite-700"
          />
        </Reveal>
      )}

      {values.length > 0 ? (
        <Reveal aria-labelledby="values-title" className="bg-navy-900 py-3xl text-white lg:py-4xl">
          <div className="container-page">
            <h2 id="values-title" className="font-headline text-headline-lg-mobile text-white lg:text-headline-md">
              {t('about.values')}
            </h2>
            <ol className="mt-lg grid grid-cols-1 gap-base sm:grid-cols-2 lg:grid-cols-4 lg:gap-lg">
              {values.map((v, i) => (
                <li key={i} className="flex flex-col gap-md rounded border border-silver-300/30 bg-navy-800 p-lg">
                  <span aria-hidden="true" className="font-display text-headline-md text-blue-500 italic tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <LocalizedText as="h3" fr={v.title_fr} ar={v.title_ar} className="font-headline text-headline-sm text-white" />
                  <LocalizedText as="p" fr={v.body_fr} ar={v.body_ar} className="text-body-md text-silver-300" />
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      ) : (
        <WhySection />
      )}

      {gallery.length > 0 && (
        <Reveal aria-labelledby="gallery-title" className="container-page py-3xl lg:py-4xl">
          <h2 id="gallery-title" className={h2}>
            {t('about.gallery')}
          </h2>
          <ul className="mt-lg grid grid-cols-2 gap-sm lg:grid-cols-3 lg:gap-base">
            {gallery.map((g, i) => (
              <li key={g.path} className={i === 0 ? 'col-span-2 lg:row-span-2' : undefined}>
                <img
                  src={mediaUrl(g.path, 'site-media') ?? undefined}
                  alt={(lang === 'ar' ? g.alt_ar || g.alt_fr : g.alt_fr) ?? ''}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] size-full rounded object-cover"
                />
              </li>
            ))}
          </ul>
        </Reveal>
      )}

      {team.length > 0 && (
        <Reveal aria-labelledby="team-title" className="bg-graphite-100 py-3xl lg:py-4xl">
          <div className="container-page">
            <h2 id="team-title" className={h2}>
              {t('about.team')}
            </h2>
            <ul className="mt-lg grid grid-cols-2 gap-base sm:grid-cols-3 lg:grid-cols-4">
              {team.map((m) => (
                <li key={m.name} className="flex flex-col gap-sm rounded border border-graphite-100 bg-white p-base">
                  {m.photo_path && (
                    <img
                      src={mediaUrl(m.photo_path, 'site-media') ?? undefined}
                      alt=""
                      loading="lazy"
                      className="aspect-square w-full rounded-sm object-cover"
                    />
                  )}
                  <p className="font-headline text-headline-sm-mobile text-navy-900">
                    <bdi>{m.name}</bdi>
                  </p>
                  <LocalizedText as="p" fr={m.role_fr} ar={m.role_ar} className="text-body-md text-graphite-500" />
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      )}

      <section className="container-page flex flex-col items-start gap-base py-3xl lg:py-4xl">
        <Button asChild>
          <Link to={lp('/vehicules')}>
            {t('about.cta')}
            <ArrowRight className="rtl:rotate-180" aria-hidden="true" />
          </Link>
        </Button>
      </section>
    </>
  )
}
