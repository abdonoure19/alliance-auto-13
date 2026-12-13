import { useTranslation } from 'react-i18next'

import { LeadForm } from '@/components/forms/LeadForm'
import { ContactButtons, ContactRows, MapCard } from '@/components/shared/ContactDetails'
import { Reveal } from '@/components/shared/Reveal'
import { useContactInfo } from '@/hooks/useContactInfo'

import { SectionHeader } from './SectionHeader'

/**
 * Contact block: map (tap → map_url), opening hours, WhatsApp / Appeler, short contact form.
 * Every detail comes from site_settings and is hidden while empty; the form always shows.
 */
export function HomeContact() {
  const { t } = useTranslation('pages')
  const info = useContactInfo()
  const hasDetails = !!(info.address || info.hours.length || info.wa || info.tel)

  return (
    <Reveal aria-labelledby="contact-title" className="bg-graphite-100 py-3xl lg:py-4xl">
      <div className="container-page grid grid-cols-1 items-start gap-xl lg:grid-cols-12">
        <div className="flex flex-col gap-lg lg:col-span-5">
          <SectionHeader id="contact-title" eyebrow={t('home.contact.eyebrow')} title={t('home.contact.title')} className="mb-0 lg:mb-0" />
          {hasDetails && (
            <div className="flex flex-col gap-md rounded border border-silver-300/40 bg-white p-lg">
              <ContactRows info={info} />
              <ContactButtons info={info} className="pt-sm" />
            </div>
          )}
          <MapCard info={info} />
        </div>
        <div className="rounded border border-silver-300/40 bg-white p-lg shadow-soft lg:col-span-7 lg:p-xl">
          <h3 className="font-headline text-headline-sm-mobile text-navy-900 lg:text-headline-md">{t('home.contact.formTitle')}</h3>
          <p className="mt-xs mb-lg text-body-md text-graphite-500">{t('home.contact.formIntro')}</p>
          <LeadForm type="contact" compact />
        </div>
      </div>
    </Reveal>
  )
}
