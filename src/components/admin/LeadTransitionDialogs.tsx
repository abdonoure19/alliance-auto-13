import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { LOST_REASONS } from '@/components/admin/leadHelpers'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatNumber, millionsLabel, toMillions } from '@/lib/price'
import type { AdminLeadSummaryRow, AppointmentSlot, Lang, LostReason } from '@/types/database'

const fieldClass =
  'h-12 w-full rounded-sm border border-silver-300 bg-white px-md font-body text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-950 dark:text-white'

export function LeadLostDialog({
  lead,
  busy,
  onOpenChange,
  onConfirm,
}: {
  lead: AdminLeadSummaryRow | null
  busy: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (reason: LostReason) => Promise<void>
}) {
  const { t } = useTranslation('admin')
  const [reason, setReason] = useState<LostReason | ''>(lead?.lost_reason ?? '')

  return (
    <Dialog open={Boolean(lead)} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t('actions.close')}>
        <DialogHeader>
          <DialogTitle>{t('crm.dialogs.lostTitle')}</DialogTitle>
          <DialogDescription>
            {lead ? (
              <>
                <bdi>{lead.customer_name ?? lead.reference}</bdi> · <span className="num">{lead.reference}</span>
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-xs">
          <label htmlFor="lost-reason-select" className="font-label text-label-md text-navy-900 dark:text-white">
            {t('crm.dialogs.lostReasonLabel')} *
          </label>
          <select
            id="lost-reason-select"
            className={fieldClass}
            value={reason}
            onChange={(e) => setReason(e.target.value as LostReason | '')}
          >
            <option value="">{t('vehicles.wizard.choose')}</option>
            {LOST_REASONS.map((r) => (
              <option key={r} value={r}>
                {t(`crm.lostReasons.${r}`)}
              </option>
            ))}
          </select>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {t('actions.cancel')}
          </Button>
          <Button type="button" variant="destructive" disabled={busy || !reason} onClick={() => reason && void onConfirm(reason)}>
            {t('crm.dialogs.confirmLost')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function LeadReserveDialog({
  lead,
  lang,
  busy,
  onOpenChange,
  onConfirm,
}: {
  lead: AdminLeadSummaryRow | null
  lang: Lang
  busy: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (depositDzd: number | null, expiresAt: string | null) => Promise<void>
}) {
  const { t } = useTranslation('admin')
  const [depositStr, setDepositStr] = useState('')
  const [expiresDate, setExpiresDate] = useState('')

  const parsedDeposit = depositStr.trim() === '' ? null : Number(depositStr)
  const validDeposit = parsedDeposit != null && Number.isFinite(parsedDeposit) && parsedDeposit >= 0 ? Math.round(parsedDeposit) : null

  return (
    <Dialog open={Boolean(lead)} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t('actions.close')}>
        <DialogHeader>
          <DialogTitle>{t('crm.dialogs.reserveTitle')}</DialogTitle>
          <DialogDescription>
            {lead?.vehicle_brand
              ? t('crm.dialogs.reserveBodyVehicle', {
                  vehicle: [lead.vehicle_brand, lead.vehicle_model, lead.vehicle_year].filter(Boolean).join(' '),
                  ref: lead.vehicle_reference ?? '',
                })
              : t('crm.dialogs.reserveBodyGeneric')}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-base">
          <div className="flex flex-col gap-xs">
            <label htmlFor="reserve-deposit" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('crm.dialogs.depositLabel')}
            </label>
            <input
              id="reserve-deposit"
              type="number"
              inputMode="numeric"
              min={0}
              dir="ltr"
              className={fieldClass}
              value={depositStr}
              onChange={(e) => setDepositStr(e.target.value)}
              placeholder="200000"
            />
            {validDeposit != null && (
              <p className="font-label text-label-sm text-graphite-500 dark:text-silver-300">
                <span className="num">{formatNumber(validDeposit)}</span> {lang === 'ar' ? 'دج' : 'DA'} ·{' '}
                <span className="num">{formatNumber(toMillions(validDeposit))}</span> {millionsLabel[lang]}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="reserve-expires" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('crm.dialogs.expiresLabel')}
            </label>
            <input
              id="reserve-expires"
              type="date"
              dir="ltr"
              className={fieldClass}
              value={expiresDate}
              onChange={(e) => setExpiresDate(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {t('actions.cancel')}
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={() => void onConfirm(validDeposit, expiresDate ? new Date(`${expiresDate}T20:00:00Z`).toISOString() : null)}
          >
            {t('crm.dialogs.confirmReserve')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function LeadConvertDialog({
  lead,
  lang,
  busy,
  onOpenChange,
  onConfirm,
}: {
  lead: AdminLeadSummaryRow | null
  lang: Lang
  busy: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (finalPriceDzd: number) => Promise<void>
}) {
  const { t } = useTranslation('admin')
  const [priceStr, setPriceStr] = useState(() =>
    lead?.final_price_dzd != null
      ? String(lead.final_price_dzd)
      : lead?.vehicle_price_dzd != null
        ? String(lead.vehicle_price_dzd)
        : '',
  )

  const parsedPrice = priceStr.trim() === '' ? null : Number(priceStr)
  const validPrice = parsedPrice != null && Number.isFinite(parsedPrice) && parsedPrice >= 0 ? Math.round(parsedPrice) : null

  return (
    <Dialog open={Boolean(lead)} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t('actions.close')}>
        <DialogHeader>
          <DialogTitle>{t('crm.dialogs.convertTitle')}</DialogTitle>
          <DialogDescription>
            {lead?.vehicle_brand
              ? t('crm.dialogs.convertBodyVehicle', {
                  vehicle: [lead.vehicle_brand, lead.vehicle_model, lead.vehicle_year].filter(Boolean).join(' '),
                  ref: lead.vehicle_reference ?? '',
                })
              : t('crm.dialogs.convertBodyGeneric')}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-xs">
          <label htmlFor="convert-final-price" className="font-label text-label-md text-navy-900 dark:text-white">
            {t('crm.dialogs.finalPriceLabel')} *
          </label>
          <input
            id="convert-final-price"
            type="number"
            inputMode="numeric"
            min={0}
            dir="ltr"
            className={fieldClass}
            value={priceStr}
            onChange={(e) => setPriceStr(e.target.value)}
            placeholder="4150000"
          />
          {validPrice != null && (
            <p className="font-label text-label-sm text-blue-600 dark:text-blue-300">
              <span className="num">{formatNumber(validPrice)}</span> {lang === 'ar' ? 'دج' : 'DA'} ·{' '}
              <span className="num">{formatNumber(toMillions(validPrice))}</span> {millionsLabel[lang]}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {t('actions.cancel')}
          </Button>
          <Button type="button" disabled={busy || validPrice == null} onClick={() => validPrice != null && void onConfirm(validPrice)}>
            {t('crm.dialogs.confirmConvert')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ScheduleTestDriveDialog({
  open,
  busy,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  busy: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (startsAt: string, slot: AppointmentSlot) => Promise<void>
}) {
  const { t } = useTranslation('admin')
  const [date, setDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return d.toISOString().slice(0, 10)
  })
  const [slot, setSlot] = useState<AppointmentSlot>('morning')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t('actions.close')}>
        <DialogHeader>
          <DialogTitle>{t('crm.dialogs.scheduleTitle')}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-base">
          <div className="flex flex-col gap-xs">
            <label htmlFor="appt-date" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('crm.dialogs.dateLabel')}
            </label>
            <input id="appt-date" type="date" dir="ltr" className={fieldClass} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="appt-slot" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('crm.dialogs.slotLabel')}
            </label>
            <select id="appt-slot" className={fieldClass} value={slot} onChange={(e) => setSlot(e.target.value as AppointmentSlot)}>
              <option value="morning">{t('crm.slots.morning')}</option>
              <option value="afternoon">{t('crm.slots.afternoon')}</option>
            </select>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {t('actions.cancel')}
          </Button>
          <Button
            type="button"
            disabled={busy || !date}
            onClick={() => void onConfirm(`${date}T${slot === 'morning' ? '10:00:00' : '14:30:00'}`, slot)}
          >
            {t('crm.dialogs.confirmSchedule')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
