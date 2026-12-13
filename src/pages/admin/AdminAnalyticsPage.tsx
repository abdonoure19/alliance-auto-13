import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { PriceDisplay } from '@/components/shared/PriceDisplay'
import { EmptyState, ErrorState } from '@/components/shared/States'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import { buildAnalyticsCsv, fetchAdminAnalyticsReport } from '@/lib/adminAnalytics'
import { downloadCsv } from '@/lib/csvExport'
import { formatNumber } from '@/lib/price'
import { cn } from '@/lib/utils'
import type { OwnershipFilter } from '@/types/database'

const CHART_COLORS = ['#1F6FEB', '#8CC2FF', '#5B626E'] as const
const cardClass = 'flex flex-col gap-base rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900 lg:p-lg'
const kpiClass = 'flex flex-col gap-xs rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900'

type PresetRange = '7d' | '30d' | '90d' | 'month' | 'custom'

function computeBounds(preset: PresetRange, customStart: string, customEnd: string): { start: string; end: string } {
  const now = new Date()
  const end = now.toISOString()
  if (preset === 'custom' && customStart && customEnd) {
    return {
      start: new Date(`${customStart}T00:00:00Z`).toISOString(),
      end: new Date(`${customEnd}T23:59:59Z`).toISOString(),
    }
  }
  const d = new Date(now)
  if (preset === '7d') d.setDate(d.getDate() - 7)
  else if (preset === '90d') d.setDate(d.getDate() - 90)
  else if (preset === 'month') {
    d.setDate(1)
    d.setHours(0, 0, 0, 0)
  } else {
    d.setDate(d.getDate() - 30)
  }
  return { start: d.toISOString(), end }
}

export default function AdminAnalyticsPage() {
  const { t } = useTranslation('admin')
  const { role, can } = useAdminAuth()

  const [preset, setPreset] = useState<PresetRange>('30d')
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all')
  const [customStart, setCustomStart] = useState(() => new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10))
  const [customEnd, setCustomEnd] = useState(() => new Date().toISOString().slice(0, 10))

  const bounds = useMemo(() => computeBounds(preset, customStart, customEnd), [preset, customStart, customEnd])

  const query = useQuery({
    queryKey: ['admin', 'analytics', role ?? 'none', bounds.start, bounds.end, ownershipFilter],
    enabled: Boolean(role),
    queryFn: () => fetchAdminAnalyticsReport(role!, bounds.start, bounds.end, ownershipFilter),
  })

  const showTraffic = can('analytics:full') || can('analytics:content')
  const showCrm = can('analytics:full') || can('analytics:own')
  const showCommissions = can('analytics:full') && ownershipFilter !== 'own_stock'

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-base" aria-busy="true">
        <Skeleton className="h-14 w-full" />
        <div className="grid grid-cols-2 gap-sm lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (query.isError || !query.data) {
    return <ErrorState onRetry={() => void query.refetch()} />
  }

  const r = query.data
  const funnelSteps = showTraffic
    ? [
        { key: 'vehicleViews', value: r.funnel.vehicle_views },
        { key: 'contactActions', value: r.funnel.contact_actions },
        ...(showCrm
          ? [
              { key: 'leads', value: r.funnel.leads },
              { key: 'contacted', value: r.funnel.contacted },
              { key: 'converted', value: r.funnel.converted },
            ]
          : []),
      ]
    : [
        { key: 'leads', value: r.funnel.leads },
        { key: 'contacted', value: r.funnel.contacted },
        { key: 'converted', value: r.funnel.converted },
      ]

  const funnelMax = Math.max(1, ...funnelSteps.map((s) => s.value))

  const sourceData = r.leads_by_source.map((s, idx) => ({
    name: t(`sources.${s.source}`),
    value: s.value,
    fill: CHART_COLORS[idx % CHART_COLORS.length],
  }))

  const formsData = r.forms_by_type.map((f, idx) => ({
    name: t(`crm.types.${f.type}`, { defaultValue: f.type }),
    value: f.value,
    fill: CHART_COLORS[idx % CHART_COLORS.length],
  }))

  return (
    <div className="flex flex-col gap-lg">
      {/* Period Selector + CSV Export */}
      <section className="flex flex-col gap-sm rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div className="flex flex-wrap gap-xs">
            {(['7d', '30d', '90d', 'month', 'custom'] as PresetRange[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPreset(p)}
                className={cn(
                  'h-11 rounded-sm border px-md font-label text-label-md transition-colors duration-tap',
                  preset === p
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-silver-300/60 bg-white text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white',
                )}
              >
                {t(`analytics.presets.${p}`)}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => {
              const csv = buildAnalyticsCsv(r, showCrm)
              downloadCsv(`aa13-analytics-${r.period.start.slice(0, 10)}.csv`, csv)
            }}
          >
            <Download className="size-4" aria-hidden="true" />
            <span>{t('analytics.exportCsv')}</span>
          </Button>
        </div>

        <div className="flex flex-wrap gap-xs" role="group" aria-label={t('vehicles.mandate.originTitle')}>
          {(['all', 'own_stock', 'consignment'] as OwnershipFilter[]).map((orig) => (
            <button
              key={orig}
              type="button"
              onClick={() => setOwnershipFilter(orig)}
              className={cn(
                'h-11 rounded-sm border px-md font-label text-label-sm transition-colors duration-tap',
                ownershipFilter === orig
                  ? 'border-navy-900 bg-navy-900 text-white dark:border-blue-500 dark:bg-blue-600'
                  : 'border-silver-300/60 bg-white text-graphite-700 dark:border-navy-800 dark:bg-navy-950 dark:text-silver-300',
              )}
            >
              {t(`analytics.originFilter.${orig}`)}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="grid grid-cols-1 gap-xs sm:grid-cols-2 lg:max-w-[440px]">
            <input
              type="date"
              dir="ltr"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              aria-label={t('crm.filters.dateFrom')}
              className="h-11 rounded-sm border border-silver-300 bg-white px-sm font-body text-body-md text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white"
            />
            <input
              type="date"
              dir="ltr"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              aria-label={t('crm.filters.dateTo')}
              className="h-11 rounded-sm border border-silver-300 bg-white px-sm font-body text-body-md text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white"
            />
          </div>
        )}
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-sm lg:grid-cols-4 lg:gap-base">
        {showTraffic && (
          <>
            <article className={kpiClass}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('analytics.kpi.sessions')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(r.kpis.sessions)}</span>
              </p>
            </article>
            <article className={kpiClass}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('analytics.kpi.vehicleViews')}</span>
              <p className="font-price text-price-lg text-blue-600 tabular-nums dark:text-blue-300">
                <span className="num">{formatNumber(r.kpis.vehicle_views)}</span>
              </p>
            </article>
            <article className={kpiClass}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('analytics.kpi.whatsappClicks')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(r.kpis.whatsapp_clicks)}</span>
              </p>
            </article>
            <article className={kpiClass}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('analytics.kpi.phoneClicks')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(r.kpis.phone_clicks)}</span>
              </p>
            </article>
            <article className={kpiClass}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('analytics.kpi.conversionRate')}</span>
              <p className="font-price text-price-lg text-blue-600 tabular-nums dark:text-blue-300">
                <span className="num">{r.kpis.conversion_rate} %</span>
              </p>
            </article>
          </>
        )}

        {showCrm && (
          <>
            <article className={kpiClass}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('analytics.kpi.leadsTotal')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(r.kpis.leads_total)}</span>
              </p>
            </article>
            <article className={kpiClass}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('analytics.kpi.testDrives')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{formatNumber(r.kpis.test_drive_requests)}</span>
              </p>
            </article>
            <article className={kpiClass}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('analytics.kpi.avgResponse')}</span>
              <p className="font-price text-price-lg text-navy-900 tabular-nums dark:text-white">
                <span className="num">{r.kpis.avg_first_response_min != null ? `${r.kpis.avg_first_response_min} min` : '—'}</span>
              </p>
            </article>
            <article className={kpiClass}>
              <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('overview.kpi.declaredSales')}</span>
              <PriceDisplay priceDzd={r.kpis.declared_sales_dzd} priceType="fixed" size="md" />
              <span className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                <span className="num">{formatNumber(r.kpis.leads_converted)}</span> {t('analytics.kpi.convertedLeads')}
              </span>
            </article>

            {showCommissions && (
              <article className={kpiClass}>
                <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">
                  {t('analytics.kpi.consignmentCommissions')}
                </span>
                <PriceDisplay priceDzd={r.kpis.consignment_commissions_dzd ?? 0} priceType="fixed" size="md" />
                <span className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                  <bdi className="num">{formatNumber(r.kpis.consignment_commissions_settled_dzd ?? 0)}</bdi>{' '}
                  {t('overview.kpi.settledShort')} ·{' '}
                  <bdi className="num">{formatNumber(r.kpis.consignment_commissions_pending_dzd ?? 0)}</bdi>{' '}
                  {t('overview.kpi.pendingShort')}
                </span>
              </article>
            )}
          </>
        )}
      </section>

      {/* Visual Funnel */}
      <section className={cardClass}>
        <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('analytics.funnel.title')}</h2>
        <div className="flex flex-col gap-sm">
          {funnelSteps.map((step, idx) => {
            const prev = idx > 0 ? funnelSteps[idx - 1].value : null
            const stepRate = prev && prev > 0 ? Math.round((step.value / prev) * 1000) / 10 : null
            const widthPct = Math.max(4, Math.round((step.value / funnelMax) * 100))
            const barColor = CHART_COLORS[idx % CHART_COLORS.length]
            return (
              <div key={step.key} className="flex flex-col gap-xs">
                <div className="flex items-center justify-between gap-sm font-label text-label-md">
                  <span className="text-navy-900 dark:text-white">{t(`analytics.funnel.${step.key}`)}</span>
                  <span className="font-semibold text-navy-900 tabular-nums dark:text-white">
                    <span className="num">{formatNumber(step.value)}</span>
                    {stepRate != null && (
                      <span className="ms-sm font-label text-label-sm text-graphite-500 dark:text-silver-300">
                        (<span className="num">{stepRate}%</span>)
                      </span>
                    )}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-graphite-100 dark:bg-navy-950">
                  <div className="h-full rounded-full transition-all" style={{ width: `${widthPct}%`, backgroundColor: barColor }} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Recharts: Leads by Source & Forms by Type (CRM roles) */}
      {showCrm && (
        <section className="grid grid-cols-1 gap-lg lg:grid-cols-2">
          <div className={cardClass}>
            <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('overview.charts.leadsBySource')}</h2>
            {sourceData.length === 0 ? (
              <EmptyState title={t('overview.charts.noData')} />
            ) : (
              <div className="h-56 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sourceData} layout="vertical" margin={{ top: 4, right: 48, left: 4, bottom: 4 }}>
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="name" width={82} tick={{ fill: '#5B626E', fontSize: 12 }} tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
                      {sourceData.map((s) => (
                        <Cell key={s.name} fill={s.fill} />
                      ))}
                      <LabelList dataKey="value" position="right" fill="#5B626E" fontSize={12} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className={cardClass}>
            <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('analytics.charts.formsByType')}</h2>
            {formsData.length === 0 ? (
              <EmptyState title={t('overview.charts.noData')} />
            ) : (
              <div className="h-56 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={formsData} margin={{ top: 20, right: 8, left: 8, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="#ECEEF1" strokeOpacity={0.6} />
                    <XAxis dataKey="name" tick={{ fill: '#5B626E', fontSize: 12 }} tickLine={false} axisLine={false} />
                    <YAxis hide />
                    <Tooltip />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={36}>
                      {formsData.map((f) => (
                        <Cell key={f.name} fill={f.fill} />
                      ))}
                      <LabelList dataKey="value" position="top" fill="#5B626E" fontSize={12} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Top Vehicles Table */}
      <section className={cardClass}>
        <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('analytics.topVehicles')}</h2>
        {r.top_vehicles.length === 0 ? (
          <EmptyState title={t('overview.charts.noData')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start">
              <thead>
                <tr className="border-b border-graphite-100 font-label text-label-sm uppercase text-graphite-500 dark:border-navy-800 dark:text-silver-300">
                  <th className="py-sm text-start">{t('overview.top.vehicle')}</th>
                  <th className="py-sm text-start">{t('overview.top.reference')}</th>
                  {showCrm && <th className="py-sm text-start">{t('analytics.table.origin')}</th>}
                  {showTraffic && <th className="py-sm text-end">{t('overview.top.views')}</th>}
                  {showTraffic && <th className="py-sm text-end">{t('analytics.table.contacts')}</th>}
                  {showCrm && <th className="py-sm text-end">{t('overview.top.leads')}</th>}
                  {can('analytics:full') && <th className="py-sm text-end">{t('analytics.table.commission')}</th>}
                  {showTraffic && <th className="py-sm text-end">{t('analytics.table.rate')}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-graphite-100 font-body text-body-md dark:divide-navy-800">
                {r.top_vehicles.map((v) => (
                  <tr key={v.vehicle_id}>
                    <td className="py-sm pe-sm font-semibold text-navy-900 dark:text-white">
                      <bdi>{[v.brand_name, v.model_name, v.year].filter(Boolean).join(' ')}</bdi>
                    </td>
                    <td className="py-sm pe-sm font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                      <span className="num">{v.reference}</span>
                    </td>
                    {showCrm && (
                      <td className="py-sm pe-sm font-label text-label-sm text-graphite-700 dark:text-silver-300">
                        {v.ownership_type === 'consignment'
                          ? t('analytics.originFilter.consignment')
                          : t('analytics.originFilter.own_stock')}
                      </td>
                    )}
                    {showTraffic && (
                      <td className="py-sm text-end text-navy-900 tabular-nums dark:text-white">
                        <span className="num">{formatNumber(v.views)}</span>
                      </td>
                    )}
                    {showTraffic && (
                      <td className="py-sm text-end text-navy-900 tabular-nums dark:text-white">
                        <span className="num">{formatNumber(v.contacts)}</span>
                      </td>
                    )}
                    {showCrm && (
                      <td className="py-sm text-end font-semibold text-blue-600 tabular-nums dark:text-blue-300">
                        <span className="num">{formatNumber(v.leads)}</span>
                      </td>
                    )}
                    {can('analytics:full') && (
                      <td className="py-sm text-end font-label text-label-sm text-navy-900 tabular-nums dark:text-white">
                        {v.commission_earned_dzd != null ? (
                          <bdi className="num">{formatNumber(v.commission_earned_dzd)}</bdi>
                        ) : (
                          '—'
                        )}
                      </td>
                    )}
                    {showTraffic && (
                      <td className="py-sm text-end text-graphite-700 tabular-nums dark:text-silver-300">
                        <span className="num">{v.conversion_rate}%</span>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
