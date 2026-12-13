import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { PriceDisplay } from '@/components/shared/PriceDisplay'
import { SpecLine } from '@/components/shared/SpecLine'
import { Badge } from '@/components/ui/badge'
import { useLocalePath } from '@/hooks/useLang'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import type { CatalogueVehicle } from '@/lib/data/types'
import { imageSources, SIZES } from '@/lib/images'
import { cn } from '@/lib/utils'

import { FavoriteButton } from './FavoriteButton'
import { modelLine, vehicleTitle } from './vehicleText'

interface VehicleCardProps {
  vehicle: CatalogueVehicle
  /** Above the fold: eager loading + high fetch priority (first card(s) only). */
  priority?: boolean
  /** Extra badge after the status one (homepage "Nouveau") */
  extraBadge?: React.ReactNode
  className?: string
}

/**
 * Stitch VehicleCard: 4:3 photo with the 8° signature cut (mirrored in RTL), condition badge,
 * heart, brand caps, model + version, price with "millions" line, spec line.
 * The whole card is one link; the heart sits on top of it as a separate button.
 */
export function VehicleCard({ vehicle: v, priority = false, extraBadge, className }: VehicleCardProps) {
  const { t } = useTranslation()
  const lp = useLocalePath()
  const { settings } = useSiteSettings()
  // Second photo is only requested once a mouse actually hovers the card (saves data on mobile).
  const [hovered, setHovered] = useState(false)
  const cover = imageSources(v.cover_path, { sizes: SIZES.card })
  const second = hovered ? imageSources(v.second_image_path, { sizes: SIZES.card }) : null
  const title = vehicleTitle(v)

  const statusBadge =
    v.status === 'sold' ? (
      <Badge variant="sold">{t('badge.sold')}</Badge>
    ) : v.status === 'reserved' ? (
      <Badge variant="reserved">{t('badge.reserved')}</Badge>
    ) : v.condition ? (
      <Badge variant={v.condition === 'new' ? 'new' : 'used'}>{t(`badge.${v.condition}`)}</Badge>
    ) : null

  return (
    <article className={cn('group relative flex', className)}>
      <Link
        to={lp(`/vehicules/${v.slug}`)}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
        className="flex w-full flex-col overflow-hidden rounded border border-graphite-100 bg-white shadow-soft transition-transform duration-tap ease-tap outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.99]"
      >
        <div className="relative aspect-[4/3] cut-8deg-sm overflow-hidden bg-graphite-100">
          {cover && (
            <img
              {...cover}
              alt={title}
              width={800}
              height={600}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
              className="absolute inset-0 size-full object-cover transition-transform duration-reveal ease-reveal group-hover:scale-[1.03]"
            />
          )}
          {second && (
            <img
              {...second}
              alt=""
              aria-hidden="true"
              width={800}
              height={600}
              decoding="async"
              className="absolute inset-0 size-full object-cover opacity-0 transition-[opacity,transform] duration-reveal ease-reveal group-hover:scale-[1.03] group-hover:opacity-100"
            />
          )}
          <div className="absolute start-md top-md flex flex-wrap gap-xs">
            {statusBadge}
            {extraBadge}
            {v.is_demo && settings.demo_mode && <Badge variant="demo">{t('badge.demo')}</Badge>}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-xs p-base">
          <p className="font-label text-label-sm text-graphite-500 uppercase">{v.brand_name}</p>
          <h3 className="line-clamp-2 font-headline text-headline-sm-mobile text-navy-900"><bdi>{modelLine(v)}</bdi></h3>
          <div className="mt-auto flex items-end justify-between gap-sm pt-xs">
            <PriceDisplay priceDzd={v.price_dzd} priceType={v.price_type} />
            {v.price_type === 'negotiable' && (
              <Badge variant="negotiable" className="mb-0.5">
                {t('badge.negotiable')}
              </Badge>
            )}
          </div>
          <SpecLine
            year={v.year}
            mileageKm={v.mileage_km}
            condition={v.condition}
            fuel={v.fuel}
            transmission={v.transmission}
            className="mt-xs border-t border-graphite-100 pt-sm"
          />
        </div>
      </Link>
      <FavoriteButton vehicleId={v.id} label={title} className="absolute end-1 top-1" />
    </article>
  )
}

export function VehicleCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col overflow-hidden rounded border border-graphite-100 bg-white">
      <div className="aspect-[4/3] animate-pulse bg-graphite-100" />
      <div className="flex flex-col gap-sm p-base">
        <div className="h-3 w-1/4 animate-pulse rounded-sm bg-graphite-100" />
        <div className="h-5 w-3/4 animate-pulse rounded-sm bg-graphite-100" />
        <div className="mt-xs h-6 w-1/2 animate-pulse rounded-sm bg-graphite-100" />
        <div className="h-3 w-1/3 animate-pulse rounded-sm bg-graphite-100" />
        <div className="mt-xs h-4 w-2/3 animate-pulse rounded-sm border-t border-graphite-100 bg-graphite-100" />
      </div>
    </div>
  )
}

export function VehicleGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-1 gap-base sm:grid-cols-2 lg:gap-lg xl:grid-cols-3', className)}>{children}</div>
}
