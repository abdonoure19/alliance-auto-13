import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { fetchLeadsForSaleModal } from '@/lib/data/adminVehicles'
import { formatNumber, millionsLabel, toMillions } from '@/lib/price'
import type { AdminVehicleSummaryRow, Lang, PriceType, VehicleStatus } from '@/types/database'

const fieldClass =
  'h-12 w-full rounded-sm border border-silver-300 bg-white px-md font-body text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-blue-600/20 dark:border-navy-800 dark:bg-navy-950 dark:text-white'

export function MarkSoldDialog({
  vehicle,
  lang,
  busy,
  onOpenChange,
  onConfirm,
}: {
  vehicle: AdminVehicleSummaryRow | null
  lang: Lang
  busy: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (leadId: string | null, finalPriceDzd: number | null) => Promise<void>
}) {
  const { t } = useTranslation('admin')
  const [leadId, setLeadId] = useState('')
  const [priceStr, setPriceStr] = useState(() => (vehicle?.price_dzd != null ? String(vehicle.price_dzd) : ''))

  const leadsQuery = useQuery({
    queryKey: ['admin', 'sale-leads', vehicle?.id ?? 'none'],
    enabled: Boolean(vehicle),
    queryFn: () => fetchLeadsForSaleModal(vehicle!.id),
  })

  const parsedPrice = priceStr.trim() === '' ? null : Number(priceStr.replace(/\s+/g, ''))
  const validPrice = parsedPrice != null && Number.isFinite(parsedPrice) && parsedPrice >= 0 ? Math.round(parsedPrice) : null

  return (
    <Dialog open={Boolean(vehicle)} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t('actions.close')}>
        <DialogHeader>
          <DialogTitle>{t('vehicles.dialogs.soldTitle')}</DialogTitle>
          <DialogDescription>
            {vehicle ? (
              <>
                <bdi>{[vehicle.brand_name, vehicle.model_name, vehicle.year].filter(Boolean).join(' ')}</bdi> ·{' '}
                <span className="num">{vehicle.reference}</span>
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-base">
          <div className="flex flex-col gap-xs">
            <label htmlFor="sold-lead" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('vehicles.dialogs.linkedLead')}
            </label>
            <select id="sold-lead" className={fieldClass} value={leadId} onChange={(e) => setLeadId(e.target.value)}>
              <option value="">{t('vehicles.dialogs.noLinkedLead')}</option>
              {(leadsQuery.data ?? []).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.reference} {l.customer_name ? `— ${l.customer_name}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="sold-price" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('vehicles.dialogs.finalPrice')}
            </label>
            <input
              id="sold-price"
              type="number"
              inputMode="numeric"
              min={0}
              dir="ltr"
              className={fieldClass}
              value={priceStr}
              onChange={(e) => setPriceStr(e.target.value)}
              placeholder="7850000"
            />
            {validPrice != null && (
              <p className="font-label text-label-sm text-graphite-500 dark:text-silver-300">
                <span className="num">{formatNumber(validPrice)}</span> {lang === 'ar' ? 'دج' : 'DA'} ·{' '}
                <span className="num">{formatNumber(toMillions(validPrice))}</span> {millionsLabel[lang]}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {t('actions.cancel')}
          </Button>
          <Button
            type="button"
            variant="default"
            disabled={busy}
            onClick={() => void onConfirm(leadId || null, validPrice)}
          >
            {t('vehicles.dialogs.confirmSold')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function SalesPriceStatusDialog({
  vehicle,
  lang,
  busy,
  onOpenChange,
  onConfirm,
}: {
  vehicle: AdminVehicleSummaryRow | null
  lang: Lang
  busy: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (priceDzd: number | null, priceType: PriceType, status: VehicleStatus) => Promise<void>
}) {
  const { t } = useTranslation('admin')
  const [priceType, setPriceType] = useState<PriceType>(vehicle?.price_type ?? 'negotiable')
  const [priceStr, setPriceStr] = useState(() => (vehicle?.price_dzd != null ? String(vehicle.price_dzd) : ''))
  const [status, setStatus] = useState<VehicleStatus>(
    vehicle?.status === 'reserved' || vehicle?.status === 'sold' ? vehicle.status : 'available',
  )

  const parsedPrice = priceStr.trim() === '' ? null : Number(priceStr.replace(/\s+/g, ''))
  const validPrice =
    priceType === 'on_request'
      ? null
      : parsedPrice != null && Number.isFinite(parsedPrice) && parsedPrice >= 0
        ? Math.round(parsedPrice)
        : null

  const canSave = priceType === 'on_request' || validPrice != null

  return (
    <Dialog open={Boolean(vehicle)} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t('actions.close')}>
        <DialogHeader>
          <DialogTitle>{t('vehicles.dialogs.salesEditTitle')}</DialogTitle>
          <DialogDescription>
            {vehicle ? (
              <>
                <bdi>{[vehicle.brand_name, vehicle.model_name, vehicle.year].filter(Boolean).join(' ')}</bdi> ·{' '}
                <span className="num">{vehicle.reference}</span>
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-base">
          <div className="flex flex-col gap-xs">
            <label htmlFor="sales-price-type" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('vehicles.wizard.priceType')}
            </label>
            <select
              id="sales-price-type"
              className={fieldClass}
              value={priceType}
              onChange={(e) => setPriceType(e.target.value as PriceType)}
            >
              <option value="fixed">{t('vehicles.wizard.priceFixed')}</option>
              <option value="negotiable">{t('vehicles.wizard.priceNegotiable')}</option>
              <option value="on_request">{t('vehicles.wizard.priceOnRequest')}</option>
            </select>
          </div>

          {priceType !== 'on_request' && (
            <div className="flex flex-col gap-xs">
              <label htmlFor="sales-price-dzd" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('vehicles.wizard.priceDzd')}
              </label>
              <input
                id="sales-price-dzd"
                type="number"
                inputMode="numeric"
                min={0}
                dir="ltr"
                className={fieldClass}
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
              />
              {validPrice != null && (
                <p className="font-label text-label-sm text-graphite-500 dark:text-silver-300">
                  <span className="num">{formatNumber(validPrice)}</span> {lang === 'ar' ? 'دج' : 'DA'} ·{' '}
                  <span className="num">{formatNumber(toMillions(validPrice))}</span> {millionsLabel[lang]}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col gap-xs">
            <label htmlFor="sales-status" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('vehicles.fields.status')}
            </label>
            <select
              id="sales-status"
              className={fieldClass}
              value={status}
              onChange={(e) => setStatus(e.target.value as VehicleStatus)}
            >
              <option value="available">{t('vehicleStatus.available')}</option>
              <option value="reserved">{t('vehicleStatus.reserved')}</option>
              <option value="sold">{t('vehicleStatus.sold')}</option>
            </select>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {t('actions.cancel')}
          </Button>
          <Button
            type="button"
            disabled={busy || !canSave}
            onClick={() => void onConfirm(validPrice, priceType, status)}
          >
            {t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ArchiveConfirmDialog({
  count,
  open,
  busy,
  onOpenChange,
  onConfirm,
}: {
  count: number
  open: boolean
  busy: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => Promise<void>
}) {
  const { t } = useTranslation('admin')
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t('actions.close')}>
        <DialogHeader>
          <DialogTitle>{t('vehicles.dialogs.archiveTitle', { count })}</DialogTitle>
          <DialogDescription>{t('vehicles.dialogs.archiveBody')}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {t('actions.cancel')}
          </Button>
          <Button type="button" variant="destructive" disabled={busy} onClick={() => void onConfirm()}>
            {t('vehicles.actions.archive')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
