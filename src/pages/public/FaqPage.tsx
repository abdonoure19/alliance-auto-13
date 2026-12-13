import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { LocalizedText } from '@/components/shared/LocalizedText'
import { PageHeader } from '@/components/shared/PageHeader'
import { Seo } from '@/components/shared/Seo'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { DEFAULT_FAQ } from '@/content/defaults'
import { useLang, useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { buildBreadcrumbJsonLd, resolveSiteOrigin } from '@/lib/seoJsonLd'

/** /faq — accordion from site_settings.homepage.faq, or the default Q&A until the owner edits it. */
export default function FaqPage() {
  const { t } = useTranslation('pages')
  const lang = useLang()
  const lp = useLocalePath()
  const { settings } = useSiteSettings()
  const origin = resolveSiteOrigin()
  const edited = (settings.homepage.faq ?? []).filter((f) => f.q_fr?.trim() && f.a_fr?.trim())
  const items = edited.length ? edited : DEFAULT_FAQ
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: lang,
      mainEntity: items.map((f) => ({
        '@type': 'Question',
        name: (lang === 'ar' && f.q_ar) || f.q_fr,
        acceptedAnswer: { '@type': 'Answer', text: (lang === 'ar' && f.a_ar) || f.a_fr },
      })),
    },
    buildBreadcrumbJsonLd(
      [
        { name: t('common:nav.home'), path: lp('/') },
        { name: t('faq.title'), path: lp('/faq') },
      ],
      origin,
    ),
  ]

  return (
    <>
      <Seo title={t('faq.title')} description={t('faq.description')} jsonLd={jsonLd} />
      <PageHeader eyebrow={t('faq.eyebrow')} title={t('faq.title')}>
        <p className="max-w-prose text-body-md text-graphite-500">{t('faq.description')}</p>
      </PageHeader>
      <div className="container-page grid grid-cols-1 gap-xl py-xl lg:grid-cols-12 lg:py-3xl">
        <Accordion type="single" collapsible className="lg:col-span-8">
          {items.map((f, i) => (
            <AccordionItem key={i} value={`q${i}`}>
              <AccordionTrigger>
                <LocalizedText fr={f.q_fr} ar={f.q_ar} />
              </AccordionTrigger>
              <AccordionContent>
                <LocalizedText as="p" fr={f.a_fr} ar={f.a_ar} className="max-w-prose text-body-md text-graphite-700" />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <aside className="flex flex-col items-start gap-base self-start rounded border border-graphite-100 bg-graphite-100 p-lg lg:col-span-4">
          <p className="font-headline text-headline-sm-mobile text-navy-900">{t('faq.more')}</p>
          <Button asChild>
            <Link to={lp('/contact')}>{t('faq.contact')}</Link>
          </Button>
        </aside>
      </div>
    </>
  )
}
