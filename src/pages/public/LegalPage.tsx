import { useTranslation } from 'react-i18next'

import { PageHeader } from '@/components/shared/PageHeader'
import { Seo } from '@/components/shared/Seo'
import { DEFAULT_LEGAL, DEFAULT_PRIVACY } from '@/content/defaults'
import { useLang, useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { buildBreadcrumbJsonLd, resolveSiteOrigin } from '@/lib/seoJsonLd'
import type { PageSection } from '@/types/database'

const fill = (text: string, name: string) => text.replaceAll('{{name}}', name)

/**
 * /mentions-legales and /confidentialite — structured sections editable in
 * site_settings.pages.{legal,privacy}; defaults describe the forms' data, the 24-month
 * retention and law 18-07, without any invented business detail.
 */
export default function LegalPage({ variant }: { variant: 'legal' | 'privacy' }) {
  const { t } = useTranslation('pages')
  const lang = useLang()
  const lp = useLocalePath()
  const { settings } = useSiteSettings()
  const edited = (settings.pages?.[variant]?.sections ?? []).filter((s) => s.title_fr?.trim() && s.body_fr?.trim())
  const sections: PageSection[] = edited.length ? edited : variant === 'legal' ? DEFAULT_LEGAL : DEFAULT_PRIVACY
  const name = settings.business_name
  const path = lp(variant === 'legal' ? '/mentions-legales' : '/confidentialite')
  const jsonLd = buildBreadcrumbJsonLd(
    [
      { name: t('common:nav.home'), path: lp('/') },
      { name: t(`${variant}.title`), path },
    ],
    resolveSiteOrigin(),
  )

  return (
    <>
      <Seo title={t(`${variant}.title`)} description={t(`${variant}.description`)} jsonLd={jsonLd} />
      <PageHeader title={t(`${variant}.title`)} />
      <article className="container-page py-xl lg:py-3xl">
        <div className="flex max-w-[48rem] flex-col gap-xl">
          {sections.map((s, i) => {
            const fallback = lang === 'ar' && !s.title_ar?.trim()
            const title = fallback ? s.title_fr : (lang === 'ar' ? s.title_ar : s.title_fr) || s.title_fr
            const bodyFallback = lang === 'ar' && !s.body_ar?.trim()
            const body = bodyFallback ? s.body_fr : lang === 'ar' ? s.body_ar! : s.body_fr
            return (
              <section key={i} lang={fallback ? 'fr' : undefined} dir={fallback ? 'ltr' : undefined} className="flex flex-col gap-sm">
                <h2 className="font-headline text-headline-sm-mobile text-navy-900 lg:text-headline-sm">
                  <span aria-hidden="true" className="num me-sm text-blue-600">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {fill(title, name)}
                </h2>
                <p
                  lang={bodyFallback && !fallback ? 'fr' : undefined}
                  dir={bodyFallback && !fallback ? 'ltr' : undefined}
                  className="text-body-md whitespace-pre-line text-graphite-700"
                >
                  {fill(body, name)}
                </p>
              </section>
            )
          })}
        </div>
      </article>
    </>
  )
}
