import { Bell, CircleCheck, Clock } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'

import { PriceDisplay } from '@/components/shared/PriceDisplay'
import { Seo } from '@/components/shared/Seo'
import { ErrorState } from '@/components/shared/States'
import { Badge } from '@/components/ui/badge'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { buildMedia } from '@/components/vehicle/media'
import { useVehicleContact } from '@/components/vehicle/useVehicleContact'
import { ContactPanel, StickyContactBar } from '@/components/vehicle/VehicleContact'
import { VehicleGallery } from '@/components/vehicle/VehicleGallery'
import {
  Description,
  Equipment,
  Inspection,
  KeySpecs,
  SectionCard,
  TechSheet,
  VehicleRail,
} from '@/components/vehicle/VehicleSections'
import { modelLine, vehicleTitle } from '@/components/vehicle/vehicleText'
import { useLang, useLocalePath } from '@/hooks/useLang'
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { useCatalogue, useVehicleDetail } from '@/hooks/useVehicles'
import { track } from '@/lib/analytics'
import type { VehicleDetail } from '@/lib/data/types'
import { similarVehicles } from '@/lib/catalogue/similar'
import { formatPriceText } from '@/lib/price'
import { buildBreadcrumbJsonLd, buildCarOfferJsonLd, resolveSiteOrigin } from '@/lib/seoJsonLd'
import { mediaUrl } from '@/lib/supabase'

import NotFoundPage from './NotFoundPage'

/** /vehicules/:slug — draft, archived, sold > 30 days or unknown slug → 404 (the view never returns them). */
export default function VehiclePage() {
  const { slug } = useParams()
  const { data, isPending, isError, refetch } = useVehicleDetail(slug)

  if (isPending) return <VehiclePageSkeleton />
  if (isError)
    return (
      <div className="container-page py-3xl">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    )
  if (!data) return <NotFoundPage />
  return <VehicleView key={data.vehicle.id} detail={data} />
}

function VehicleView({ detail }: { detail: VehicleDetail }) {
  const { t } = useTranslation(['vehicle', 'common', 'catalogue'])
  const lang = useLang()
  const lp = useLocalePath()
  const { settings } = useSiteSettings()
  const { data: catalogue } = useCatalogue()
  const { ids: recentIds, record } = useRecentlyViewed()
  const v = detail.vehicle
  const contact = useVehicleContact(v)
  const media = useMemo(() => buildMedia(detail.images, detail.videos), [detail])
  const title = vehicleTitle(v)

  useEffect(() => record(v.id), [record, v.id])
  useEffect(() => track('vehicle_view', { vehicleId: v.id }), [v.id])

  const similar = useMemo(() => (catalogue ? similarVehicles(catalogue.vehicles, v) : []), [catalogue, v])
  // Snapshot of "recently viewed" taken before this visit is recorded at the top of the list.
  const recent = useMemo(() => {
    const byId = new Map((catalogue?.vehicles ?? []).map((x) => [x.id, x]))
    return recentIds
      .filter((id) => id !== v.id)
      .map((id) => byId.get(id))
      .filter((x) => x !== undefined)
      .slice(0, 4)
  }, [catalogue, recentIds, v.id])

  const scrollToSimilar = () => document.getElementById('similaires')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const statusBadge =
    v.status === 'sold' ? (
      <Badge variant="sold">{t('common:badge.sold')}</Badge>
    ) : v.status === 'reserved' ? (
      <Badge variant="reserved">{t('common:badge.reserved')}</Badge>
    ) : (
      <Badge variant="available">{t('common:badge.available')}</Badge>
    )
  const badges = (
    <>
      {statusBadge}
      {v.is_demo && settings.demo_mode && <Badge variant="demo">{t('common:badge.demo')}</Badge>}
    </>
  )

  const subline = [
    v.body_type && t(`common:enums.body.${v.body_type}`),
    v.condition === 'new' ? t('common:enums.condition.new') : v.first_hand ? t('specs.firstHand') : null,
    v.origin && t(`common:enums.origin.${v.origin}`),
  ].filter(Boolean)

  const similarRail = (
    <VehicleRail id="similaires" title={t('sections.similar')} vehicles={similar} />
  )

  const origin = resolveSiteOrigin()
  const vehiclePath = lp(`/vehicules/${v.slug}`)
  const descText = [title, v.reference, lang === 'ar' ? v.description_ar || v.description_fr : v.description_fr]
    .filter(Boolean)
    .join(' · ')
    .slice(0, 160)
  const jsonLd = [
    buildCarOfferJsonLd({ vehicle: v, images: detail.images, siteOrigin: origin, vehiclePath, lang }),
    buildBreadcrumbJsonLd(
      [
        { name: t('common:nav.home'), path: lp('/') },
        { name: t('common:nav.vehicles'), path: lp('/vehicules') },
        { name: v.brand_name, path: lp(`/marques/${v.brand_slug}`) },
        { name: modelLine(v) || v.reference, path: vehiclePath },
      ],
      origin,
    ),
  ]

  return (
    <div className="flex-1 bg-graphite-100">
      <Seo
        title={`${title} — ${formatPriceText(v.price_dzd, v.price_type, lang, t('common:price.onRequest'))}`}
        description={descText}
        canonicalPath={vehiclePath}
        ogImage={mediaUrl(v.cover_path)}
        jsonLd={jsonLd}
      />

      <div className="flex flex-col gap-base pb-2xl lg:container-page lg:gap-xl lg:py-xl">
        <Breadcrumb className="hidden lg:block">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to={lp('/vehicules')}>{t('common:nav.vehicles')}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to={lp(`/marques/${v.brand_slug}`)}>{v.brand_name}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage><bdi>{modelLine(v) || v.reference}</bdi></BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <VehicleGallery media={media} title={title} badges={badges} vehicleId={v.id} />

        <div className="grid items-start gap-base px-5 lg:grid-cols-12 lg:gap-xl lg:px-0">
          <div className="flex min-w-0 flex-col gap-base lg:col-span-8 lg:gap-xl">
            <Breadcrumb className="lg:hidden">
              <BreadcrumbList className="text-label-sm">
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to={lp('/vehicules')}>{t('common:nav.vehicles')}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to={lp(`/marques/${v.brand_slug}`)}>{v.brand_name}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{v.model_name}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            {v.status === 'reserved' && (
              <StatusBanner icon={Clock} tone="warning" title={t('reservedBanner.title')} body={t('reservedBanner.body')}>
                <Button size="sm" onClick={() => contact.openLead('notify')}>
                  <Bell aria-hidden="true" />
                  {t('contact.notify')}
                </Button>
              </StatusBanner>
            )}
            {v.status === 'sold' && (
              <StatusBanner icon={CircleCheck} tone="danger" title={t('soldBanner.title')} body={t('soldBanner.body')}>
                <Button size="sm" variant="secondary" onClick={scrollToSimilar}>
                  {t('soldBanner.seeSimilar')}
                </Button>
              </StatusBanner>
            )}

            {/* Title, price, 6 key tiles */}
            <SectionCard className="gap-md lg:gap-lg lg:shadow-soft">
              <div className="flex flex-col gap-md lg:flex-row lg:items-start lg:justify-between lg:gap-lg">
                <div className="min-w-0">
                  <p className="font-label text-label-sm text-graphite-500 uppercase">
                    {v.brand_name} · {t('reference', { ref: '' })}
                    <span className="num">{v.reference}</span>
                  </p>
                  <h1 className="mt-xs font-headline text-headline-lg-mobile text-navy-900 lg:text-headline-lg">
                    <bdi>{modelLine(v) || v.brand_name}</bdi>
                  </h1>
                  {subline.length > 0 && (
                    <p className="mt-xs hidden text-body-md text-graphite-500 lg:block">{subline.join(' · ')}</p>
                  )}
                </div>
                <div className="flex items-end justify-between gap-base border-t border-graphite-100 pt-sm lg:shrink-0 lg:flex-col lg:items-end lg:border-0 lg:pt-0 lg:text-end">
                  <PriceDisplay priceDzd={v.price_dzd} priceType={v.price_type} size="lg" className="lg:items-end" />
                  {v.price_type !== 'on_request' && (
                    <Badge variant="negotiable">
                      {v.price_type === 'negotiable' ? t('common:price.negotiablePrice') : t('common:price.fixed')}
                    </Badge>
                  )}
                </div>
              </div>
              {v.is_demo && settings.demo_mode && (
                <p className="rounded-sm border border-dashed border-graphite-500 px-md py-sm font-label text-label-md text-graphite-700">
                  {t('demoNotice')}
                </p>
              )}
              <KeySpecs v={v} className="border-t border-graphite-100 pt-md lg:pt-lg" />
            </SectionCard>

            {v.status === 'sold' && <div className="-mx-5 lg:mx-0">{similarRail}</div>}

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

          <div className="hidden lg:col-span-4 lg:block">
            <ContactPanel vehicle={v} contact={contact} />
          </div>
        </div>

        {v.status !== 'sold' && similarRail}
        <VehicleRail title={t('sections.recent')} vehicles={recent} />
      </div>

      <StickyContactBar contact={contact} onSeeSimilar={scrollToSimilar} />
      {contact.dialog}
    </div>
  )
}

function StatusBanner({
  icon: Icon,
  tone,
  title,
  body,
  children,
}: {
  icon: typeof Clock
  tone: 'warning' | 'danger'
  title: string
  body: string
  children?: React.ReactNode
}) {
  return (
    <div
      role="status"
      className={`flex flex-col gap-md rounded border bg-white p-base sm:flex-row sm:items-center ${tone === 'warning' ? 'border-warning/50' : 'border-danger/50'}`}
    >
      <div className="flex flex-1 items-start gap-md">
        <Icon className={`mt-0.5 size-6 shrink-0 ${tone === 'warning' ? 'text-warning' : 'text-danger'}`} aria-hidden="true" />
        <div>
          <p className="font-headline text-headline-sm-mobile text-navy-900">{title}</p>
          <p className="text-body-md text-graphite-700">{body}</p>
        </div>
      </div>
      {children}
    </div>
  )
}

function VehiclePageSkeleton() {
  return (
    <div className="flex-1 bg-graphite-100" aria-busy="true">
      <div className="flex flex-col gap-base lg:container-page lg:gap-xl lg:py-xl">
        <Skeleton className="aspect-[4/3] w-full rounded-none lg:aspect-[21/9] lg:rounded" />
        <div className="mx-5 flex flex-col gap-md rounded bg-white p-base lg:mx-0 lg:w-2/3 lg:p-xl">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-7 w-1/2" />
          <div className="grid grid-cols-3 gap-sm">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
