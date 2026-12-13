import { useTranslation } from 'react-i18next'

import { LeadForm } from '@/components/forms/LeadForm'
import { ContactButtons, ContactRows, MapCard } from '@/components/shared/ContactDetails'
import { PageHeader } from '@/components/shared/PageHeader'
import { Seo } from '@/components/shared/Seo'
import { useContactInfo } from '@/hooks/useContactInfo'
import { useLang, useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { buildAutoDealerJsonLd, buildBreadcrumbJsonLd, resolveSiteOrigin } from '@/lib/seoJsonLd'

/**
 * /contact — address (fr/ar), map, hours, WhatsApp, phone, e-mail: all from site_settings and
 * hidden while empty — plus the full contact form (name, DZ phone, wilaya, message, consent, honeypot).
 */
export default function ContactPage() {
  const { t } = useTranslation('pages')
  const lang = useLang()
  const lp = useLocalePath()
  const { settings } = useSiteSettings()
  const info = useContactInfo()
  const origin = resolveSiteOrigin()
  const jsonLd = [
    buildAutoDealerJsonLd(settings, origin, lang),
    buildBreadcrumbJsonLd(
      [
        { name: t('common:nav.home'), path: lp('/') },
        { name: t('contactPage.title'), path: lp('/contact') },
      ],
      origin,
    ),
  ]

  return (
    <div className="flex-1 bg-graphite-100">
      <Seo title={t('contactPage.title')} description={t('contactPage.description')} jsonLd={jsonLd} />
      <PageHeader eyebrow={t('contactPage.eyebrow')} title={t('contactPage.title')} />
      <div className="container-page grid grid-cols-1 items-start gap-xl py-xl lg:grid-cols-12 lg:py-3xl">
        <div className="flex flex-col gap-lg lg:col-span-5">
          {info.isEmpty ? (
            <p className="rounded border border-silver-300/40 bg-white p-lg text-body-md text-graphite-700">{t('contactPage.pending')}</p>
          ) : (
            <div className="flex flex-col gap-md rounded border border-silver-300/40 bg-white p-lg">
              <ContactRows info={info} showEmail />
              <ContactButtons info={info} className="pt-sm" />
            </div>
          )}
          <MapCard info={info} />
        </div>
        <section
          aria-labelledby="contact-form-title"
          className="rounded border border-silver-300/40 bg-white p-lg shadow-soft lg:col-span-7 lg:p-xl"
        >
          <h2 id="contact-form-title" className="font-headline text-headline-sm-mobile text-navy-900 lg:text-headline-md">
            {t('contactPage.formTitle')}
          </h2>
          <p className="mt-xs mb-lg text-body-md text-graphite-500">{t('contactPage.formIntro')}</p>
          <LeadForm type="contact" />
        </section>
      </div>
    </div>
  )
}
