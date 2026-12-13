import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  CalendarPlus,
  Car,
  Clock,
  ExternalLink,
  History,
  MessageSquarePlus,
  Phone,
  Send,
  Trash2,
  UserCheck,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'

import {
  buildCustomerWhatsappUrl,
  LEAD_STATUSES,
  STATUS_BADGE_VARIANT,
} from '@/components/admin/leadHelpers'
import {
  LeadConvertDialog,
  LeadLostDialog,
  LeadReserveDialog,
  ScheduleTestDriveDialog,
} from '@/components/admin/LeadTransitionDialogs'
import { PriceDisplay } from '@/components/shared/PriceDisplay'
import { EmptyState, ErrorState } from '@/components/shared/States'
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import {
  addLeadNote,
  assignLead,
  convertIntakeToVehicle,
  fetchCrmStaff,
  fetchLeadDetail,
  scheduleAppointment,
  updateLeadFollowUp,
  updateLeadStatus,
  type LeadTimelineItem,
  type UpdateLeadStatusParams,
} from '@/lib/adminLeads'
import { fetchWilayas } from '@/lib/data/reference'
import { formatDzPhone, telHref } from '@/lib/phone'
import { formatNumber, millionsLabel, toMillions } from '@/lib/price'
import { mediaUrl } from '@/lib/supabase'
import type { AppointmentSlot, LeadStatus } from '@/types/database'

const cardClass = 'flex flex-col gap-base rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900 lg:p-lg'
const selectClass =
  'h-12 w-full rounded-sm border border-silver-300 bg-white px-md font-body text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-950 dark:text-white'

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function quickFollowUpIso(kind: 'tomorrow' | 'plus3' | 'saturday'): string {
  const d = new Date()
  if (kind === 'tomorrow') {
    d.setDate(d.getDate() + 1)
  } else if (kind === 'plus3') {
    d.setDate(d.getDate() + 3)
  } else {
    const day = d.getDay() // 6 = Saturday
    const add = (6 - day + 7) % 7 || 7
    d.setDate(d.getDate() + add)
  }
  d.setHours(10, 0, 0, 0)
  return d.toISOString()
}

export default function AdminLeadDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { t } = useTranslation(['admin', 'common'])
  const qc = useQueryClient()
  const { role, user, language, can } = useAdminAuth()

  const [noteBody, setNoteBody] = useState('')
  const [lostOpen, setLostOpen] = useState(false)
  const [reserveOpen, setReserveOpen] = useState(false)
  const [convertOpen, setConvertOpen] = useState(false)
  const [scheduleOpen, setScheduleOpen] = useState(false)

  const detailQuery = useQuery({
    queryKey: ['admin', 'lead', id ?? 'none', role ?? 'none', user?.id ?? 'none'],
    enabled: Boolean(id && role && user?.id),
    queryFn: () => fetchLeadDetail(role!, user!.id, id!),
  })

  const staffQuery = useQuery({
    queryKey: ['admin', 'crm-staff'],
    enabled: Boolean(role),
    queryFn: fetchCrmStaff,
  })

  const wilayasQuery = useQuery({
    queryKey: ['wilayas'],
    queryFn: fetchWilayas,
    staleTime: Infinity,
  })

  const invalidateAll = () => {
    void qc.invalidateQueries({ queryKey: ['admin', 'lead', id] })
    void qc.invalidateQueries({ queryKey: ['admin', 'leads'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'appointments'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'vehicles'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    void qc.invalidateQueries({ queryKey: ['vehicles'] })
  }

  const statusMut = useMutation({
    mutationFn: (params: UpdateLeadStatusParams) => updateLeadStatus(role!, user!.id, params),
    onSuccess: () => {
      invalidateAll()
      setLostOpen(false)
      setReserveOpen(false)
      setConvertOpen(false)
      toast.success(t('crm.toasts.statusUpdated'))
    },
    onError: () => toast.error(t('crm.toasts.actionFailed')),
  })

  const assignMut = useMutation({
    mutationFn: (assigneeId: string | null) => assignLead(role!, user!.id, id!, assigneeId),
    onSuccess: () => {
      invalidateAll()
      toast.success(t('crm.toasts.assignedUpdated'))
    },
    onError: () => toast.error(t('crm.toasts.actionFailed')),
  })

  const followUpMut = useMutation({
    mutationFn: (followUpAt: string | null) => updateLeadFollowUp(role!, user!.id, id!, followUpAt),
    onSuccess: () => {
      invalidateAll()
      toast.success(t('crm.toasts.followUpUpdated'))
    },
    onError: () => toast.error(t('crm.toasts.actionFailed')),
  })

  const noteMut = useMutation({
    mutationFn: (body: string) => addLeadNote(role!, user!.id, id!, body),
    onSuccess: () => {
      setNoteBody('')
      invalidateAll()
      toast.success(t('crm.toasts.noteAdded'))
    },
    onError: () => toast.error(t('crm.toasts.actionFailed')),
  })

  const scheduleMut = useMutation({
    mutationFn: ({ startsAt, slot }: { startsAt: string; slot: AppointmentSlot }) =>
      scheduleAppointment({
        role: role!,
        userId: user!.id,
        leadId: id!,
        vehicleId: detailQuery.data?.lead.vehicle_id ?? null,
        startsAt,
        slot,
      }),
    onSuccess: () => {
      setScheduleOpen(false)
      invalidateAll()
      toast.success(t('crm.toasts.apptScheduled'))
    },
    onError: () => toast.error(t('crm.toasts.actionFailed')),
  })

  const convertIntakeMut = useMutation({
    mutationFn: () => convertIntakeToVehicle(role!, user!.id, id!),
    onSuccess: (res) => {
      invalidateAll()
      toast.success(t('crm.detail.intakeConverted', { ref: res.reference }))
      navigate(`/admin/vehicules/${res.vehicle_id}`)
    },
    onError: () => toast.error(t('crm.toasts.actionFailed')),
  })

  const wilayaMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const w of wilayasQuery.data ?? []) {
      map.set(w.code, `${w.code} — ${language === 'ar' ? w.name_ar : w.name_fr}`)
    }
    return map
  }, [language, wilayasQuery.data])

  if (detailQuery.isLoading) {
    return (
      <div className="flex flex-col gap-base" aria-busy="true">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (detailQuery.isError) {
    return <ErrorState onRetry={() => void detailQuery.refetch()} />
  }

  if (!detailQuery.data) {
    return (
      <EmptyState
        title={t('crm.emptyTitle')}
        action={
          <Button asChild>
            <Link to="/admin/demandes">{t('crm.actions.backList')}</Link>
          </Button>
        }
      />
    )
  }

  const { lead, timeline, customerHistory } = detailQuery.data
  const locale = language === 'ar' ? 'ar-DZ' : 'fr-FR'
  const vehicleLabel = [lead.vehicle_brand, lead.vehicle_model, lead.vehicle_year].filter(Boolean).join(' ')
  const waUrl = buildCustomerWhatsappUrl({
    phone: lead.customer_phone,
    customerName: lead.customer_name,
    vehicleLabel,
    vehicleRef: lead.vehicle_reference,
    lang: language,
  })
  const utmEntries = Object.entries((lead.utm as Record<string, unknown>) ?? {}).filter(([, val]) => typeof val === 'string' && val.trim() !== '')
  const canAssignAny = can('leads:readAll')
  const canClaimSelf = role === 'sales' && lead.assigned_to === null
  const vehicleThumb = mediaUrl(lead.vehicle_cover_path)

  const handleStatusSelect = (next: LeadStatus) => {
    if (next === lead.status) return
    if (next === 'lost') {
      setLostOpen(true)
      return
    }
    if (next === 'reserved') {
      setReserveOpen(true)
      return
    }
    if (next === 'converted') {
      setConvertOpen(true)
      return
    }
    statusMut.mutate({ leadId: lead.id, status: next })
  }

  const renderTimelineItem = (item: LeadTimelineItem) => {
    const time = new Date(item.created_at).toLocaleString(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    if (item.kind === 'note') {
      return (
        <div key={item.id} className="flex flex-col gap-xs rounded-sm border border-silver-300/50 bg-graphite-100/70 p-sm dark:border-navy-800 dark:bg-navy-950">
          <div className="flex items-center justify-between gap-sm font-label text-label-sm text-graphite-500 dark:text-silver-300">
            <span className="font-semibold text-navy-900 dark:text-white">
              {item.actor_name ?? t('crm.timeline.staff')} · {t('crm.timeline.noteBadge')}
            </span>
            <span className="tabular-nums">
              <bdi>{time}</bdi>
            </span>
          </div>
          <p className="whitespace-pre-wrap font-body text-body-md text-navy-900 dark:text-white">{item.body}</p>
        </div>
      )
    }

    if (item.kind === 'appointment') {
      const when = item.starts_at ? new Date(item.starts_at).toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: 'short' }) : ''
      return (
        <div key={item.id} className="flex items-center justify-between gap-sm py-sm">
          <div>
            <p className="font-body text-body-md text-navy-900 dark:text-white">
              {t('crm.timeline.appointmentEvent', {
                date: when,
                slot: item.slot ? t(`crm.slots.${item.slot}`) : '',
                status: item.appointment_status ? t(`crm.apptStatus.${item.appointment_status}`) : '',
              })}
            </p>
            {item.actor_name && <p className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{item.actor_name}</p>}
          </div>
          <span className="shrink-0 font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
            <bdi>{time}</bdi>
          </span>
        </div>
      )
    }

    return (
      <div key={item.id} className="flex items-start justify-between gap-sm py-sm">
        <div>
          <p className="font-body text-body-md text-navy-900 dark:text-white">
            {item.status_before
              ? t('crm.timeline.statusChanged', {
                  from: t(`crm.status.${item.status_before}`, { defaultValue: item.status_before }),
                  to: t(`crm.status.${item.status_after ?? ''}`, { defaultValue: item.status_after ?? '' }),
                })
              : t('crm.timeline.leadCreated', {
                  status: t(`crm.status.${item.status_after ?? 'new'}`),
                })}
          </p>
          {item.lost_reason && (
            <p className="font-label text-label-sm text-danger">{t(`crm.lostReasons.${item.lost_reason}`)}</p>
          )}
          {item.final_price_dzd != null && (
            <p className="font-label text-label-sm text-blue-600 dark:text-blue-300">
              {t('overview.kpi.declaredSales')}: <span className="num">{formatNumber(item.final_price_dzd)}</span> {language === 'ar' ? 'دج' : 'DA'} (
              <span className="num">{formatNumber(toMillions(item.final_price_dzd))}</span> {millionsLabel[language]})
            </p>
          )}
          {item.actor_name && <p className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{item.actor_name}</p>}
        </div>
        <span className="shrink-0 font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
          <bdi>{time}</bdi>
        </span>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-lg">
      {/* Top back bar */}
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <Button asChild variant="outline" size="sm" className="h-11">
          <Link to="/admin/demandes">
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t('crm.actions.backList')}</span>
          </Link>
        </Button>

        <div className="flex items-center gap-xs">
          <span className="rounded-sm bg-white px-sm py-xs font-label text-label-md text-navy-900 tabular-nums dark:bg-navy-900 dark:text-white">
            <span className="num">{lead.reference}</span>
          </span>
          <Badge variant={STATUS_BADGE_VARIANT[lead.status]}>{t(`crm.status.${lead.status}`)}</Badge>
        </div>
      </div>

      {/* Customer Header + Big Call / WhatsApp Buttons */}
      <section className={cardClass}>
        <div className="flex flex-col gap-base lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-headline text-headline-lg-mobile text-navy-900 dark:text-white lg:text-headline-md">
              <bdi>{lead.customer_name || lead.reference}</bdi>
            </h2>
            <div className="mt-xs flex flex-wrap items-center gap-md font-label text-label-md text-graphite-500 dark:text-silver-300">
              {lead.customer_phone && (
                <span className="font-semibold text-navy-900 tabular-nums dark:text-white">
                  <bdi>{formatDzPhone(lead.customer_phone)}</bdi>
                </span>
              )}
              {lead.customer_wilaya && <span>{wilayaMap.get(lead.customer_wilaya) ?? lead.customer_wilaya}</span>}
            </div>
          </div>

          <div className="flex flex-col gap-sm sm:flex-row">
            {lead.customer_phone && (
              <a
                href={telHref(lead.customer_phone)}
                className="inline-flex h-12 items-center justify-center gap-sm rounded-sm bg-navy-900 px-lg font-label text-label-md text-white transition-colors hover:bg-navy-800"
              >
                <Phone className="size-5" aria-hidden="true" />
                <span>{t('crm.actions.call')}</span>
              </a>
            )}
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-sm rounded-sm bg-whatsapp px-lg font-label text-label-md font-semibold text-navy-950"
              >
                <WhatsAppIcon className="size-5" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-lg lg:grid-cols-12">
        {/* Main left column */}
        <div className="flex flex-col gap-lg lg:col-span-7">
          {/* Vehicle Card */}
          {lead.vehicle_id && (
            <section className={cardClass}>
              <h3 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">{t('crm.detail.vehicleTitle')}</h3>
              <div className="flex items-center gap-md">
                <div className="size-20 shrink-0 overflow-hidden rounded-sm bg-graphite-100 dark:bg-navy-950">
                  {vehicleThumb ? (
                    <img src={vehicleThumb} alt={vehicleLabel} className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-graphite-500">
                      <Car className="size-7" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-xs">
                    {lead.vehicle_reference && (
                      <span className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                        <span className="num">{lead.vehicle_reference}</span>
                      </span>
                    )}
                    {lead.vehicle_status && (
                      <Badge variant={lead.vehicle_status === 'sold' ? 'sold' : lead.vehicle_status === 'reserved' ? 'reserved' : lead.vehicle_status === 'available' ? 'available' : 'neutral'}>
                        {t(`vehicleStatus.${lead.vehicle_status}`)}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-xs truncate font-headline text-headline-sm-mobile text-navy-900 dark:text-white">
                    <bdi>{vehicleLabel}</bdi>
                  </p>
                  {lead.vehicle_price_type && (
                    <PriceDisplay priceDzd={lead.vehicle_price_dzd} priceType={lead.vehicle_price_type} size="md" className="mt-xs" />
                  )}
                </div>
                <Button asChild variant="outline" size="sm" className="h-11 shrink-0">
                  <Link to={can('vehicles:editFull') ? `/admin/vehicules/${lead.vehicle_id}` : `/admin/vehicules/${lead.vehicle_id}/apercu`}>
                    <ExternalLink className="size-4" aria-hidden="true" />
                    <span className="sr-only sm:not-sr-only">{t('crm.actions.viewVehicle')}</span>
                  </Link>
                </Button>
              </div>
            </section>
          )}

          {/* Consignment Intake Vehicle Card */}
          {lead.type === 'consignment_intake' && lead.intake_vehicle && (
            <section className={cardClass}>
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <h3 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">
                  {t('crm.detail.intakeTitle')}
                </h3>
                <Badge variant="new">{t('crm.types.consignment_intake')}</Badge>
              </div>

              <div className="grid grid-cols-2 gap-sm rounded-sm bg-graphite-100 p-md font-label text-label-md dark:bg-navy-950 sm:grid-cols-3">
                <div>
                  <span className="block text-label-sm text-graphite-500 dark:text-silver-300">{t('crm.detail.intakeBrandModel')}</span>
                  <span className="font-semibold text-navy-900 dark:text-white">
                    <bdi>
                      {[lead.intake_vehicle.brand_name, lead.intake_vehicle.model_name, lead.intake_vehicle.version]
                        .filter(Boolean)
                        .join(' ')}
                    </bdi>
                  </span>
                </div>
                {lead.intake_vehicle.year != null && (
                  <div>
                    <span className="block text-label-sm text-graphite-500 dark:text-silver-300">{t('crm.detail.intakeYear')}</span>
                    <span className="font-semibold text-navy-900 tabular-nums dark:text-white">
                      <bdi className="num">{lead.intake_vehicle.year}</bdi>
                    </span>
                  </div>
                )}
                {lead.intake_vehicle.mileage_km != null && (
                  <div>
                    <span className="block text-label-sm text-graphite-500 dark:text-silver-300">{t('crm.detail.intakeMileage')}</span>
                    <span className="font-semibold text-navy-900 tabular-nums dark:text-white">
                      <bdi className="num">{formatNumber(lead.intake_vehicle.mileage_km)}</bdi> km
                    </span>
                  </div>
                )}
                {lead.intake_vehicle.fuel && (
                  <div>
                    <span className="block text-label-sm text-graphite-500 dark:text-silver-300">{t('crm.detail.intakeFuel')}</span>
                    <span className="font-semibold text-navy-900 dark:text-white">
                      {t(`common:enums.fuel.${lead.intake_vehicle.fuel}`)}
                    </span>
                  </div>
                )}
                {lead.intake_vehicle.transmission && (
                  <div>
                    <span className="block text-label-sm text-graphite-500 dark:text-silver-300">{t('crm.detail.intakeTransmission')}</span>
                    <span className="font-semibold text-navy-900 dark:text-white">
                      {t(`common:enums.transmission.${lead.intake_vehicle.transmission}`)}
                    </span>
                  </div>
                )}
                {lead.intake_vehicle.desired_net_price_dzd != null && (
                  <div>
                    <span className="block text-label-sm text-graphite-500 dark:text-silver-300">{t('crm.detail.intakeDesiredPrice')}</span>
                    <span className="font-semibold text-blue-600 tabular-nums dark:text-blue-300">
                      <bdi className="num">{formatNumber(lead.intake_vehicle.desired_net_price_dzd)}</bdi>{' '}
                      {language === 'ar' ? 'دج' : 'DA'} (
                      <bdi className="num">{formatNumber(toMillions(lead.intake_vehicle.desired_net_price_dzd))}</bdi>{' '}
                      {millionsLabel[language]})
                    </span>
                  </div>
                )}
              </div>

              {can('vehicles:create') && !lead.vehicle_id && (
                <div className="flex justify-end">
                  <Button
                    type="button"
                    disabled={convertIntakeMut.isPending}
                    onClick={() => convertIntakeMut.mutate()}
                    className="h-12"
                  >
                    <Car className="size-4" aria-hidden="true" />
                    <span>{t('crm.detail.convertIntakeBtn')}</span>
                  </Button>
                </div>
              )}
            </section>
          )}

          {/* Origin, UTM & Initial Message */}
          <section className={cardClass}>
            <h3 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">{t('crm.detail.originTitle')}</h3>
            <div className="flex flex-wrap gap-xs">
              <Badge variant="neutral">{t(`crm.types.${lead.type}`)}</Badge>
              <Badge variant="new">{t(`sources.${lead.source}`)}</Badge>
              {utmEntries.map(([k, v]) => (
                <Badge key={k} variant="negotiable">
                  {k}: {String(v)}
                </Badge>
              ))}
            </div>
            {lead.message && (
              <p className="rounded-sm bg-graphite-100 p-md font-body text-body-md text-navy-900 dark:bg-navy-950 dark:text-white">
                {lead.message}
              </p>
            )}
          </section>

          {/* Staff Notes + Timeline */}
          <section className={cardClass}>
            <h3 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">{t('crm.detail.timelineTitle')}</h3>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!noteBody.trim()) return
                noteMut.mutate(noteBody)
              }}
              className="flex flex-col gap-sm"
            >
              <textarea
                rows={3}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder={t('crm.detail.notePlaceholder')}
                className="w-full rounded-sm border border-silver-300 bg-white p-md font-body text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-950 dark:text-white"
              />
              <div className="flex justify-end">
                <Button type="submit" disabled={noteMut.isPending || !noteBody.trim()} className="h-11">
                  <MessageSquarePlus className="size-4" aria-hidden="true" />
                  <span>{t('crm.actions.addNote')}</span>
                </Button>
              </div>
            </form>

            <div className="flex flex-col gap-sm divide-y divide-graphite-100 dark:divide-navy-800">
              {timeline.length === 0 ? (
                <p className="py-base font-label text-label-md text-graphite-500 dark:text-silver-300">{t('crm.timeline.empty')}</p>
              ) : (
                timeline.map(renderTimelineItem)
              )}
            </div>
          </section>
        </div>

        {/* Right control column */}
        <div className="flex flex-col gap-lg lg:col-span-5">
          {/* Status, Assignment, Follow-up, Schedule Test Drive */}
          <section className={cardClass}>
            <h3 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">{t('crm.detail.controlsTitle')}</h3>

            <div className="flex flex-col gap-xs">
              <label htmlFor="lead-status-select" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('crm.filters.status')}
              </label>
              <select
                id="lead-status-select"
                className={selectClass}
                value={lead.status}
                disabled={statusMut.isPending}
                onChange={(e) => handleStatusSelect(e.target.value as LeadStatus)}
              >
                {LEAD_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {t(`crm.status.${st}`)}
                  </option>
                ))}
              </select>
            </div>

            {lead.status === 'lost' && lead.lost_reason && (
              <p className="rounded-sm bg-danger/10 px-md py-sm font-label text-label-md text-danger">
                {t('crm.dialogs.lostReasonLabel')} : {t(`crm.lostReasons.${lead.lost_reason}`)}
              </p>
            )}

            {lead.status === 'converted' && lead.final_price_dzd != null && (
              <div className="rounded-sm bg-success/10 px-md py-sm">
                <p className="font-label text-label-sm text-graphite-700 dark:text-silver-300">{t('overview.kpi.declaredSales')}</p>
                <PriceDisplay priceDzd={lead.final_price_dzd} priceType="fixed" size="md" />
              </div>
            )}

            {/* Assignment */}
            <div className="flex flex-col gap-xs">
              <label htmlFor="lead-assign-select" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('crm.filters.assignedTo')}
              </label>
              {canAssignAny ? (
                <select
                  id="lead-assign-select"
                  className={selectClass}
                  value={lead.assigned_to ?? ''}
                  disabled={assignMut.isPending}
                  onChange={(e) => assignMut.mutate(e.target.value || null)}
                >
                  <option value="">{t('crm.unassigned')}</option>
                  {(staffQuery.data ?? []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name ?? m.role}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex items-center justify-between gap-sm rounded-sm border border-silver-300/60 px-md py-sm dark:border-navy-800">
                  <span className="font-body text-body-md text-navy-900 dark:text-white">{lead.assigned_name ?? t('crm.unassigned')}</span>
                  {canClaimSelf && (
                    <Button type="button" size="sm" onClick={() => assignMut.mutate(user!.id)} disabled={assignMut.isPending}>
                      <UserCheck className="size-4" aria-hidden="true" />
                      <span>{t('crm.actions.claimSelf')}</span>
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Follow-up date picker + shortcuts */}
            <div className="flex flex-col gap-xs">
              <label htmlFor="lead-followup-input" className="font-label text-label-md text-navy-900 dark:text-white">
                <span className="inline-flex items-center gap-xs">
                  <Clock className="size-4" aria-hidden="true" />
                  {t('crm.detail.followUpLabel')}
                </span>
              </label>
              <div className="flex gap-xs">
                <input
                  id="lead-followup-input"
                  type="datetime-local"
                  dir="ltr"
                  className={selectClass}
                  value={toDatetimeLocalValue(lead.follow_up_at)}
                  onChange={(e) => {
                    const val = e.target.value
                    followUpMut.mutate(val ? new Date(val).toISOString() : null)
                  }}
                />
                {lead.follow_up_at && (
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="size-12 shrink-0"
                    aria-label={t('crm.actions.clearFollowUp')}
                    onClick={() => followUpMut.mutate(null)}
                  >
                    <Trash2 className="size-4 text-danger" aria-hidden="true" />
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-xs pt-xs">
                {(['tomorrow', 'plus3', 'saturday'] as const).map((k) => (
                  <Button
                    key={k}
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-9"
                    onClick={() => followUpMut.mutate(quickFollowUpIso(k))}
                  >
                    {t(`crm.followUpPresets.${k}`)}
                  </Button>
                ))}
              </div>
            </div>

            {/* Schedule Test Drive */}
            <Button type="button" variant="outline" className="h-12" onClick={() => setScheduleOpen(true)}>
              <CalendarPlus className="size-5" aria-hidden="true" />
              <span>{t('crm.actions.scheduleTestDrive')}</span>
            </Button>
          </section>

          {/* Customer History (deduplicated by phone / customer_id) */}
          <section className={cardClass}>
            <div className="flex items-center gap-sm">
              <History className="size-5 text-blue-600 dark:text-blue-300" aria-hidden="true" />
              <h3 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">
                {t('crm.detail.historyTitle')} (<span className="num">{formatNumber(customerHistory.length)}</span>)
              </h3>
            </div>

            {customerHistory.length === 0 ? (
              <p className="font-label text-label-md text-graphite-500 dark:text-silver-300">{t('crm.detail.historyEmpty')}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-graphite-100 dark:divide-navy-800">
                {customerHistory.map((h) => (
                  <li key={h.id}>
                    <Link
                      to={`/admin/demandes/${h.id}`}
                      className="flex items-center justify-between gap-sm py-sm transition-colors hover:text-blue-600"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-label text-label-md font-semibold text-navy-900 dark:text-white">
                          <bdi>{[h.vehicle_brand, h.vehicle_model, h.vehicle_year].filter(Boolean).join(' ') || h.reference}</bdi>
                        </p>
                        <p className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                          <span className="num">{h.reference}</span> ·{' '}
                          <bdi>{new Date(h.created_at).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}</bdi>
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-xs">
                        <Badge variant={STATUS_BADGE_VARIANT[h.status]}>{t(`crm.status.${h.status}`)}</Badge>
                        <Send className="size-3.5 text-graphite-500 rtl:rotate-180" aria-hidden="true" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Transition dialogs */}
      <LeadLostDialog
        key={`detail-lost-${lead.id}`}
        lead={lostOpen ? lead : null}
        busy={statusMut.isPending}
        onOpenChange={setLostOpen}
        onConfirm={async (reason) => {
          await statusMut.mutateAsync({ leadId: lead.id, status: 'lost', lostReason: reason })
        }}
      />

      <LeadReserveDialog
        key={`detail-reserve-${lead.id}`}
        lead={reserveOpen ? lead : null}
        lang={language}
        busy={statusMut.isPending}
        onOpenChange={setReserveOpen}
        onConfirm={async (depositDzd, expiresAt) => {
          await statusMut.mutateAsync({
            leadId: lead.id,
            status: 'reserved',
            depositDzd,
            reservationExpiresAt: expiresAt,
          })
        }}
      />

      <LeadConvertDialog
        key={`detail-convert-${lead.id}`}
        lead={convertOpen ? lead : null}
        lang={language}
        busy={statusMut.isPending}
        onOpenChange={setConvertOpen}
        onConfirm={async (finalPriceDzd) => {
          await statusMut.mutateAsync({
            leadId: lead.id,
            status: 'converted',
            finalPriceDzd,
          })
        }}
      />

      <ScheduleTestDriveDialog
        open={scheduleOpen}
        busy={scheduleMut.isPending}
        onOpenChange={setScheduleOpen}
        onConfirm={async (startsAt, slot) => {
          await scheduleMut.mutateAsync({ startsAt, slot })
        }}
      />
    </div>
  )
}
