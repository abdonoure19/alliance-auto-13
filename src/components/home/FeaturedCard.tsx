import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { PriceDisplay } from '@/components/shared/PriceDisplay'
import { SpecLine } from '@/components/shared/SpecLine'
import { Badge } from '@/components/ui/badge'
import { FavoriteButton } from '@/components/vehicle/FavoriteButton'
import { VehicleBadges } from '@/components/vehicle/VehicleBadges'
import { modelLine, vehicleTitle } from '@/components/vehicle/vehicleText'
import { useLocalePath } from '@/hooks/useLang'
import type { CatalogueVehicle } from '@/lib/data/types'
import { imageSources } from '@/lib/images'
import { cn } from '@/lib/utils'

type Variant = 'large' | 'small' | 'carousel'

const SIZES: Record<Variant, string> = {
  large: '(min-width: 1024px) 700px, 100vw',
  small: '(min-width: 1024px) 220px, 40vw',
  carousel: '85vw',
}

/**
 * Featured cards (Stitch): `large` 16:10 + 8° cut (desktop lead), `small` horizontal
 * (desktop stack of two), `carousel` 16:10 + small cut (mobile snap carousel).
 */
export function FeaturedCard({ vehicle: v, variant, className }: { vehicle: CatalogueVehicle; variant: Variant; className?: string }) {
  const { t } = useTranslation()
  const lp = useLocalePath()
  const title = vehicleTitle(v)
  const img = imageSources(v.cover_path, { sizes: SIZES[variant] })
  const negotiable = v.price_type === 'negotiable' && <Badge variant="negotiable">{t('badge.negotiable')}</Badge>
  const photo = (
    <img
      {...img}
      alt={title}
      width={1600}
      height={1000}
      loading="lazy"
      decoding="async"
      className="absolute inset-0 size-full object-cover transition-transform duration-reveal ease-reveal group-hover:scale-[1.03]"
    />
  )
  const link = 'outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
  const card =
    'flex overflow-hidden rounded border border-graphite-100 bg-white shadow-soft transition-[box-shadow,transform] duration-tap ease-tap hover:shadow-lifted active:scale-[0.99]'

  if (variant === 'small') {
    return (
      <article className={cn('group relative flex', className)}>
        <Link to={lp(`/vehicules/${v.slug}`)} className={cn(card, link, 'w-full')}>
          <div className="relative w-5/12 shrink-0 overflow-hidden bg-graphite-100">
            {img && photo}
            <VehicleBadges v={v} className="start-sm top-sm" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-sm p-base">
            <div>
              <p className="font-label text-label-sm text-graphite-500 uppercase">{v.brand_name}</p>
              <h3 className="line-clamp-2 font-headline text-headline-sm text-navy-900">
                <bdi>{modelLine(v)}</bdi>
              </h3>
            </div>
            <div className="flex items-end justify-between gap-sm">
              <PriceDisplay priceDzd={v.price_dzd} priceType={v.price_type} />
              {negotiable}
            </div>
            <SpecLine year={v.year} mileageKm={v.mileage_km} condition={v.condition} fuel={v.fuel} className="text-label-md" />
          </div>
        </Link>
      </article>
    )
  }

  const large = variant === 'large'
  return (
    <article className={cn('group relative flex', className)}>
      <Link to={lp(`/vehicules/${v.slug}`)} className={cn(card, link, 'w-full flex-col')}>
        <div className={cn('relative aspect-[16/10] overflow-hidden bg-graphite-100', large ? 'cut-8deg' : 'cut-8deg-sm')}>
          {img && photo}
          <VehicleBadges v={v} className={large ? 'start-base top-base' : undefined} />
        </div>
        <div className={cn('flex flex-1 flex-col gap-xs', large ? 'justify-between gap-base p-lg' : 'p-base')}>
          <div className={cn(large && 'flex items-start justify-between gap-base')}>
            <div className="min-w-0">
              <p className="font-label text-label-sm text-graphite-500 uppercase">
                {v.brand_name}
                {large && (
                  <>
                    {' · '}
                    <span className="num">{v.reference}</span>
                  </>
                )}
              </p>
              <h3
                className={cn(
                  'line-clamp-2 font-headline text-navy-900',
                  large ? 'text-headline-md' : 'text-headline-sm-mobile',
                )}
              >
                <bdi>{modelLine(v)}</bdi>
              </h3>
            </div>
            <div className={cn('flex items-end justify-between gap-sm', large ? 'shrink-0 flex-col items-end' : 'pt-xs')}>
              <PriceDisplay priceDzd={v.price_dzd} priceType={v.price_type} size={large ? 'lg' : 'md'} className={cn(large && 'items-end text-end')} />
              {negotiable}
            </div>
          </div>
          <SpecLine
            year={v.year}
            mileageKm={v.mileage_km}
            condition={v.condition}
            fuel={v.fuel}
            transmission={v.transmission}
            className={cn('border-t border-graphite-100 pt-sm', large ? 'text-body-md' : 'mt-xs')}
          />
        </div>
      </Link>
      <FavoriteButton vehicleId={v.id} label={title} className={large ? 'absolute end-2 top-2' : 'absolute end-1 top-1'} />
    </article>
  )
}
