import { Calendar, Check, ChevronLeft, ChevronRight, Phone, UserX, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { APPT_BADGE_VARIANT, buildCustomerWhatsappUrl } from '@/components/admin/leadHelpers'
import { EmptyState } from '@/components/shared/States'
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDzPhone, telHref } from '@/lib/phone'
import { cn } from '@/lib/utils'
import type { AdminAppointmentSummaryRow, AppointmentStatus, Lang } from '@/types/database'

function startOfWeekMonday(d: Date): Date {
  const copy = new Date(d)
  const day = copy.getDay() // 0 = Sun
  const diff = day === 0 ? -6 : 1 - day
  copy.setDate(copy.getDate() + diff)
  copy.setHours(0, 0, 0, 0)
  return copy
}

function isoDateLocal(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function AppointmentsTab({
  appointments,
  lang,
  busy,
  onUpdateStatus,
}: {
  appointments: AdminAppointmentSummaryRow[]
  lang: Lang
  busy: boolean
  onUpdateStatus: (id: string, status: AppointmentStatus) => Promise<void>
}) {
  const { t } = useTranslation('admin')
  const [weekStart, setWeekStart] = useState(() => startOfWeekMonday(new Date()))
  const [todayIso] = useState(() => isoDateLocal(new Date()))

  const days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart)
      d.setDate(weekStart.getDate() + i)
      return { date: d, iso: isoDateLocal(d) }
    })
  }, [weekStart])

  const grouped = useMemo(() => {
    const map = new Map<string, AdminAppointmentSummaryRow[]>()
    for (const day of days) map.set(day.iso, [])
    for (const appt of appointments) {
      const iso = isoDateLocal(new Date(appt.starts_at))
      const bucket = map.get(iso)
      if (bucket) bucket.push(appt)
    }
    return map
  }, [appointments, days])

  const locale = lang === 'ar' ? 'ar-DZ' : 'fr-FR'
  const weekEnd = days[6].date
  const weekRangeLabel = `${weekStart.toLocaleDateString(locale, { day: '2-digit', month: 'short' })} — ${weekEnd.toLocaleDateString(locale, { day: '2-digit', month: 'short' })}`

  const shiftWeek = (deltaDays: number) => {
    setWeekStart((prev) => {
      const next = new Date(prev)
      next.setDate(prev.getDate() + deltaDays)
      return next
    })
  }

  return (
    <div className="flex flex-col gap-base">
      {/* Week navigation */}
      <div className="flex flex-wrap items-center justify-between gap-sm rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900">
        <div className="flex items-center gap-sm">
          <Calendar className="size-5 text-blue-600 dark:text-blue-300" aria-hidden="true" />
          <span className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">
            <bdi>{weekRangeLabel}</bdi>
          </span>
        </div>

        <div className="flex items-center gap-xs">
          <Button type="button" variant="outline" size="icon" aria-label={t('crm.calendar.prevWeek')} onClick={() => shiftWeek(-7)}>
            <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-11" onClick={() => setWeekStart(startOfWeekMonday(new Date()))}>
            {t('crm.calendar.today')}
          </Button>
          <Button type="button" variant="outline" size="icon" aria-label={t('crm.calendar.nextWeek')} onClick={() => shiftWeek(7)}>
            <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Week grid (stacked on mobile, 7 cols on xl) */}
      <div className="grid min-w-0 grid-cols-1 gap-sm md:grid-cols-2 xl:grid-cols-7">
        {days.map(({ date, iso }) => {
          const list = grouped.get(iso) ?? []
          const isToday = iso === todayIso
          return (
            <section
              key={iso}
              className={cn(
                'flex min-w-0 flex-col gap-sm rounded border bg-white p-sm dark:bg-navy-900',
                isToday ? 'border-blue-600' : 'border-silver-300/40 dark:border-navy-800',
              )}
            >
              <header className="flex items-center justify-between border-b border-graphite-100 pb-xs dark:border-navy-800">
                <span className={cn('font-label text-label-md font-semibold', isToday ? 'text-blue-600 dark:text-blue-300' : 'text-navy-900 dark:text-white')}>
                  {date.toLocaleDateString(locale, { weekday: 'short', day: '2-digit' })}
                </span>
                <span className="rounded-sm bg-graphite-100 px-xs py-0.5 font-label text-label-sm text-graphite-700 tabular-nums dark:bg-navy-800 dark:text-silver-300">
                  <span className="num">{list.length}</span>
                </span>
              </header>

              {list.length === 0 ? (
                <p className="py-md text-center font-label text-label-sm text-graphite-500 dark:text-silver-300">
                  {t('crm.calendar.emptyDay')}
                </p>
              ) : (
                <div className="flex flex-col gap-sm">
                  {list.map((appt) => {
                    const vehicleLabel = [appt.vehicle_brand, appt.vehicle_model, appt.vehicle_year].filter(Boolean).join(' ')
                    const waUrl = buildCustomerWhatsappUrl({
                      phone: appt.customer_phone,
                      customerName: appt.customer_name,
                      vehicleLabel,
                      vehicleRef: appt.vehicle_reference,
                      lang,
                    })
                    return (
                      <article
                        key={appt.id}
                        className="flex flex-col gap-xs rounded-sm border border-silver-300/50 bg-graphite-100/60 p-sm dark:border-navy-800 dark:bg-navy-950"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-xs">
                          <span className="font-label text-label-sm font-semibold text-navy-900 dark:text-white">
                            {appt.slot ? t(`crm.slots.${appt.slot}`) : new Date(appt.starts_at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <Badge variant={APPT_BADGE_VARIANT[appt.status]}>{t(`crm.apptStatus.${appt.status}`)}</Badge>
                        </div>

                        {appt.lead_id ? (
                          <Link
                            to={`/admin/demandes/${appt.lead_id}`}
                            className="font-label text-label-md font-semibold text-blue-600 hover:underline dark:text-blue-300"
                          >
                            <bdi>{appt.customer_name ?? appt.lead_reference}</bdi>
                          </Link>
                        ) : (
                          <p className="font-label text-label-md font-semibold text-navy-900 dark:text-white">
                            <bdi>{appt.customer_name ?? '-'}</bdi>
                          </p>
                        )}

                        {vehicleLabel && (
                          <p className="font-label text-label-sm text-graphite-700 dark:text-silver-300">
                            <bdi>{vehicleLabel}</bdi>{' '}
                            {appt.vehicle_reference && (
                              <span className="text-graphite-500">
                                · <span className="num">{appt.vehicle_reference}</span>
                              </span>
                            )}
                          </p>
                        )}

                        {appt.staff_name && (
                          <p className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{appt.staff_name}</p>
                        )}

                        {/* Status actions */}
                        <div className="mt-xs flex flex-wrap gap-xs">
                          {appt.status === 'requested' && (
                            <Button
                              type="button"
                              size="sm"
                              variant="default"
                              className="h-9 min-w-0 flex-1 px-xs"
                              disabled={busy}
                              onClick={() => void onUpdateStatus(appt.id, 'confirmed')}
                            >
                              <Check className="size-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{t('crm.apptActions.confirm')}</span>
                            </Button>
                          )}
                          {(appt.status === 'requested' || appt.status === 'confirmed') && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-9"
                                disabled={busy}
                                onClick={() => void onUpdateStatus(appt.id, 'done')}
                              >
                                {t('crm.apptActions.done')}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-9"
                                disabled={busy}
                                onClick={() => void onUpdateStatus(appt.id, 'no_show')}
                                title={t('crm.apptActions.noShow')}
                              >
                                <UserX className="size-3.5" aria-hidden="true" />
                                <span className="xl:sr-only">{t('crm.apptActions.noShow')}</span>
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="h-9 text-danger"
                                disabled={busy}
                                onClick={() => void onUpdateStatus(appt.id, 'cancelled')}
                                title={t('crm.apptActions.cancel')}
                              >
                                <X className="size-3.5" aria-hidden="true" />
                              </Button>
                            </>
                          )}
                        </div>

                        {/* Manual confirmation via Call / WhatsApp (no SMS gateway in v1) */}
                        {appt.customer_phone && (
                          <div className="flex flex-wrap gap-xs pt-xs xl:flex-col">
                            <a
                              href={telHref(appt.customer_phone)}
                              title={formatDzPhone(appt.customer_phone)}
                              className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-xs rounded-sm bg-navy-900 px-sm font-label text-label-sm text-white"
                            >
                              <Phone className="size-4 shrink-0" aria-hidden="true" />
                              <span className="truncate">{t('crm.actions.call')}</span>
                            </a>
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-xs rounded-sm bg-whatsapp px-sm font-label text-label-sm font-semibold text-navy-950"
                              >
                                <WhatsAppIcon className="size-4 shrink-0" />
                                <span className="truncate">WhatsApp</span>
                              </a>
                            )}
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          )
        })}
      </div>

      {appointments.length === 0 && <EmptyState icon={Calendar} title={t('crm.calendar.emptyTitle')} description={t('crm.calendar.emptyBody')} />}
    </div>
  )
}
