import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { EmptyState } from '@/components/shared/States'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { KeyCountMetric, SourceMetric, TimeSeriesPoint, TopVehicleMetric } from '@/lib/data/adminDashboard'
import { formatNumber } from '@/lib/price'
import { cn } from '@/lib/utils'
import type { Lang } from '@/types/database'

/** Strict Stitch chart palette: blue-600, blue-300, graphite-500 only. */
const CHART_BLUE_600 = '#1F6FEB'
const CHART_BLUE_300 = '#8CC2FF'
const CHART_GRAPHITE_500 = '#5B626E'
const SERIES_COLORS = [CHART_BLUE_600, CHART_BLUE_300, CHART_GRAPHITE_500] as const

function formatPeriodLabel(iso: string, mode: 'daily' | 'monthly', lang: Lang): string {
  const d = new Date(`${iso}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return iso
  const locale = lang === 'ar' ? 'ar-DZ' : 'fr-FR'
  return mode === 'monthly'
    ? d.toLocaleDateString(locale, { month: 'short' })
    : d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' })
}

const cardClass = 'rounded bg-white p-base lg:p-lg border border-silver-300/40 dark:border-navy-800 dark:bg-navy-900 flex flex-col gap-base'

export function ViewsChartCard({
  daily,
  monthly,
  total7d,
  lang,
}: {
  daily: TimeSeriesPoint[]
  monthly: TimeSeriesPoint[]
  total7d: number
  lang: Lang
}) {
  const { t } = useTranslation('admin')
  const [range, setRange] = useState<'daily' | 'monthly'>('daily')
  const rows = (range === 'daily' ? daily : monthly).map((p) => ({
    ...p,
    label: formatPeriodLabel(p.period, range, lang),
  }))
  const hasData = rows.some((r) => r.value > 0)

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <div>
          <h2 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white lg:text-headline-sm">
            {range === 'daily' ? t('overview.charts.views30d') : t('overview.charts.views12m')}
          </h2>
          <p className="font-label text-label-md text-graphite-500 tabular-nums dark:text-silver-300">
            <span className="num">{formatNumber(total7d)}</span> {t('overview.charts.views7dSuffix')}
          </p>
        </div>
        <div className="inline-flex rounded-sm bg-graphite-100 p-xs dark:bg-navy-950">
          {(['daily', 'monthly'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setRange(m)}
              className={cn(
                'h-9 rounded-sm px-md font-label text-label-sm transition-colors duration-tap',
                range === m
                  ? 'bg-white text-navy-900 shadow-soft dark:bg-navy-800 dark:text-white'
                  : 'text-graphite-500 dark:text-silver-300',
              )}
            >
              {m === 'daily' ? t('overview.charts.range30d') : t('overview.charts.range12m')}
            </button>
          ))}
        </div>
      </div>

      {!hasData ? (
        <EmptyState title={t('overview.charts.noData')} />
      ) : (
        <div className="h-56 w-full border-t border-graphite-100 pt-base dark:border-navy-800" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 18, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#ECEEF1" strokeOpacity={0.6} />
              <XAxis dataKey="label" tick={{ fill: CHART_GRAPHITE_500, fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={16} />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: 'rgba(31, 111, 235, 0.08)' }}
                formatter={(val) => [formatNumber(Number(val ?? 0)), t('overview.charts.viewsLabel')]}
              />
              <Bar dataKey="value" fill={CHART_BLUE_600} radius={[4, 4, 0, 0]} maxBarSize={28}>
                {rows.map((entry, idx) => (
                  <Cell key={entry.period} fill={idx >= rows.length - 7 ? CHART_BLUE_600 : CHART_BLUE_300} />
                ))}
                {range === 'monthly' && (
                  <LabelList dataKey="value" position="top" fill={CHART_GRAPHITE_500} fontSize={11} formatter={(v: unknown) => (Number(v) > 0 ? formatNumber(Number(v)) : '')} />
                )}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

export function LeadsChartCard({
  daily,
  monthly,
  lang,
}: {
  daily: TimeSeriesPoint[]
  monthly: TimeSeriesPoint[]
  lang: Lang
}) {
  const { t } = useTranslation('admin')
  const [range, setRange] = useState<'daily' | 'monthly'>('daily')
  const rows = (range === 'daily' ? daily : monthly).map((p) => ({
    ...p,
    converted: p.converted ?? 0,
    label: formatPeriodLabel(p.period, range, lang),
  }))
  const hasData = rows.some((r) => r.value > 0)

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <div className="flex flex-col gap-xs">
          <h2 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white lg:text-headline-sm">
            {t('overview.charts.leadsOverTime')}
          </h2>
          <div className="flex items-center gap-base font-label text-label-sm text-graphite-500 dark:text-silver-300">
            <span className="inline-flex items-center gap-xs">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: CHART_BLUE_600 }} />
              {t('overview.charts.leadsLabel')}
            </span>
            <span className="inline-flex items-center gap-xs">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: CHART_BLUE_300 }} />
              {t('overview.charts.convertedLabel')}
            </span>
          </div>
        </div>
        <div className="inline-flex rounded-sm bg-graphite-100 p-xs dark:bg-navy-950">
          {(['daily', 'monthly'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setRange(m)}
              className={cn(
                'h-9 rounded-sm px-md font-label text-label-sm transition-colors duration-tap',
                range === m
                  ? 'bg-white text-navy-900 shadow-soft dark:bg-navy-800 dark:text-white'
                  : 'text-graphite-500 dark:text-silver-300',
              )}
            >
              {m === 'daily' ? t('overview.charts.range30d') : t('overview.charts.range12m')}
            </button>
          ))}
        </div>
      </div>

      {!hasData ? (
        <EmptyState title={t('overview.charts.noData')} />
      ) : (
        <div className="h-56 w-full border-t border-graphite-100 pt-base dark:border-navy-800" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 18, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#ECEEF1" strokeOpacity={0.6} />
              <XAxis dataKey="label" tick={{ fill: CHART_GRAPHITE_500, fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={16} />
              <YAxis hide />
              <Tooltip />
              <Bar dataKey="value" name={t('overview.charts.leadsLabel')} fill={CHART_BLUE_600} radius={[4, 4, 0, 0]} maxBarSize={20}>
                {range === 'monthly' && (
                  <LabelList dataKey="value" position="top" fill={CHART_GRAPHITE_500} fontSize={11} formatter={(v: unknown) => (Number(v) > 0 ? formatNumber(Number(v)) : '')} />
                )}
              </Bar>
              <Bar dataKey="converted" name={t('overview.charts.convertedLabel')} fill={CHART_BLUE_300} radius={[4, 4, 0, 0]} maxBarSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

export function LeadsBySourceCard({ sources }: { sources: SourceMetric[] }) {
  const { t } = useTranslation('admin')
  const total = sources.reduce((sum, s) => sum + s.value, 0)
  const rows = sources.map((s, idx) => {
    const pct = total > 0 ? Math.round((s.value / total) * 100) : 0
    return {
      source: s.source,
      name: t(`sources.${s.source}`),
      value: s.value,
      display: `${formatNumber(s.value)} (${pct}%)`,
      fill: SERIES_COLORS[idx % SERIES_COLORS.length],
    }
  })

  return (
    <section className={cardClass}>
      <h2 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white lg:text-headline-sm">
        {t('overview.charts.leadsBySource')}
      </h2>
      {rows.length === 0 ? (
        <EmptyState title={t('overview.charts.noData')} />
      ) : (
        <div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 64, left: 4, bottom: 4 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" width={82} tick={{ fill: CHART_GRAPHITE_500, fontSize: 12 }} tickLine={false} axisLine={false} />
              <Tooltip formatter={(val) => [formatNumber(Number(val ?? 0)), t('overview.charts.leadsLabel')]} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
                {rows.map((entry) => (
                  <Cell key={entry.source} fill={entry.fill} />
                ))}
                <LabelList dataKey="display" position="right" fill={CHART_GRAPHITE_500} fontSize={11} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

export function StockBreakdownCard({
  byStatus,
  byBody,
}: {
  byStatus: KeyCountMetric[]
  byBody: KeyCountMetric[]
}) {
  const { t } = useTranslation(['admin', 'catalogue'])
  const [tab, setTab] = useState<'status' | 'body'>('status')

  const rows = (tab === 'status' ? byStatus : byBody).map((item, idx) => ({
    key: item.key,
    name:
      tab === 'status'
        ? t(`admin:vehicleStatus.${item.key}`, { defaultValue: item.key })
        : t(`catalogue:bodyTypes.${item.key}`, { defaultValue: item.key }),
    value: item.value,
    fill: SERIES_COLORS[idx % SERIES_COLORS.length],
  }))

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h2 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white lg:text-headline-sm">
          {t('admin:overview.charts.stockBreakdown')}
        </h2>
        <Tabs value={tab} onValueChange={(v) => setTab(v as 'status' | 'body')}>
          <TabsList>
            <TabsTrigger value="status" className="h-9 px-md text-label-sm">
              {t('admin:overview.charts.byStatus')}
            </TabsTrigger>
            <TabsTrigger value="body" className="h-9 px-md text-label-sm">
              {t('admin:overview.charts.byBody')}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {rows.length === 0 ? (
        <EmptyState title={t('admin:overview.charts.noData')} />
      ) : (
        <div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 20, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#ECEEF1" strokeOpacity={0.6} />
              <XAxis dataKey="name" tick={{ fill: CHART_GRAPHITE_500, fontSize: 12 }} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={36}>
                {rows.map((entry) => (
                  <Cell key={entry.key} fill={entry.fill} />
                ))}
                <LabelList dataKey="value" position="top" fill={CHART_GRAPHITE_500} fontSize={12} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

export function TopVehiclesCard({
  byViews,
  byLeads,
  showViews,
  showLeads,
}: {
  byViews: TopVehicleMetric[]
  byLeads: TopVehicleMetric[]
  showViews: boolean
  showLeads: boolean
}) {
  const { t } = useTranslation('admin')
  const [tab, setTab] = useState<'views' | 'leads'>(showViews ? 'views' : 'leads')
  const activeTab = tab === 'views' && !showViews ? 'leads' : tab === 'leads' && !showLeads ? 'views' : tab
  const rows = activeTab === 'views' ? byViews : byLeads

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h2 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white lg:text-headline-sm">
          {t('overview.top.title')}
        </h2>
        {showViews && showLeads && (
          <Tabs value={activeTab} onValueChange={(v) => setTab(v as 'views' | 'leads')}>
            <TabsList>
              <TabsTrigger value="views" className="h-9 px-md text-label-sm">
                {t('overview.top.byViews')}
              </TabsTrigger>
              <TabsTrigger value="leads" className="h-9 px-md text-label-sm">
                {t('overview.top.byLeads')}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState title={t('overview.charts.noData')} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start">
            <thead>
              <tr className="border-b border-graphite-100 font-label text-label-sm uppercase text-graphite-500 dark:border-navy-800 dark:text-silver-300">
                <th className="py-sm text-start">{t('overview.top.vehicle')}</th>
                <th className="py-sm text-start">{t('overview.top.reference')}</th>
                {showViews && <th className="py-sm text-end">{t('overview.top.views')}</th>}
                {showLeads && <th className="py-sm text-end">{t('overview.top.leads')}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-graphite-100 font-body text-body-md dark:divide-navy-800">
              {rows.map((v) => (
                <tr key={v.vehicle_id}>
                  <td className="py-sm pe-sm font-semibold text-navy-900 dark:text-white">
                    <bdi>{[v.brand_name, v.model_name, v.year].filter(Boolean).join(' ')}</bdi>
                  </td>
                  <td className="py-sm pe-sm font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                    <span className="num">{v.reference}</span>
                  </td>
                  {showViews && (
                    <td className="py-sm text-end text-navy-900 tabular-nums dark:text-white">
                      <span className="num">{formatNumber(v.views)}</span>
                    </td>
                  )}
                  {showLeads && (
                    <td className="py-sm ps-sm text-end font-semibold text-blue-600 tabular-nums dark:text-blue-300">
                      <span className="num">{formatNumber(v.leads)}</span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
