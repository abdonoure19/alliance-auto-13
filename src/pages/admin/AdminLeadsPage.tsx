import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Calendar, ChevronDown, Clock, Columns3, List, Phone, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'

import { AppointmentsTab } from '@/components/admin/AppointmentsTab'
import {
  buildCustomerWhatsappUrl,
  isFollowUpDueOrOverdue,
  isFollowUpOverdue,
  LEAD_SOURCES,
  LEAD_STATUSES,
  STATUS_BADGE_VARIANT,
} from '@/components/admin/leadHelpers'
import { LeadConvertDialog, LeadLostDialog, LeadReserveDialog } from '@/components/admin/LeadTransitionDialogs'
import { EmptyState, ErrorState } from '@/components/shared/States'
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import {
  fetchAdminAppointments,
  fetchAdminLeads,
  fetchCrmStaff,
  updateAppointmentStatus,
  updateLeadStatus,
  type UpdateLeadStatusParams,
} from '@/lib/adminLeads'
import { formatDzPhone, telHref } from '@/lib/phone'
import { formatNumber } from '@/lib/price'
import { cn } from '@/lib/utils'
import type { AdminLeadSummaryRow, AppointmentStatus, LeadSource, LeadStatus, LeadType } from '@/types/database'

const selectClass =
  'h-11 rounded-sm border border-silver-300 bg-white px-sm font-label text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-900 dark:text-white'

function LeadCard({
  lead,
  draggable,
  compactActions,
  onDragStart,
}: {
  lead: AdminLeadSummaryRow
  draggable?: boolean
  compactActions?: boolean
  onDragStart?: (e: React.DragEvent<HTMLElement>) => void
}) {
  const { t } = useTranslation('admin')
  const { language } = useAdminAuth()

  const vehicleLabel =
    [lead.vehicle_brand, lead.vehicle_model, lead.vehicle_year].filter(Boolean).join(' ') ||
    [lead.intake_vehicle?.brand_name, lead.intake_vehicle?.model_name, lead.intake_vehicle?.year].filter(Boolean).join(' ')
  const overdue = isFollowUpOverdue(lead.follow_up_at, lead.status)
  const dueToday = isFollowUpDueOrOverdue(lead.follow_up_at, lead.status)
  const waUrl = buildCustomerWhatsappUrl({
    phone: lead.customer_phone,
    customerName: lead.customer_name,
    vehicleLabel,
    vehicleRef: lead.vehicle_reference,
    lang: language,
  })

  return (
    <article
      draggable={draggable}
      onDragStart={onDragStart}
      className={cn(
        'flex min-w-0 flex-col gap-sm rounded border bg-white p-sm dark:bg-navy-900',
        draggable && 'cursor-grab active:cursor-grabbing',
        overdue ? 'border-danger/60' : 'border-silver-300/50 dark:border-navy-800',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-xs">
        <div className="min-w-0 flex-1">
          <Link
            to={`/admin/demandes/${lead.id}`}
            className="block truncate font-headline text-headline-sm-mobile text-navy-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-300"
          >
            <bdi>{lead.customer_name || lead.reference}</bdi>
          </Link>
          <p className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
            <span className="num">{lead.reference}</span> · {t(`crm.types.${lead.type}`)}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center justify-start gap-xs">
          {lead.type === 'consignment_intake' && (
            <Badge variant="new" className="max-w-full truncate">
              {t('crm.types.consignment_intake')}
            </Badge>
          )}
          <Badge variant="neutral" className="max-w-full truncate">
            {t(`sources.${lead.source}`)}
          </Badge>
        </div>
      </div>

      {vehicleLabel && (
        <p className="truncate font-label text-label-md text-navy-900 dark:text-white">
          <bdi>{vehicleLabel}</bdi>{' '}
          {lead.vehicle_reference && (
            <span className="text-graphite-500 tabular-nums dark:text-silver-300">
              · <span className="num">{lead.vehicle_reference}</span>
            </span>
          )}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-xs font-label text-label-sm text-graphite-500 dark:text-silver-300">
        <span>{lead.assigned_name ?? t('crm.unassigned')}</span>
        {dueToday && lead.follow_up_at && (
          <span className={cn('inline-flex items-center gap-xs font-semibold', overdue ? 'text-danger' : 'text-warning')}>
            <Clock className="size-3.5" aria-hidden="true" />
            <bdi>{new Date(lead.follow_up_at).toLocaleDateString(language === 'ar' ? 'ar-DZ' : 'fr-FR', { day: '2-digit', month: 'short' })}</bdi>
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-xs pt-xs">
        {lead.customer_phone && (
          <a
            href={telHref(lead.customer_phone)}
            title={formatDzPhone(lead.customer_phone)}
            className="inline-flex h-11 min-w-11 flex-1 items-center justify-center gap-xs rounded-sm bg-navy-900 px-sm font-label text-label-sm text-white"
          >
            <Phone className="size-4 shrink-0" aria-hidden="true" />
            <span className="lg:sr-only">{t('crm.actions.call')}</span>
          </a>
        )}
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 min-w-11 flex-1 items-center justify-center gap-xs rounded-sm bg-whatsapp px-sm font-label text-label-sm font-semibold text-navy-950"
          >
            <WhatsAppIcon className="size-4 shrink-0" />
            <span className="lg:sr-only">WhatsApp</span>
          </a>
        )}
        <Button
          asChild
          variant="outline"
          size="sm"
          className={cn('h-11 min-w-0 px-sm', compactActions ? 'basis-full' : 'flex-1')}
        >
          <Link to={`/admin/demandes/${lead.id}`}>
            <span className="truncate">{t('crm.actions.open')}</span>
          </Link>
        </Button>
      </div>
    </article>
  )
}

export default function AdminLeadsPage() {
  const { t } = useTranslation('admin')
  const qc = useQueryClient()
  const { role, user, language } = useAdminAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const activeTab = searchParams.get('tab') === 'rdv' ? 'rdv' : 'leads'
  const [desktopView, setDesktopView] = useState<'kanban' | 'list'>('kanban')

  // Common filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all')
  const [sourceFilter, setSourceFilter] = useState<'all' | LeadSource>('all')
  const [typeFilter, setTypeFilter] = useState<'all' | LeadType>('all')
  const [vehicleFilter, setVehicleFilter] = useState('all')
  const [assignedFilter, setAssignedFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [followUpOnly, setFollowUpOnly] = useState(false)

  // Mobile collapsible status groups (open early stages by default)
  const [collapsed, setCollapsed] = useState<Record<LeadStatus, boolean>>({
    new: false,
    contacted: false,
    negotiating: false,
    test_drive_scheduled: false,
    reserved: false,
    converted: true,
    lost: true,
  })

  // Drag & transition modals
  const [dragLeadId, setDragLeadId] = useState<string | null>(null)
  const [dragOverCol, setDragOverCol] = useState<LeadStatus | null>(null)
  const [lostTarget, setLostTarget] = useState<AdminLeadSummaryRow | null>(null)
  const [reserveTarget, setReserveTarget] = useState<AdminLeadSummaryRow | null>(null)
  const [convertTarget, setConvertTarget] = useState<AdminLeadSummaryRow | null>(null)

  const leadsQuery = useQuery({
    queryKey: ['admin', 'leads', role ?? 'none', user?.id ?? 'none'],
    enabled: Boolean(role && user?.id),
    queryFn: () => fetchAdminLeads(role!, user!.id),
  })

  const appointmentsQuery = useQuery({
    queryKey: ['admin', 'appointments', role ?? 'none', user?.id ?? 'none'],
    enabled: Boolean(role && user?.id),
    queryFn: () => fetchAdminAppointments(role!, user!.id),
  })

  const staffQuery = useQuery({
    queryKey: ['admin', 'crm-staff'],
    enabled: Boolean(role),
    queryFn: fetchCrmStaff,
  })

  const invalidateAll = () => {
    void qc.invalidateQueries({ queryKey: ['admin', 'leads'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'lead'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'appointments'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'vehicles'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    void qc.invalidateQueries({ queryKey: ['vehicles'] })
  }

  const statusMut = useMutation({
    mutationFn: (params: UpdateLeadStatusParams) => updateLeadStatus(role!, user!.id, params),
    onSuccess: () => {
      invalidateAll()
      setLostTarget(null)
      setReserveTarget(null)
      setConvertTarget(null)
      toast.success(t('crm.toasts.statusUpdated'))
    },
    onError: () => toast.error(t('crm.toasts.actionFailed')),
  })

  const apptMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatus }) => updateAppointmentStatus(role!, user!.id, id, status),
    onSuccess: () => {
      invalidateAll()
      toast.success(t('crm.toasts.apptUpdated'))
    },
    onError: () => toast.error(t('crm.toasts.actionFailed')),
  })

  const allLeads = useMemo(() => leadsQuery.data ?? [], [leadsQuery.data])
  const allAppts = useMemo(() => appointmentsQuery.data ?? [], [appointmentsQuery.data])

  const vehicleOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const l of allLeads) {
      if (l.vehicle_id && l.vehicle_brand) {
        map.set(l.vehicle_id, `${l.vehicle_brand} ${l.vehicle_model ?? ''} (${l.vehicle_reference ?? ''})`.trim())
      }
    }
    return Array.from(map.entries())
  }, [allLeads])

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase()
    const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
    const toMs = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null

    return allLeads.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false
      if (sourceFilter !== 'all' && l.source !== sourceFilter) return false
      if (typeFilter !== 'all' && l.type !== typeFilter) return false
      if (vehicleFilter !== 'all' && l.vehicle_id !== vehicleFilter) return false
      if (assignedFilter === 'unassigned' && l.assigned_to !== null) return false
      if (assignedFilter !== 'all' && assignedFilter !== 'unassigned' && l.assigned_to !== assignedFilter) return false
      if (followUpOnly && !isFollowUpDueOrOverdue(l.follow_up_at, l.status)) return false
      const createdMs = new Date(l.created_at).getTime()
      if (fromMs != null && createdMs < fromMs) return false
      if (toMs != null && createdMs > toMs) return false
      if (!q) return true
      return [
        l.customer_name,
        l.customer_phone,
        l.reference,
        l.vehicle_reference,
        l.vehicle_brand,
        l.vehicle_model,
        l.intake_vehicle?.brand_name,
        l.intake_vehicle?.model_name,
      ].some((v) => (v ?? '').toLowerCase().includes(q))
    })
  }, [allLeads, assignedFilter, dateFrom, dateTo, followUpOnly, search, sourceFilter, statusFilter, typeFilter, vehicleFilter])

  const filteredAppts = useMemo(() => {
    const q = search.trim().toLowerCase()
    const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
    const toMs = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null

    return allAppts.filter((a) => {
      if (vehicleFilter !== 'all' && a.vehicle_id !== vehicleFilter) return false
      if (assignedFilter === 'unassigned' && a.lead_assigned_to !== null) return false
      if (assignedFilter !== 'all' && assignedFilter !== 'unassigned' && a.lead_assigned_to !== assignedFilter) return false
      const startMs = new Date(a.starts_at).getTime()
      if (fromMs != null && startMs < fromMs) return false
      if (toMs != null && startMs > toMs) return false
      if (!q) return true
      return [a.customer_name, a.customer_phone, a.lead_reference, a.vehicle_reference, a.vehicle_brand, a.vehicle_model].some((v) =>
        (v ?? '').toLowerCase().includes(q),
      )
    })
  }, [allAppts, assignedFilter, dateFrom, dateTo, search, vehicleFilter])

  const leadsByStatus = useMemo(() => {
    const map: Record<LeadStatus, AdminLeadSummaryRow[]> = {
      new: [],
      contacted: [],
      negotiating: [],
      test_drive_scheduled: [],
      reserved: [],
      converted: [],
      lost: [],
    }
    for (const l of filteredLeads) map[l.status].push(l)
    return map
  }, [filteredLeads])

  const handleTransitionRequest = (lead: AdminLeadSummaryRow, targetStatus: LeadStatus) => {
    if (lead.status === targetStatus) return
    if (targetStatus === 'lost') {
      setLostTarget(lead)
      return
    }
    if (targetStatus === 'reserved') {
      setReserveTarget(lead)
      return
    }
    if (targetStatus === 'converted') {
      setConvertTarget(lead)
      return
    }
    statusMut.mutate({ leadId: lead.id, status: targetStatus })
  }

  if (leadsQuery.isLoading || appointmentsQuery.isLoading) {
    return (
      <div className="flex flex-col gap-base" aria-busy="true">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (leadsQuery.isError || appointmentsQuery.isError) {
    return <ErrorState onRetry={() => void Promise.all([leadsQuery.refetch(), appointmentsQuery.refetch()])} />
  }

  return (
    <div className="flex min-w-0 flex-col gap-base lg:gap-lg">
      {/* Main Tabs: Demandes | Rendez-vous (Essais) */}
      <Tabs
        className="min-w-0"
        value={activeTab}
        onValueChange={(val) => {
          const next = new URLSearchParams(searchParams)
          if (val === 'rdv') next.set('tab', 'rdv')
          else next.delete('tab')
          setSearchParams(next, { replace: true })
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="leads" className="h-11 px-sm sm:px-lg">
              <span className="truncate">
                {t('crm.tabs.leads')} (<span className="num">{formatNumber(filteredLeads.length)}</span>)
              </span>
            </TabsTrigger>
            <TabsTrigger value="rdv" className="h-11 px-sm sm:px-lg">
              <Calendar className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {t('crm.tabs.appointments')} (<span className="num">{formatNumber(filteredAppts.length)}</span>)
              </span>
            </TabsTrigger>
          </TabsList>

          {activeTab === 'leads' && (
            <div className="hidden items-center gap-xs rounded-sm bg-white p-xs dark:bg-navy-900 lg:inline-flex">
              <Button
                type="button"
                size="sm"
                variant={desktopView === 'kanban' ? 'default' : 'ghost'}
                onClick={() => setDesktopView('kanban')}
              >
                <Columns3 className="size-4" aria-hidden="true" />
                <span>{t('crm.views.kanban')}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant={desktopView === 'list' ? 'default' : 'ghost'}
                onClick={() => setDesktopView('list')}
              >
                <List className="size-4" aria-hidden="true" />
                <span>{t('crm.views.list')}</span>
              </Button>
            </div>
          )}
        </div>

        {/* Common filters */}
        <section className="flex flex-col gap-sm rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900">
          <div className="flex flex-col gap-sm lg:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-md top-1/2 size-5 -translate-y-1/2 text-graphite-500" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('crm.filters.searchPlaceholder')}
                aria-label={t('crm.filters.searchPlaceholder')}
                className="h-11 w-full rounded-sm border border-silver-300 bg-white ps-10 pe-md font-body text-body-md text-navy-900 placeholder:text-graphite-500 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-950 dark:text-white"
              />
            </div>

            {activeTab === 'leads' && (
              <button
                type="button"
                onClick={() => setFollowUpOnly((v) => !v)}
                className={cn(
                  'inline-flex h-11 shrink-0 items-center justify-center gap-xs rounded-sm border px-md font-label text-label-md transition-colors duration-tap',
                  followUpOnly
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-silver-300 bg-white text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white',
                )}
              >
                <Clock className="size-4" aria-hidden="true" />
                <span>{t('crm.filters.followUpDue')}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-xs sm:grid-cols-2 lg:grid-cols-7">
            {activeTab === 'leads' && (
              <>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | LeadStatus)}
                  aria-label={t('crm.filters.status')}
                  className={cn(selectClass, 'min-w-0')}
                >
                  <option value="all">{t('crm.filters.allStatuses')}</option>
                  {LEAD_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {t(`crm.status.${st}`)}
                    </option>
                  ))}
                </select>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as 'all' | LeadType)}
                  aria-label={t('crm.filters.type')}
                  className={cn(selectClass, 'min-w-0')}
                >
                  <option value="all">{t('crm.filters.allTypes')}</option>
                  {(
                    ['consignment_intake', 'info', 'test_drive', 'purchase', 'contact', 'notify', 'whatsapp_click', 'phone_click'] as LeadType[]
                  ).map((tp) => (
                    <option key={tp} value={tp}>
                      {t(`crm.types.${tp}`)}
                    </option>
                  ))}
                </select>

                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value as 'all' | LeadSource)}
                  aria-label={t('crm.filters.source')}
                  className={cn(selectClass, 'min-w-0')}
                >
                  <option value="all">{t('crm.filters.allSources')}</option>
                  {LEAD_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {t(`sources.${s}`)}
                    </option>
                  ))}
                </select>
              </>
            )}

            <select
              value={vehicleFilter}
              onChange={(e) => setVehicleFilter(e.target.value)}
              aria-label={t('crm.filters.vehicle')}
              className={cn(selectClass, 'min-w-0')}
            >
              <option value="all">{t('crm.filters.allVehicles')}</option>
              {vehicleOptions.map(([vid, label]) => (
                <option key={vid} value={vid}>
                  {label}
                </option>
              ))}
            </select>

            <select
              value={assignedFilter}
              onChange={(e) => setAssignedFilter(e.target.value)}
              aria-label={t('crm.filters.assignedTo')}
              className={cn(selectClass, 'min-w-0')}
            >
              <option value="all">{t('crm.filters.allStaff')}</option>
              <option value="unassigned">{t('crm.unassigned')}</option>
              {(staffQuery.data ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name ?? m.role}
                </option>
              ))}
            </select>

            <div className="grid min-w-0 grid-cols-2 gap-xs lg:col-span-2">
              <input
                type="date"
                dir="ltr"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label={t('crm.filters.dateFrom')}
                className={cn(selectClass, 'min-w-0')}
              />
              <input
                type="date"
                dir="ltr"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label={t('crm.filters.dateTo')}
                className={cn(selectClass, 'min-w-0')}
              />
            </div>
          </div>
        </section>

        <TabsContent value="leads" className="min-w-0">
          {filteredLeads.length === 0 ? (
            <EmptyState title={t('crm.emptyTitle')} description={t('crm.emptyBody')} />
          ) : (
            <>
              {/* Mobile grouped collapsible list (always on < lg; also on lg+ when desktopView === 'list') */}
              <div className={cn('flex flex-col gap-base', desktopView === 'kanban' && 'lg:hidden')}>
                {LEAD_STATUSES.map((st) => {
                  const list = leadsByStatus[st]
                  if (statusFilter !== 'all' && statusFilter !== st) return null
                  const isCollapsed = collapsed[st]
                  return (
                    <section key={st} className="flex flex-col gap-xs">
                      <button
                        type="button"
                        onClick={() => setCollapsed((prev) => ({ ...prev, [st]: !prev[st] }))}
                        className="flex min-h-11 items-center justify-between rounded-sm border border-silver-300/40 bg-white px-md py-sm dark:border-navy-800 dark:bg-navy-900"
                      >
                        <div className="flex items-center gap-sm">
                          <Badge variant={STATUS_BADGE_VARIANT[st]}>{t(`crm.status.${st}`)}</Badge>
                          <span className="font-label text-label-md font-semibold text-navy-900 tabular-nums dark:text-white">
                            <span className="num">{formatNumber(list.length)}</span>
                          </span>
                        </div>
                        <ChevronDown className={cn('size-5 text-graphite-500 transition-transform', !isCollapsed && 'rotate-180')} aria-hidden="true" />
                      </button>

                      {!isCollapsed && list.length > 0 && (
                        <div className="grid grid-cols-1 gap-sm md:grid-cols-2">
                          {list.map((lead) => (
                            <LeadCard key={lead.id} lead={lead} />
                          ))}
                        </div>
                      )}
                    </section>
                  )
                })}
              </div>

              {/* Desktop 7-column Kanban */}
              {desktopView === 'kanban' && (
                <div className="hidden min-w-0 w-full lg:block">
                  <div className="grid min-w-0 grid-cols-7 gap-xs xl:gap-sm">
                    {LEAD_STATUSES.map((colStatus) => {
                      const colLeads = leadsByStatus[colStatus]
                      const isOver = dragOverCol === colStatus
                      return (
                        <section
                          key={colStatus}
                          onDragOver={(e) => {
                            e.preventDefault()
                            if (dragOverCol !== colStatus) setDragOverCol(colStatus)
                          }}
                          onDragLeave={() => {
                            if (dragOverCol === colStatus) setDragOverCol(null)
                          }}
                          onDrop={(e) => {
                            e.preventDefault()
                            const id = e.dataTransfer.getData('text/plain') || dragLeadId
                            setDragOverCol(null)
                            setDragLeadId(null)
                            if (!id) return
                            const dragged = allLeads.find((l) => l.id === id)
                            if (dragged) handleTransitionRequest(dragged, colStatus)
                          }}
                          className={cn(
                            'flex min-h-[420px] min-w-0 flex-col gap-sm rounded border bg-graphite-100/70 p-xs transition-colors dark:bg-navy-950/60 xl:p-sm',
                            isOver ? 'border-blue-600 ring-2 ring-blue-600/20' : 'border-silver-300/40 dark:border-navy-800',
                          )}
                        >
                          <header className="flex flex-wrap items-center justify-between gap-xs border-b border-silver-300/40 pb-xs dark:border-navy-800">
                            <Badge variant={STATUS_BADGE_VARIANT[colStatus]} className="max-w-full truncate">
                              {t(`crm.status.${colStatus}`)}
                            </Badge>
                            <span className="font-label text-label-sm font-semibold text-graphite-700 tabular-nums dark:text-silver-300">
                              <span className="num">{formatNumber(colLeads.length)}</span>
                            </span>
                          </header>

                          <div className="flex flex-col gap-sm">
                            {colLeads.map((lead) => (
                              <LeadCard
                                key={lead.id}
                                lead={lead}
                                draggable
                                compactActions
                                onDragStart={(e) => {
                                  setDragLeadId(lead.id)
                                  e.dataTransfer.setData('text/plain', lead.id)
                                  e.dataTransfer.effectAllowed = 'move'
                                }}
                              />
                            ))}
                          </div>
                        </section>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="rdv" className="min-w-0">
          <AppointmentsTab
            appointments={filteredAppts}
            lang={language}
            busy={apptMut.isPending}
            onUpdateStatus={async (id, status) => {
              await apptMut.mutateAsync({ id, status })
            }}
          />
        </TabsContent>
      </Tabs>

      {/* Transition dialogs (shared for Kanban drop) */}
      <LeadLostDialog
        key={`lost-${lostTarget?.id ?? 'none'}`}
        lead={lostTarget}
        busy={statusMut.isPending}
        onOpenChange={(open) => !open && setLostTarget(null)}
        onConfirm={async (reason) => {
          if (!lostTarget) return
          await statusMut.mutateAsync({ leadId: lostTarget.id, status: 'lost', lostReason: reason })
        }}
      />

      <LeadReserveDialog
        key={`reserve-${reserveTarget?.id ?? 'none'}`}
        lead={reserveTarget}
        lang={language}
        busy={statusMut.isPending}
        onOpenChange={(open) => !open && setReserveTarget(null)}
        onConfirm={async (depositDzd, expiresAt) => {
          if (!reserveTarget) return
          await statusMut.mutateAsync({
            leadId: reserveTarget.id,
            status: 'reserved',
            depositDzd,
            reservationExpiresAt: expiresAt,
          })
        }}
      />

      <LeadConvertDialog
        key={`convert-${convertTarget?.id ?? 'none'}`}
        lead={convertTarget}
        lang={language}
        busy={statusMut.isPending}
        onOpenChange={(open) => !open && setConvertTarget(null)}
        onConfirm={async (finalPriceDzd) => {
          if (!convertTarget) return
          await statusMut.mutateAsync({
            leadId: convertTarget.id,
            status: 'converted',
            finalPriceDzd,
          })
        }}
      />
    </div>
  )
}
