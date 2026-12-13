import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Eye, Pencil } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'

import { PriceDisplay } from '@/components/shared/PriceDisplay'
import { EmptyState, ErrorState } from '@/components/shared/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { buildMedia } from '@/components/vehicle/media'
import { VehicleGallery } from '@/components/vehicle/VehicleGallery'
import { Description, Equipment, Inspection, KeySpecs, SectionCard, TechSheet } from '@/components/vehicle/VehicleSections'
import { modelLine, vehicleTitle } from '@/components/vehicle/vehicleText'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import { fetchAdminVehicle, toPublicPreviewDetail } from '@/lib/data/adminVehicles'

export default function AdminVehiclePreviewPage() {
  const { id } = useParams()
  const { t } = useTranslation(['admin', 'common', 'vehicle'])
  const { can } = useAdminAuth()

  const query = useQuery({
    queryKey: ['admin', 'vehicle', id ?? 'none'],
    enabled: Boolean(id),
    queryFn: () => fetchAdminVehicle(id!),
  })

  const detail = useMemo(() => (query.data ? toPublicPreviewDetail(query.data) : null), [query.data])
  const media = useMemo(() => (detail ? buildMedia(detail.images, detail.videos) : []), [detail])

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-base" aria-busy="true">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="aspect-[16/9] w-full" />
      </div>
    )
  }

  if (query.isError) {
    return <ErrorState onRetry={() => void query.refetch()} />
  }

  if (!detail) {
    return (
      <EmptyState
        title={t('admin:vehicles.emptyTitle')}
        action={
          <Button asChild>
            <Link to="/admin/vehicules">{t('admin:vehicles.wizard.backList')}</Link>
          </Button>
        }
      />
    )
  }

  const v = detail.vehicle
  const title = vehicleTitle(v)
  const subline = [
    v.body_type && t(`common:enums.body.${v.body_type}`),
    v.condition === 'new' ? t('common:enums.condition.new') : v.first_hand ? t('vehicle:specs.firstHand') : null,
    v.origin && t(`common:enums.origin.${v.origin}`),
  ].filter(Boolean)

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-lg">
      {/* Preview Mode Banner */}
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-sm rounded border border-blue-600/40 bg-blue-600/10 p-base"
      >
        <div className="flex items-center gap-sm">
          <Eye className="size-5 shrink-0 text-blue-600 dark:text-blue-300" aria-hidden="true" />
          <div>
            <p className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">
              {t('admin:vehicles.preview.bannerTitle')}
            </p>
            <p className="font-label text-label-sm text-graphite-700 dark:text-silver-300">
              {t('admin:vehicles.preview.bannerBody', { status: t(`admin:vehicleStatus.${v.status}`) })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-xs">
          <Button asChild variant="outline" size="sm" className="h-11">
            <Link to="/admin/vehicules">
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
              <span>{t('admin:vehicles.wizard.backList')}</span>
            </Link>
          </Button>
          {can('vehicles:editFull') && (
            <Button asChild variant="default" size="sm" className="h-11">
              <Link to={`/admin/vehicules/${v.id}`}>
                <Pencil className="size-4" aria-hidden="true" />
                <span>{t('admin:vehicles.actions.edit')}</span>
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Public Vehicle Layout Preview */}
      <div className="flex flex-col gap-base">
        <VehicleGallery media={media} title={title} />

        <SectionCard>
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <div className="flex flex-wrap items-center gap-xs">
              <Badge variant={v.status === 'sold' ? 'sold' : v.status === 'reserved' ? 'reserved' : v.status === 'available' ? 'available' : 'neutral'}>
                {t(`admin:vehicleStatus.${v.status}`)}
              </Badge>
              {v.condition && <Badge variant={v.condition}>{t(`common:badge.${v.condition}`)}</Badge>}
            </div>
            <span className="font-label text-label-sm text-graphite-500 tabular-nums">
              {t('vehicle:reference', { ref: '' })} <span className="num">{v.reference}</span>
            </span>
          </div>

          <div className="flex flex-col gap-base lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-label text-label-sm uppercase text-graphite-500">{v.brand_name}</p>
              <h2 className="mt-xs font-headline text-headline-lg-mobile text-navy-900 md:text-headline-lg">
                <bdi>{modelLine(v) || v.brand_name}</bdi>
              </h2>
              {subline.length > 0 && <p className="mt-xs font-label text-label-md text-graphite-500">{subline.join(' · ')}</p>}
            </div>

            <div className="flex flex-col items-start gap-xs lg:items-end">
              <PriceDisplay priceDzd={v.price_dzd} priceType={v.price_type} size="lg" className="lg:items-end" />
              {v.price_type !== 'on_request' && (
                <Badge variant="negotiable">
                  {v.price_type === 'negotiable' ? t('common:price.negotiablePrice') : t('common:price.fixed')}
                </Badge>
              )}
            </div>
          </div>

          <KeySpecs v={v} className="border-t border-graphite-100 pt-md lg:pt-lg" />
        </SectionCard>

        <SectionCard>
          <Description v={v} />
          <div className="border-t border-graphite-100 pt-lg first:border-0 first:pt-0">
            <TechSheet v={v} />
          </div>
          {detail.features.length > 0 && (
            <div className="border-t border-graphite-100 pt-lg">
              <Equipment features={detail.features} />
            </div>
          )}
          {v.inspection_points?.length > 0 && (
            <div className="border-t border-graphite-100 pt-lg">
              <Inspection v={v} />
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  )
}
