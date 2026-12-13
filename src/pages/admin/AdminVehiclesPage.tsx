import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  Car,
  Copy,
  Eye,
  EyeOff,
  MoreVertical,
  Pencil,
  Plus,
  Search,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'

import {
  ArchiveConfirmDialog,
  MarkSoldDialog,
  SalesPriceStatusDialog,
  SettleConsignmentDialog,
} from '@/components/admin/VehicleActionDialogs'
import { PriceDisplay } from '@/components/shared/PriceDisplay'
import { EmptyState, ErrorState } from '@/components/shared/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import { isConsignmentUnsettled, isMandateExpired } from '@/lib/consignment'
import {
  changeVehicleStatus,
  duplicateVehicle,
  fetchAdminVehicles,
  markVehicleSold,
  settleConsignment,
  updateVehiclePriceAndStatus,
} from '@/lib/data/adminVehicles'
import { formatNumber } from '@/lib/price'
import { mediaUrl } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import type { AdminVehicleSummaryRow, PriceType, VehicleStatus } from '@/types/database'

type StatusFilter = 'all' | VehicleStatus
type OriginFilter = 'all' | 'own_stock' | 'active_mandates' | 'unsettled_commissions'
type SortKey = 'recent' | 'price_asc' | 'price_desc' | 'views' | 'leads'

const STATUS_BADGE: Record<VehicleStatus, 'neutral' | 'available' | 'reserved' | 'sold'> = {
  draft: 'neutral',
  available: 'available',
  reserved: 'reserved',
  sold: 'sold',
  archived: 'neutral',
}

function VehicleRowCard({
  v,
  canEditFull,
  canDelete,
  swiped,
  onSwipeChange,
  selected,
  onToggleSelect,
  onEdit,
  onReserve,
  onMarkSold,
  onSettleMandate,
  onDuplicate,
  onUnpublish,
  onArchive,
  onOpenMenu,
}: {
  v: AdminVehicleSummaryRow
  canEditFull: boolean
  canDelete: boolean
  swiped: boolean
  onSwipeChange: (open: boolean) => void
  selected: boolean
  onToggleSelect: () => void
  onEdit: () => void
  onReserve: () => void
  onMarkSold: () => void
  onSettleMandate: () => void
  onDuplicate: () => void
  onUnpublish: () => void
  onArchive: () => void
  onOpenMenu: () => void
}) {
  const { t } = useTranslation('admin')
  const startX = useRef<number | null>(null)
  const longPressTimer = useRef<number | null>(null)
  const thumb = mediaUrl(v.cover_path)
  const title = [v.brand_name, v.model_name, v.version, v.year].filter(Boolean).join(' ')

  const clearLongPress = () => {
    if (longPressTimer.current != null) {
      window.clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  return (
    <article
      className="relative overflow-hidden rounded border border-silver-300/40 bg-white dark:border-navy-800 dark:bg-navy-900"
      onTouchStart={(e) => {
        startX.current = e.touches[0]?.clientX ?? null
      }}
      onTouchEnd={(e) => {
        if (startX.current == null) return
        const dx = (e.changedTouches[0]?.clientX ?? startX.current) - startX.current
        startX.current = null
        const isRtl = document.documentElement.dir === 'rtl'
        const swipeIn = isRtl ? dx > 48 : dx < -48
        const swipeOut = isRtl ? dx < -48 : dx > 48
        if (swipeIn) onSwipeChange(true)
        else if (swipeOut) onSwipeChange(false)
      }}
      onPointerDown={() => {
        clearLongPress()
        longPressTimer.current = window.setTimeout(() => {
          onOpenMenu()
        }, 550)
      }}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
    >
      <div className="flex items-stretch gap-sm p-sm sm:p-base">
        {canDelete && (
          <label className="hidden items-center pe-xs lg:flex">
            <input
              type="checkbox"
              checked={selected}
              onChange={onToggleSelect}
              aria-label={title}
              className="size-4 accent-blue-600"
            />
          </label>
        )}

        <div className="size-20 shrink-0 overflow-hidden rounded-sm bg-graphite-100 dark:bg-navy-800 sm:size-24">
          {thumb ? (
            <img src={thumb} alt={title} className="size-full object-cover" loading="lazy" />
          ) : (
            <div className="flex size-full items-center justify-center text-graphite-500">
              <Car className="size-7" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-xs">
          <div className="flex items-start justify-between gap-xs">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-xs">
                <span className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                  <span className="num">{v.reference}</span>
                </span>
                <Badge variant={STATUS_BADGE[v.status]}>{t(`vehicleStatus.${v.status}`)}</Badge>
                {v.ownership_type === 'consignment' && (
                  <Badge variant="neutral">{t('vehicles.mandate.badge')}</Badge>
                )}
                {canEditFull && isConsignmentUnsettled(v) && (
                  <Badge variant="reserved">{t('vehicles.mandate.toSettleBadge')}</Badge>
                )}
                {isMandateExpired(v) && (
                  <Badge variant="sold">{t('vehicles.mandate.expiredBadge')}</Badge>
                )}
              </div>
              <h3 className="mt-xs truncate font-headline text-headline-sm-mobile text-navy-900 dark:text-white">
                <bdi>{title}</bdi>
              </h3>
            </div>

            <div className="hidden shrink-0 items-center gap-xs lg:flex">
              {canEditFull && isConsignmentUnsettled(v) && (
                <Button type="button" variant="default" size="sm" onClick={onSettleMandate}>
                  <span>{t('vehicles.actions.settleMandate')}</span>
                </Button>
              )}
              <Button type="button" variant="outline" size="sm" onClick={onEdit}>
                <Pencil className="size-4" aria-hidden="true" />
                <span>{canEditFull ? t('vehicles.actions.edit') : t('vehicles.actions.editPriceStatus')}</span>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to={`/admin/vehicules/${v.id}/apercu`}>
                  <Eye className="size-4" aria-hidden="true" />
                  <span>{t('vehicles.actions.preview')}</span>
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="ghost" size="icon" aria-label={t('vehicles.actions.more')}>
                    <MoreVertical className="size-5" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {v.status !== 'reserved' && v.status !== 'archived' && v.status !== 'draft' && (
                    <DropdownMenuItem onClick={onReserve}>{t('vehicles.actions.reserve')}</DropdownMenuItem>
                  )}
                  {v.status !== 'sold' && v.status !== 'archived' && v.status !== 'draft' && (
                    <DropdownMenuItem onClick={onMarkSold}>{t('vehicles.actions.markSold')}</DropdownMenuItem>
                  )}
                {canEditFull && (
                    <>
                      <DropdownMenuItem onClick={onDuplicate}>
                        <Copy className="size-4" aria-hidden="true" />
                        <span>{t('vehicles.actions.duplicate')}</span>
                      </DropdownMenuItem>
                      {v.status !== 'draft' && v.status !== 'archived' && (
                        <DropdownMenuItem onClick={onUnpublish}>
                          <EyeOff className="size-4" aria-hidden="true" />
                          <span>{t('vehicles.actions.unpublish')}</span>
                        </DropdownMenuItem>
                      )}
                      {v.status !== 'archived' && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={onArchive} className="text-danger">
                            <Archive className="size-4" aria-hidden="true" />
                            <span>{t('vehicles.actions.archive')}</span>
                          </DropdownMenuItem>
                        </>
                      )}
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <button
              type="button"
              onClick={onOpenMenu}
              aria-label={t('vehicles.actions.more')}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-sm text-graphite-500 hover:bg-graphite-100 dark:text-silver-300 dark:hover:bg-navy-800 lg:hidden"
            >
              <MoreVertical className="size-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-sm">
            <PriceDisplay priceDzd={v.price_dzd} priceType={v.price_type} size="md" />
            <div className="flex items-center gap-md font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
              <span>
                <span className="num">{formatNumber(v.views_count)}</span> {t('vehicles.metrics.views')}
              </span>
              <span>
                <span className="num">{formatNumber(v.leads_count)}</span> {t('vehicles.metrics.leads')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile swipe quick actions bar */}
      {swiped && (
        <div className="flex items-center justify-end gap-xs border-t border-graphite-100 bg-graphite-100 px-sm py-xs dark:border-navy-800 dark:bg-navy-950 lg:hidden">
          <Button type="button" size="sm" variant="outline" className="h-11" onClick={onEdit}>
            {canEditFull ? t('vehicles.actions.edit') : t('vehicles.actions.editPriceStatus')}
          </Button>
          {v.status !== 'reserved' && v.status !== 'archived' && v.status !== 'draft' && (
            <Button type="button" size="sm" variant="secondary" className="h-11" onClick={onReserve}>
              {t('vehicles.actions.reserve')}
            </Button>
          )}
          {v.status !== 'sold' && v.status !== 'archived' && v.status !== 'draft' && (
            <Button type="button" size="sm" variant="default" className="h-11" onClick={onMarkSold}>
              {t('vehicles.actions.markSold')}
            </Button>
          )}
        </div>
      )}
    </article>
  )
}

export default function AdminVehiclesPage() {
  const { t } = useTranslation('admin')
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { can, language } = useAdminAuth()

  const canCreate = can('vehicles:create')
  const canEditFull = can('vehicles:editFull')
  const canDelete = can('vehicles:delete')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [originFilter, setOriginFilter] = useState<OriginFilter>('all')
  const [sortBy, setSortBy] = useState<SortKey>('recent')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [swipedId, setSwipedId] = useState<string | null>(null)
  const [sheetVehicle, setSheetVehicle] = useState<AdminVehicleSummaryRow | null>(null)
  const [soldVehicle, setSoldVehicle] = useState<AdminVehicleSummaryRow | null>(null)
  const [settleVehicle, setSettleVehicle] = useState<AdminVehicleSummaryRow | null>(null)
  const [salesEditVehicle, setSalesEditVehicle] = useState<AdminVehicleSummaryRow | null>(null)
  const [archiveIds, setArchiveIds] = useState<string[] | null>(null)

  const vehiclesQuery = useQuery({
    queryKey: ['admin', 'vehicles'],
    queryFn: fetchAdminVehicles,
  })

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['admin', 'vehicles'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
    void qc.invalidateQueries({ queryKey: ['vehicles'] })
  }

  const statusMut = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: VehicleStatus }) => changeVehicleStatus(ids, status),
    onSuccess: () => {
      invalidate()
      setSelectedIds([])
      setArchiveIds(null)
      toast.success(t('vehicles.toasts.statusUpdated'))
    },
    onError: () => toast.error(t('vehicles.toasts.actionFailed')),
  })

  const soldMut = useMutation({
    mutationFn: ({ id, leadId, finalPrice }: { id: string; leadId: string | null; finalPrice: number | null }) =>
      markVehicleSold(id, leadId, finalPrice),
    onSuccess: () => {
      invalidate()
      setSoldVehicle(null)
      toast.success(t('vehicles.toasts.statusUpdated'))
    },
    onError: () => toast.error(t('vehicles.toasts.actionFailed')),
  })

  const salesEditMut = useMutation({
    mutationFn: ({ id, priceDzd, priceType, status }: { id: string; priceDzd: number | null; priceType: PriceType; status: VehicleStatus }) =>
      updateVehiclePriceAndStatus(id, priceDzd, priceType, status),
    onSuccess: () => {
      invalidate()
      setSalesEditVehicle(null)
      toast.success(t('vehicles.toasts.statusUpdated'))
    },
    onError: () => toast.error(t('vehicles.toasts.actionFailed')),
  })

  const duplicateMut = useMutation({
    mutationFn: duplicateVehicle,
    onSuccess: (newId) => {
      invalidate()
      toast.success(t('vehicles.toasts.duplicated'))
      navigate(`/admin/vehicules/${newId}`)
    },
    onError: () => toast.error(t('vehicles.toasts.actionFailed')),
  })

  const settleMut = useMutation({
    mutationFn: ({ id, finalCommissionDzd }: { id: string; finalCommissionDzd: number | null }) =>
      settleConsignment(id, finalCommissionDzd),
    onSuccess: () => {
      invalidate()
      setSettleVehicle(null)
      toast.success(t('vehicles.toasts.settled'))
    },
    onError: () => toast.error(t('vehicles.toasts.actionFailed')),
  })

  const allRows = useMemo(() => vehiclesQuery.data ?? [], [vehiclesQuery.data])

  const counts = useMemo(() => {
    const map: Record<StatusFilter, number> = {
      all: allRows.filter((v) => v.status !== 'archived').length,
      draft: 0,
      available: 0,
      reserved: 0,
      sold: 0,
      archived: 0,
    }
    for (const v of allRows) map[v.status] += 1
    return map
  }, [allRows])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = allRows.filter((v) => {
      if (statusFilter === 'all' && v.status === 'archived') return false
      if (statusFilter !== 'all' && v.status !== statusFilter) return false
      if (originFilter === 'own_stock' && v.ownership_type === 'consignment') return false
      if (originFilter === 'active_mandates' && !(v.ownership_type === 'consignment' && v.status !== 'sold' && v.status !== 'archived')) {
        return false
      }
      if (originFilter === 'unsettled_commissions' && !isConsignmentUnsettled(v)) return false
      if (!q) return true
      return [v.reference, v.brand_name, v.model_name, v.version].some((s) => (s ?? '').toLowerCase().includes(q))
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return (a.price_dzd ?? Number.MAX_SAFE_INTEGER) - (b.price_dzd ?? Number.MAX_SAFE_INTEGER)
      if (sortBy === 'price_desc') return (b.price_dzd ?? -1) - (a.price_dzd ?? -1)
      if (sortBy === 'views') return b.views_count - a.views_count
      if (sortBy === 'leads') return b.leads_count - a.leads_count
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }, [allRows, originFilter, search, sortBy, statusFilter])

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([])
    else setSelectedIds(filtered.map((v) => v.id))
  }

  const handleEdit = (v: AdminVehicleSummaryRow) => {
    if (canEditFull) navigate(`/admin/vehicules/${v.id}`)
    else setSalesEditVehicle(v)
  }

  const chips: StatusFilter[] = ['all', 'draft', 'available', 'reserved', 'sold', 'archived']

  if (vehiclesQuery.isLoading) {
    return (
      <div className="flex flex-col gap-base" aria-busy="true">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    )
  }

  if (vehiclesQuery.isError) {
    return <ErrorState onRetry={() => void vehiclesQuery.refetch()} />
  }

  return (
    <div className="flex flex-col gap-base lg:gap-lg">
      {/* Search + Sort */}
      <div className="flex flex-col gap-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-md top-1/2 size-5 -translate-y-1/2 text-graphite-500" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('vehicles.searchPlaceholder')}
            aria-label={t('vehicles.searchPlaceholder')}
            className="h-12 w-full rounded-sm border border-silver-300 bg-white ps-10 pe-md font-body text-body-md text-navy-900 placeholder:text-graphite-500 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-900 dark:text-white dark:placeholder:text-silver-300"
          />
        </div>

        <div className="flex items-center gap-sm">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label={t('vehicles.sort.label')}
            className="h-12 rounded-sm border border-silver-300 bg-white px-md font-label text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-900 dark:text-white"
          >
            <option value="recent">{t('vehicles.sort.recent')}</option>
            <option value="price_asc">{t('vehicles.sort.priceAsc')}</option>
            <option value="price_desc">{t('vehicles.sort.priceDesc')}</option>
            <option value="views">{t('vehicles.sort.views')}</option>
            <option value="leads">{t('vehicles.sort.leads')}</option>
          </select>

          {canCreate && (
            <Button asChild className="hidden h-12 lg:inline-flex">
              <Link to="/admin/vehicules/nouveau">
                <Plus className="size-5" aria-hidden="true" />
                <span>{t('nav.addVehicle')}</span>
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Status chips */}
      <div className="flex gap-xs overflow-x-auto pb-xs" role="tablist" aria-label={t('vehicles.fields.status')}>
        {chips.map((st) => {
          const active = statusFilter === st
          return (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(st)}
              className={cn(
                'inline-flex h-11 shrink-0 items-center gap-xs rounded-sm border px-md font-label text-label-md transition-colors duration-tap',
                active
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-silver-300/60 bg-white text-navy-900 hover:bg-graphite-100 dark:border-navy-800 dark:bg-navy-900 dark:text-white',
              )}
            >
              <span>{st === 'all' ? t('vehicles.statusAll') : t(`vehicleStatus.${st}`)}</span>
              <span className={cn('rounded-sm px-xs py-0.5 text-label-sm tabular-nums', active ? 'bg-white/20 text-white' : 'bg-graphite-100 text-graphite-700 dark:bg-navy-800 dark:text-silver-300')}>
                <span className="num">{formatNumber(counts[st])}</span>
              </span>
            </button>
          )
        })}
      </div>

      {/* Origin / Mandate quick filters */}
      <div className="flex gap-xs overflow-x-auto pb-xs" role="group" aria-label={t('vehicles.mandate.originTitle')}>
        {(
          ['all', 'own_stock', 'active_mandates', ...(canEditFull ? (['unsettled_commissions'] as const) : [])] as OriginFilter[]
        ).map((orig) => {
          const active = originFilter === orig
          return (
            <button
              key={orig}
              type="button"
              onClick={() => setOriginFilter(orig)}
              className={cn(
                'inline-flex h-11 shrink-0 items-center rounded-sm border px-md font-label text-label-sm transition-colors duration-tap',
                active
                  ? 'border-navy-900 bg-navy-900 text-white dark:border-blue-500 dark:bg-blue-600'
                  : 'border-silver-300/60 bg-white text-graphite-700 hover:bg-graphite-100 dark:border-navy-800 dark:bg-navy-900 dark:text-silver-300',
              )}
            >
              {t(`vehicles.originFilter.${orig}`)}
            </button>
          )
        })}
      </div>

      {/* Desktop bulk actions bar */}
      {canDelete && filtered.length > 0 && (
        <div className="hidden items-center justify-between rounded border border-silver-300/40 bg-white px-base py-sm dark:border-navy-800 dark:bg-navy-900 lg:flex">
          <label className="inline-flex items-center gap-sm font-label text-label-md text-navy-900 dark:text-white">
            <input
              type="checkbox"
              checked={selectedIds.length > 0 && selectedIds.length === filtered.length}
              onChange={toggleSelectAll}
              className="size-4 accent-blue-600"
            />
            <span>
              {selectedIds.length > 0
                ? t('vehicles.bulk.selected', { count: selectedIds.length })
                : t('vehicles.bulk.selectAll')}
            </span>
          </label>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-xs">
              <Button type="button" size="sm" variant="outline" onClick={() => statusMut.mutate({ ids: selectedIds, status: 'available' })}>
                {t('vehicleStatus.available')}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => statusMut.mutate({ ids: selectedIds, status: 'reserved' })}>
                {t('vehicleStatus.reserved')}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => statusMut.mutate({ ids: selectedIds, status: 'draft' })}>
                {t('vehicles.actions.unpublish')}
              </Button>
              <Button type="button" size="sm" variant="destructive" onClick={() => setArchiveIds(selectedIds)}>
                {t('vehicles.actions.archive')}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Vehicles list */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Car}
          title={t('vehicles.emptyTitle')}
          description={t('vehicles.emptyBody')}
          action={
            canCreate ? (
              <Button asChild>
                <Link to="/admin/vehicules/nouveau">{t('nav.addVehicle')}</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-sm">
          {filtered.map((v) => (
            <VehicleRowCard
              key={v.id}
              v={v}
              canEditFull={canEditFull}
              canDelete={canDelete}
              swiped={swipedId === v.id}
              onSwipeChange={(open) => setSwipedId(open ? v.id : null)}
              selected={selectedIds.includes(v.id)}
              onToggleSelect={() => toggleSelect(v.id)}
              onEdit={() => handleEdit(v)}
              onReserve={() => statusMut.mutate({ ids: [v.id], status: 'reserved' })}
              onMarkSold={() => setSoldVehicle(v)}
              onSettleMandate={() => setSettleVehicle(v)}
              onDuplicate={() => duplicateMut.mutate(v.id)}
              onUnpublish={() => statusMut.mutate({ ids: [v.id], status: 'draft' })}
              onArchive={() => setArchiveIds([v.id])}
              onOpenMenu={() => setSheetVehicle(v)}
            />
          ))}
        </div>
      )}

      {/* Mobile bottom action sheet */}
      <Sheet open={Boolean(sheetVehicle)} onOpenChange={(open) => !open && setSheetVehicle(null)}>
        <SheetContent side="bottom" closeLabel={t('actions.close')} className="pb-[calc(24px+env(safe-area-inset-bottom))]">
          {sheetVehicle && (
            <>
              <SheetHeader>
                <SheetTitle>
                  <bdi>{[sheetVehicle.brand_name, sheetVehicle.model_name, sheetVehicle.year].filter(Boolean).join(' ')}</bdi>
                </SheetTitle>
              </SheetHeader>
              <div className="mt-base flex flex-col gap-sm">
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 justify-start"
                  onClick={() => {
                    const target = sheetVehicle
                    setSheetVehicle(null)
                    handleEdit(target)
                  }}
                >
                  <Pencil className="size-5" aria-hidden="true" />
                  <span>{canEditFull ? t('vehicles.actions.edit') : t('vehicles.actions.editPriceStatus')}</span>
                </Button>

                {sheetVehicle.status !== 'reserved' && sheetVehicle.status !== 'archived' && sheetVehicle.status !== 'draft' && (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 justify-start"
                    onClick={() => {
                      const id = sheetVehicle.id
                      setSheetVehicle(null)
                      statusMut.mutate({ ids: [id], status: 'reserved' })
                    }}
                  >
                    <span>{t('vehicles.actions.reserve')}</span>
                  </Button>
                )}

                {sheetVehicle.status !== 'sold' && sheetVehicle.status !== 'archived' && sheetVehicle.status !== 'draft' && (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 justify-start"
                    onClick={() => {
                      const target = sheetVehicle
                      setSheetVehicle(null)
                      setSoldVehicle(target)
                    }}
                  >
                    <span>{t('vehicles.actions.markSold')}</span>
                  </Button>
                )}

                <Button
                  asChild
                  variant="outline"
                  className="h-12 justify-start"
                  onClick={() => setSheetVehicle(null)}
                >
                  <Link to={`/admin/vehicules/${sheetVehicle.id}/apercu`}>
                    <Eye className="size-5" aria-hidden="true" />
                    <span>{t('vehicles.actions.preview')}</span>
                  </Link>
                </Button>

                {canEditFull && isConsignmentUnsettled(sheetVehicle) && (
                  <Button
                    type="button"
                    variant="default"
                    className="h-12 justify-start"
                    onClick={() => {
                      const target = sheetVehicle
                      setSheetVehicle(null)
                      setSettleVehicle(target)
                    }}
                  >
                    <span>{t('vehicles.actions.settleMandate')}</span>
                  </Button>
                )}

                {canEditFull && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 justify-start"
                      onClick={() => {
                        const id = sheetVehicle.id
                        setSheetVehicle(null)
                        duplicateMut.mutate(id)
                      }}
                    >
                      <Copy className="size-5" aria-hidden="true" />
                      <span>{t('vehicles.actions.duplicate')}</span>
                    </Button>

                    {sheetVehicle.status !== 'draft' && sheetVehicle.status !== 'archived' && (
                      <Button
                        type="button"
                        variant="outline"
                        className="h-12 justify-start"
                        onClick={() => {
                          const id = sheetVehicle.id
                          setSheetVehicle(null)
                          statusMut.mutate({ ids: [id], status: 'draft' })
                        }}
                      >
                        <EyeOff className="size-5" aria-hidden="true" />
                        <span>{t('vehicles.actions.unpublish')}</span>
                      </Button>
                    )}

                    {sheetVehicle.status !== 'archived' && (
                      <Button
                        type="button"
                        variant="destructive"
                        className="h-12 justify-start"
                        onClick={() => {
                          const id = sheetVehicle.id
                          setSheetVehicle(null)
                          setArchiveIds([id])
                        }}
                      >
                        <Archive className="size-5" aria-hidden="true" />
                        <span>{t('vehicles.actions.archive')}</span>
                      </Button>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <MarkSoldDialog
        key={soldVehicle?.id ?? 'none'}
        vehicle={soldVehicle}
        lang={language}
        busy={soldMut.isPending}
        onOpenChange={(open) => !open && setSoldVehicle(null)}
        onConfirm={async (leadId, finalPrice) => {
          if (!soldVehicle) return
          await soldMut.mutateAsync({ id: soldVehicle.id, leadId, finalPrice })
        }}
      />

      <SalesPriceStatusDialog
        key={`sales-${salesEditVehicle?.id ?? 'none'}`}
        vehicle={salesEditVehicle}
        lang={language}
        busy={salesEditMut.isPending}
        onOpenChange={(open) => !open && setSalesEditVehicle(null)}
        onConfirm={async (priceDzd, priceType, status) => {
          if (!salesEditVehicle) return
          await salesEditMut.mutateAsync({ id: salesEditVehicle.id, priceDzd, priceType, status })
        }}
      />

      <ArchiveConfirmDialog
        open={Boolean(archiveIds && archiveIds.length > 0)}
        count={archiveIds?.length ?? 0}
        busy={statusMut.isPending}
        onOpenChange={(open) => !open && setArchiveIds(null)}
        onConfirm={async () => {
          if (!archiveIds) return
          await statusMut.mutateAsync({ ids: archiveIds, status: 'archived' })
        }}
      />

      <SettleConsignmentDialog
        key={`settle-${settleVehicle?.id ?? 'none'}`}
        vehicle={settleVehicle}
        lang={language}
        busy={settleMut.isPending}
        onOpenChange={(open) => !open && setSettleVehicle(null)}
        onConfirm={async (finalCommissionDzd) => {
          if (!settleVehicle) return
          await settleMut.mutateAsync({ id: settleVehicle.id, finalCommissionDzd })
        }}
      />
    </div>
  )
}
