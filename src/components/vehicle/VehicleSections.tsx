import { BadgeCheck, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useLang } from '@/hooks/useLang'
import type { CatalogueVehicle, FeatureLite } from '@/lib/data/types'
import { formatNumber } from '@/lib/price'
import { cn } from '@/lib/utils'
import type { FeatureCategory } from '@/types/database'

import { VehicleCard } from './VehicleCard'

const card = 'rounded border border-silver-300/40 bg-white p-base lg:p-xl'
const h2 = 'font-headline text-headline-sm-mobile text-navy-900 lg:text-headline-sm'
const dash = '—'

/** The 6 key tiles (Stitch): year, mileage, fuel, gearbox, power, body. */
export function KeySpecs({ v, className }: { v: CatalogueVehicle; className?: string }) {
  const { t } = useTranslation(['vehicle', 'common'])
  const tiles: [string, React.ReactNode][] = [
    [t('specs.year'), v.year ? <span className="num">{v.year}</span> : dash],
    [
      t('specs.mileage'),
      v.condition === 'new' ? (
        t('common:spec.new')
      ) : v.mileage_km != null ? (
        <>
          <span className="num">{formatNumber(v.mileage_km)}</span> {t('common:spec.kmUnit')}
        </>
      ) : (
        dash
      ),
    ],
    [t('specs.fuel'), v.fuel ? t(`common:enums.fuel.${v.fuel}`) : dash],
    [t('specs.transmission'), v.transmission ? t(`common:enums.transmissionShort.${v.transmission}`) : dash],
    [
      t('specs.power'),
      v.power_hp ? (
        <>
          <span className="num">{v.power_hp}</span> {t('common:spec.hp', { value: '' }).trim()}
        </>
      ) : (
        dash
      ),
    ],
    [t('specs.body'), v.body_type ? t(`common:enums.body.${v.body_type}`) : dash],
  ]
  return (
    <dl className={cn('grid grid-cols-3 gap-sm md:grid-cols-6', className)}>
      {tiles.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-xs rounded-sm bg-graphite-100 p-sm md:p-md">
          <dt className="font-label text-label-sm text-graphite-500">{label}</dt>
          <dd className="font-label text-label-md font-semibold text-navy-900">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Two-column technical sheet; empty values are skipped. */
export function TechSheet({ v }: { v: CatalogueVehicle }) {
  const { t } = useTranslation(['vehicle', 'common'])
  const rows: [string, React.ReactNode][] = []
  const add = (label: string, value: React.ReactNode | null | undefined | false) => {
    if (value !== null && value !== undefined && value !== false && value !== '') rows.push([label, value])
  }
  add(t('specs.reference'), <span className="num">{v.reference}</span>)
  add(t('specs.condition'), v.condition && t(`common:enums.condition.${v.condition}`))
  add(t('specs.engine'), v.engine && <bdi>{v.engine}</bdi>)
  add(t('specs.transmission'), v.transmission && t(`common:enums.transmission.${v.transmission}`))
  add(t('specs.colorExt'), v.color_ext && <bdi>{v.color_ext}</bdi>)
  add(t('specs.colorInt'), v.color_int && <bdi>{v.color_int}</bdi>)
  if (v.doors || v.seats)
    add(
      t('specs.doorsSeats'),
      <>
        {v.doors != null && (
          <>
            <span className="num">{v.doors}</span> {t('specs.doors')}
          </>
        )}
        {v.doors != null && v.seats != null && ' · '}
        {v.seats != null && (
          <>
            <span className="num">{v.seats}</span> {t('specs.seats')}
          </>
        )}
      </>,
    )
  add(t('specs.origin'), v.origin && t(`common:enums.origin.${v.origin}`))
  if (v.condition === 'used' && v.first_hand != null) add(t('specs.firstHand'), v.first_hand ? t('specs.yes') : t('specs.no'))

  return (
    <div className="flex flex-col gap-base">
      <h2 className={h2}>{t('sections.techSheet')}</h2>
      <dl className="grid grid-cols-1 gap-x-xl md:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-base border-b border-graphite-100 py-sm">
            <dt className="text-body-md text-graphite-500">{label}</dt>
            <dd className="text-end text-body-md font-semibold text-navy-900">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const CATEGORIES: FeatureCategory[] = ['safety', 'comfort', 'multimedia', 'exterior']

export function Equipment({ features }: { features: FeatureLite[] }) {
  const { t } = useTranslation('vehicle')
  const lang = useLang()
  if (!features.length) return null
  return (
    <div className="flex flex-col gap-base">
      <h2 className={h2}>{t('sections.equipment')}</h2>
      <div className="grid grid-cols-1 gap-lg sm:grid-cols-2">
        {CATEGORIES.map((cat) => {
          const items = features.filter((f) => f.category === cat).sort((a, b) => a.sort_order - b.sort_order)
          if (!items.length) return null
          return (
            <div key={cat}>
              <h3 className="mb-sm font-label text-label-sm text-blue-600 uppercase">{t(`featureCategory.${cat}`)}</h3>
              <ul className="flex flex-col gap-xs text-body-md text-graphite-700">
                {items.map((f) => (
                  <li key={f.id} className="flex items-start gap-sm">
                    <Check className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                    {lang === 'ar' ? f.label_ar : f.label_fr}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Arabic page with an empty `description_ar`: the French text is shown, marked lang="fr" dir="ltr". */
export function Description({ v }: { v: CatalogueVehicle }) {
  const { t } = useTranslation('vehicle')
  const lang = useLang()
  const ar = v.description_ar?.trim()
  const fr = v.description_fr?.trim()
  const text = lang === 'ar' ? ar || fr : fr
  if (!text) return null
  const fallback = lang === 'ar' && !ar
  return (
    <div className="flex flex-col gap-sm">
      <h2 className={h2}>{t('sections.description')}</h2>
      <p
        lang={fallback ? 'fr' : undefined}
        dir={fallback ? 'ltr' : undefined}
        className="max-w-prose text-body-md whitespace-pre-line text-graphite-700"
      >
        {text}
      </p>
    </div>
  )
}

export function Inspection({ v }: { v: CatalogueVehicle }) {
  const { t } = useTranslation('vehicle')
  const lang = useLang()
  const points = (v.inspection_points ?? []).filter((p) => p.label_fr || p.label_ar)
  if (!points.length) return null
  return (
    <div className="flex flex-col gap-base">
      <h2 className={h2}>{t('sections.inspection')}</h2>
      <ul className="grid grid-cols-1 gap-sm sm:grid-cols-2 lg:grid-cols-3">
        {points.map((p, i) => {
          const fallback = lang === 'ar' && !p.label_ar
          return (
            <li
              key={i}
              className="flex items-center gap-sm rounded-sm bg-graphite-100 p-md font-label text-label-md text-navy-900"
            >
              <BadgeCheck className="size-5 shrink-0 text-success" aria-hidden="true" />
              <span lang={fallback ? 'fr' : undefined} dir={fallback ? 'ltr' : undefined}>
                {lang === 'ar' ? p.label_ar || p.label_fr : p.label_fr}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function SectionCard({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn(card, 'flex flex-col gap-lg', className)}>
      {children}
    </section>
  )
}

/** Horizontal rail on mobile (swipe), grid on desktop. */
export function VehicleRail({ title, vehicles, id }: { title: string; vehicles: CatalogueVehicle[]; id?: string }) {
  if (!vehicles.length) return null
  return (
    <section id={id} aria-label={title} className="flex scroll-mt-24 flex-col gap-base">
      <h2 className="px-5 font-headline text-headline-sm-mobile text-navy-900 lg:px-0 lg:text-headline-md">{title}</h2>
      <div className="flex snap-x snap-mandatory gap-base overflow-x-auto px-5 pb-xs [scrollbar-width:none] lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        {vehicles.map((v) => (
          <VehicleCard key={v.id} vehicle={v} className="w-[78%] shrink-0 snap-start sm:w-[45%] lg:w-auto" />
        ))}
      </div>
    </section>
  )
}
