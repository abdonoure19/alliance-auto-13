import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { LocalizedText } from '@/components/shared/LocalizedText'
import { Reveal } from '@/components/shared/Reveal'
import { useTestimonials } from '@/hooks/useContent'

import { SectionHeader } from './SectionHeader'

/** Published (consented) testimonials only. None → the whole section is absent. */
export function TestimonialsSection() {
  const { t } = useTranslation('pages')
  const { data: items = [] } = useTestimonials()
  if (!items.length) return null
  return (
    <Reveal aria-labelledby="testimonials-title" className="container-page pb-3xl lg:pb-4xl">
      <SectionHeader id="testimonials-title" eyebrow={t('home.testimonials.eyebrow')} title={t('home.testimonials.title')} />
      <ul className="grid grid-cols-1 gap-base md:grid-cols-2 lg:grid-cols-3 lg:gap-lg">
        {items.map((item) => (
          <li key={item.id}>
            <figure className="flex h-full flex-col gap-md rounded border border-graphite-100 bg-white p-lg shadow-soft">
              {item.rating && (
                <p className="flex gap-xs text-warning" aria-label={t('home.testimonials.rating', { rating: item.rating })}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} className={i < item.rating! ? 'size-4 fill-current' : 'size-4 text-silver-300'} aria-hidden="true" />
                  ))}
                </p>
              )}
              <blockquote className="flex-1 text-body-md text-graphite-700">
                <LocalizedText as="p" fr={item.body_fr} ar={item.body_ar} />
              </blockquote>
              <figcaption className="border-t border-graphite-100 pt-sm font-label text-label-md text-navy-900">
                <bdi>{item.author_name}</bdi>
                {item.city && <span className="text-graphite-500"> · {item.city}</span>}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Reveal>
  )
}
