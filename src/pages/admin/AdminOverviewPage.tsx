import { useQuery } from '@tanstack/react-query'
import type { TFunction } from 'i18next'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  LeadsBySourceCard,
  LeadsChartCard,
  StockBreakdownCard,
  TopVehiclesCard,
  ViewsChartCard,
} from '@/components/admin/OverviewCharts'
import { PriceDisplay } from '@/components/shared/PriceDisplay'
import { EmptyState, ErrorState } from '@/components/shared/States'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import { fetchAdminDashboard, type ActivityItem } from '@/lib/data/adminDashboard'
import { formatNumber } from '@/lib/price'
import { cn } from '@/lib/utils'
import type { Lang, OwnershipFilter } from '@/types/database'

const kpiCard =
  'flex flex-col gap-xs rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900 lg:p-lg'

function formatActivityText(item: ActivityItem, t: TFunction<'admin'>): string {
  const ref = item.label || item.reference || ''
  if (item.entity === 'profiles') {
    return t('overview.activity.roleChanged', {
      name: item.subject_name ?? '',
      role: item.role_after ? t(`roles.${item.role_after}`) : '',
    })
  }
  if (item.entity === 'vehicles' && item.status_after && item.status_before !== item.status_after) {
    return t('overview.activity.vehicleStatus', {
      vehicle: ref,
      status: t(`vehicleStatus.${item.status_after}`, { defaultValue: item.status_after }),
    })
  }
  if (item.entity === 'leads' && item.action === 'insert') {
    return t('overview.activity.newLead', { ref })
  }
  return t('overview.activity.generic', { entity: item.entity, action: item.action, ref })
}

function formatTimeAgo(iso: string, lang: Lang): string {
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (diffMin < 60) return lang === 'ar' ? `منذ ${diffMin} د` : `Il y a ${diffMin} min`
  const diffH = Math.round(diffMin / 60)
  if (diffH < 24) return lang === 'ar' ? `منذ ${diffH} س` : `Il y a ${diffH} h`
  return new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', { day: '2-digit', month: 'short' })
}

export default function AdminOverviewPage() {
  const { t } = useTranslation('admin')
  const { role, language, can } = useAdminAuth()
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all')

  const query = useQuery({
    queryKey: ['admin', 'dashboard', role ?? 'none', ownershipFilter],
    enabled: Boolean(role),
    queryFn: () => fetchAdminDashboard(role!, ownershipFilter),
    staleTime: 30_000,
  })

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-lg" aria-busy="true">
        <div className="grid grid-cols-2 gap-sm lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-lg lg:grid-cols-12">
          <Skeleton className="h-72 w-full lg:col-span-8" />
          <Skeleton className="h-72 w-full lg:col-span-4" />
        </div>
      </div>
    )
  }

  if (query.isError || !query.data) {
    return <ErrorState onRetry={() => void query.refetch()} />
  }

  const d = query.data
  const showFull = can('analytics:full')
  const showVehicles = can('vehicles:read')
  const showLeads = can('leads:read')
  const showViews = can('analytics:full') || can('analytics:content')
  const showContentOnly = role === 'content'
  const showCommissions = showFull && ownershipFilter !== 'own_stock'

  return (
    <div className="flex flex-col gap-lg lg:gap-xl">
      {(showVehicles || showLeads) && (
        <div className="flex flex-wrap items-center gap-xs" role="group" aria-label={t('vehicles.mandate.originTitle')}>
          {(['all', 'own_stock', 'consignment'] as OwnershipFilter[]).map((orig) => (
            <button
              key={orig}
              type="button"
              onClick={() => setOwnershipFilter(orig)}
              className={cn(
                'h-11 rounded-sm border px-md font-label text-label-md transition-colors duration-tap',
                ownershipFilter === orig
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-silver-300/60 bg-white text-navy-900 dark:border-navy-800 dark:bg-navy-900 dark:text-white',
              )}
            >
              {t(`analytics.originFilter.${orig}`)}
            </button>
          ))}
        </div>
      )}

      {/* KPI Tiles (role-filtered) */}
      <section aria-label={t('overview.kpisLabel')} className="grid grid-cols-2 gap-sm lg:grid-cols-4 lg:gap-base">
        {showVehicles && (
          <>
            <article className={kpiCard}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.totalVehicles')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(d.kpi.vehicles_total)}</span>
              </p>
              <span className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                <span className="num">{formatNumber(d.kpi.vehicles_available)}</span> {t('overview.kpi.availShort')} ·{' '}
                <span className="num">{formatNumber(d.kpi.vehicles_reserved)}</span> {t('overview.kpi.resShort')}
              </span>
            </article>

            <article className={kpiCard}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.available')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(d.kpi.vehicles_available)}</span>
              </p>
              <span className="inline-flex items-center gap-xs font-label text-label-sm text-graphite-500 dark:text-silver-300">
                <span className="size-2 rounded-full bg-success" />
                {t('overview.kpi.online')}
              </span>
            </article>

            <article className={kpiCard}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.reserved')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(d.kpi.vehicles_reserved)}</span>
              </p>
              <span className="inline-flex items-center gap-xs font-label text-label-sm text-graphite-500 dark:text-silver-300">
                <span className="size-2 rounded-full bg-warning" />
                {t('overview.kpi.pending')}
              </span>
            </article>

            <article className={kpiCard}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.soldMonth')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(d.kpi.vehicles_sold_month)}</span>
              </p>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.declaredSales')}</span>
            </article>
          </>
        )}

        {showLeads && (
          <>
            <article className={kpiCard}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.newLeadsToday')}</span>
              <p className="font-price text-price-lg text-blue-600 tabular-nums dark:text-blue-300">
                <span className="num">{formatNumber(d.kpi.leads_new_today)}</span>
              </p>
              <span className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                <span className="num">{formatNumber(d.kpi.leads_uncontacted)}</span> {t('overview.kpi.uncontacted')}
              </span>
            </article>

            <article className={kpiCard}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.followUpToday')}</span>
              <p className="font-price text-price-lg text-blue-600 tabular-nums dark:text-blue-300">
                <span className="num">{formatNumber(d.kpi.leads_follow_up_today)}</span>
              </p>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.toProcess')}</span>
            </article>

            <article className={kpiCard}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.convertedMonth')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(d.kpi.leads_converted_month)}</span>
              </p>
              <div className="mt-xs border-t border-graphite-100 pt-xs dark:border-navy-800">
                <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.declaredSales')}</span>
                <PriceDisplay priceDzd={d.kpi.declared_sales_dzd_month} priceType="fixed" size="md" />
              </div>
            </article>
          </>
        )}

        {showViews && (
          <article className={kpiCard}>
            <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.views7d')}</span>
            <p className="font-price text-price-lg text-blue-600 tabular-nums dark:text-blue-300">
              <span className="num">{formatNumber(d.kpi.vehicle_views_7d)}</span>
            </p>
            <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.last7days')}</span>
          </article>
        )}

        {showCommissions && (
          <article className={kpiCard}>
            <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">
              {t('overview.kpi.consignmentCommissions')}
            </span>
            <PriceDisplay priceDzd={d.kpi.consignment_commissions_dzd_month ?? 0} priceType="fixed" size="md" />
            <span className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
              <bdi className="num">{formatNumber(d.kpi.consignment_commissions_settled_dzd_month ?? 0)}</bdi> {t('overview.kpi.settledShort')} ·{' '}
              <bdi className="num">{formatNumber(d.kpi.consignment_commissions_pending_dzd_month ?? 0)}</bdi> {t('overview.kpi.pendingShort')}
            </span>
          </article>
        )}

        {showContentOnly && (
          <>
            <article className={kpiCard}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.videosPublished')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(d.content.videos_published)}</span>
              </p>
              <span className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                <span className="num">{formatNumber(d.content.videos_featured)}</span> {t('overview.kpi.featured')}
              </span>
            </article>
            <article className={kpiCard}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.testimonialsPublished')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(d.content.testimonials_published)}</span>
              </p>
            </article>
            <article className={kpiCard}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.bannersActive')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(d.content.banners_active)}</span>
              </p>
            </article>
          </>
        )}
      </section>

      {/* Primary Charts */}
      <section className="grid grid-cols-1 gap-lg lg:grid-cols-12">
        {showViews && (
          <div className={cn(showLeads ? 'lg:col-span-8' : 'lg:col-span-12')}>
            <ViewsChartCard daily={d.views_daily} monthly={d.views_monthly} total7d={d.kpi.vehicle_views_7d} lang={language} />
          </div>
        )}
        {showLeads && (
          <div className={cn(showViews ? 'lg:col-span-4' : 'lg:col-span-12')}>
            <LeadsBySourceCard sources={d.leads_by_source} />
          </div>
        )}
      </section>

      {/* Secondary Charts: Leads over time + Stock breakdown */}
      {(showLeads || showVehicles) && (
        <section className="grid grid-cols-1 gap-lg lg:grid-cols-12">
          {showLeads && (
            <div className="lg:col-span-7">
              <LeadsChartCard daily={d.leads_daily} monthly={d.leads_monthly} lang={language} />
            </div>
          )}
          {showVehicles && (
            <div className={cn(showLeads ? 'lg:col-span-5' : 'lg:col-span-12')}>
              <StockBreakdownCard byStatus={d.stock_by_status} byBody={d.stock_by_body} />
            </div>
          )}
        </section>
      )}

      {/* Top 10 Vehicles + Recent Activity (owner/admin only) */}
      <section className="grid grid-cols-1 gap-lg lg:grid-cols-12">
        <div className={cn(can('activity:read') ? 'lg:col-span-7' : 'lg:col-span-12')}>
          <TopVehiclesCard byViews={d.top_by_views} byLeads={d.top_by_leads} showViews={showViews || showFull} showLeads={showLeads} />
        </div>

        {can('activity:read') && (
          <div className="flex flex-col gap-base rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900 lg:col-span-5 lg:p-lg">
            <h2 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white lg:text-headline-sm">
              {t('overview.activity.title')}
            </h2>
            {d.activity.length === 0 ? (
              <EmptyState title={t('overview.activity.empty')} />
            ) : (
              <div className="flex flex-col divide-y divide-graphite-100 dark:divide-navy-800">
                {d.activity.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-sm py-sm">
                    <div className="min-w-0">
                      <p className="font-body text-body-md text-navy-900 dark:text-white">{formatActivityText(item, t)}</p>
                      {item.actor_name && (
                        <p className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{item.actor_name}</p>
                      )}
                    </div>
                    <span className="shrink-0 font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                      <bdi>{formatTimeAgo(item.created_at, language)}</bdi>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
