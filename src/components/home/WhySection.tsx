import { useTranslation } from 'react-i18next'

import { LocalizedText } from '@/components/shared/LocalizedText'
import { Reveal } from '@/components/shared/Reveal'
import { useSiteSettings } from '@/hooks/useSiteSettings'

import { SectionHeader } from './SectionHeader'

/** "Pourquoi" band (Stitch): navy-900, 4 numbered cards, no icons in circles. Texts = site_settings.homepage.why_points. */
export function WhySection() {
  const { t } = useTranslation('pages')
  const { settings } = useSiteSettings()
  const points = (settings.homepage.why_points ?? []).filter((p) => p.title_fr || p.title_ar).slice(0, 4)
  if (!points.length) return null
  return (
    <Reveal aria-labelledby="why-title" className="bg-navy-900 py-3xl text-white lg:py-4xl">
      <div className="container-page">
        <SectionHeader id="why-title" dark eyebrow={t('home.why.eyebrow')} title={t('home.why.title', { name: settings.business_name })} />
        <ol className="grid grid-cols-1 gap-base sm:grid-cols-2 lg:grid-cols-4 lg:gap-lg">
          {points.map((p, i) => (
            <li key={i} className="flex flex-col gap-md rounded border border-silver-300/30 bg-navy-800 p-lg">
              <span aria-hidden="true" className="font-display text-headline-md text-blue-500 italic tabular-nums">
                {String(i + 1).padStart(2, '0')}
              </span>
              <LocalizedText as="h3" fr={p.title_fr} ar={p.title_ar} className="font-headline text-headline-sm text-white" />
              <LocalizedText as="p" fr={p.body_fr} ar={p.body_ar} className="text-body-md text-silver-300" />
            </li>
          ))}
        </ol>
      </div>
    </Reveal>
  )
}
