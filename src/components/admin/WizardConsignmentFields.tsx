import { useQuery, useQueryClient } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { SearchableSelect } from '@/components/admin/SearchableSelect'
import { Button } from '@/components/ui/button'
import { computeConsignmentFloorPrice, estimateWizardCommission } from '@/lib/consignment'
import { fetchSellerCustomers, upsertSellerCustomer, type SellerCustomerOption } from '@/lib/data/adminVehicles'
import { formatDzPhone } from '@/lib/phone'
import { formatNumber, millionsLabel, toMillions } from '@/lib/price'
import { cn } from '@/lib/utils'
import type { CommissionType, Lang, OwnershipType } from '@/types/database'

const inputClass =
  'h-12 w-full rounded-sm border border-silver-300 bg-white px-md font-body text-body-md text-navy-900 placeholder:text-graphite-500 focus-visible:border-blue-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-blue-600/20 dark:border-navy-800 dark:bg-navy-950 dark:text-white dark:placeholder:text-silver-300'

export interface WizardConsignmentValues {
  ownership_type: OwnershipType
  seller_customer_id: string
  mandate_expires_at: string
  seller_net_price_dzd: string
  commission_type: CommissionType
  commission_value: string
  marketing_fee_dzd: string
}

function addDaysIsoDate(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

function parseIntOrNull(raw: string): number | null {
  const clean = raw.replace(/\s+/g, '').trim()
  if (!clean) return null
  const n = Number(clean)
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null
}

function parseFloatOrNull(raw: string): number | null {
  const clean = raw.replace(',', '.').trim()
  if (!clean) return null
  const n = Number(clean)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export function WizardConsignmentFields({
  values,
  publicPriceDzd,
  lang,
  onChange,
  onApplySuggestedPrice,
}: {
  values: WizardConsignmentValues
  publicPriceDzd: number | null
  lang: Lang
  onChange: (patch: Partial<WizardConsignmentValues>) => void
  onApplySuggestedPrice: (priceDzd: number) => void
}) {
  const { t } = useTranslation('admin')
  const qc = useQueryClient()

  const [newSellerOpen, setNewSellerOpen] = useState(false)
  const [sellerName, setSellerName] = useState('')
  const [sellerPhone, setSellerPhone] = useState('')
  const [creatingSeller, setCreatingSeller] = useState(false)
  const [extraSellers, setExtraSellers] = useState<SellerCustomerOption[]>([])

  const sellersQuery = useQuery({
    queryKey: ['admin', 'seller-customers'],
    enabled: values.ownership_type === 'consignment',
    queryFn: fetchSellerCustomers,
  })

  const sellers = (() => {
    const base = sellersQuery.data ?? []
    const seen = new Set(base.map((s) => s.id))
    return [...extraSellers.filter((s) => !seen.has(s.id)), ...base]
  })()

  const sellerOptions = sellers.map((s) => ({
    value: s.id,
    label: `${s.full_name ?? s.phone ?? s.id}${s.phone ? ` (${formatDzPhone(s.phone)})` : ''}`,
    keywords: `${s.full_name ?? ''} ${s.phone ?? ''}`,
  }))

  const netPrice = parseIntOrNull(values.seller_net_price_dzd)
  const commValue = parseFloatOrNull(values.commission_value)
  const marketingFee = parseIntOrNull(values.marketing_fee_dzd) ?? 0

  const suggestedPrice = computeConsignmentFloorPrice(netPrice, values.commission_type, commValue, marketingFee)
  const estimatedCommission = estimateWizardCommission({
    sellerNetPriceDzd: netPrice,
    publicPriceDzd: publicPriceDzd ?? suggestedPrice,
    commissionType: values.commission_type,
    commissionValue: commValue,
  })

  const handleSaveNewSeller = async () => {
    if (sellerName.trim().length < 2 || !sellerPhone.trim()) {
      toast.error(t('vehicles.mandate.sellerRequired'))
      return
    }
    setCreatingSeller(true)
    try {
      const created = await upsertSellerCustomer({
        full_name: sellerName.trim(),
        phone: sellerPhone.trim(),
      })
      setExtraSellers((prev) => [created, ...prev.filter((x) => x.id !== created.id)])
      onChange({ seller_customer_id: created.id })
      setSellerName('')
      setSellerPhone('')
      setNewSellerOpen(false)
      void qc.invalidateQueries({ queryKey: ['admin', 'seller-customers'] })
    } catch {
      toast.error(t('settings.team.invalidPhone'))
    } finally {
      setCreatingSeller(false)
    }
  }

  return (
    <div className="flex flex-col gap-base">
      {/* Segmented selector: Stock showroom vs Voiture client (Mandat) */}
      <div className="flex flex-col gap-xs">
        <span className="font-label text-label-md text-navy-900 dark:text-white">
          {t('vehicles.mandate.originTitle')}
        </span>
        <div className="grid grid-cols-2 gap-xs rounded-sm bg-graphite-100 p-xs dark:bg-navy-950">
          {(['own_stock', 'consignment'] as OwnershipType[]).map((own) => {
            const active = values.ownership_type === own
            return (
              <button
                key={own}
                type="button"
                onClick={() => onChange({ ownership_type: own })}
                className={cn(
                  'h-11 rounded-sm px-sm font-label text-label-md transition-colors duration-tap',
                  active
                    ? 'bg-navy-900 text-white dark:bg-blue-600'
                    : 'text-graphite-700 hover:text-navy-900 dark:text-silver-300 dark:hover:text-white',
                )}
              >
                {own === 'own_stock' ? t('vehicles.mandate.ownStock') : t('vehicles.mandate.consignment')}
              </button>
            )
          })}
        </div>
      </div>

      {values.ownership_type === 'consignment' && (
        <div className="flex flex-col gap-base rounded border border-blue-600/30 bg-graphite-100/60 p-base dark:border-blue-300/30 dark:bg-navy-950/60">
          {/* Seller picker or quick-create */}
          <div className="flex flex-col gap-xs">
            <div className="flex flex-wrap items-center justify-between gap-xs">
              <span className="font-label text-label-md text-navy-900 dark:text-white">
                {t('vehicles.mandate.sellerTitle')} *
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9"
                onClick={() => setNewSellerOpen((v) => !v)}
              >
                <UserPlus className="size-4" aria-hidden="true" />
                <span>
                  {newSellerOpen ? t('vehicles.mandate.sellerExistingToggle') : t('vehicles.mandate.sellerNewToggle')}
                </span>
              </Button>
            </div>

            {!newSellerOpen ? (
              <SearchableSelect
                options={sellerOptions}
                value={values.seller_customer_id}
                onChange={(val) => onChange({ seller_customer_id: val })}
                placeholder={t('vehicles.mandate.sellerSelect')}
                searchPlaceholder={t('vehicles.wizard.searchPlaceholder')}
                emptyLabel={t('vehicles.wizard.noMatch')}
              />
            ) : (
              <div className="grid grid-cols-1 gap-sm rounded-sm border border-silver-300/60 bg-white p-sm dark:border-navy-800 dark:bg-navy-900 sm:grid-cols-2">
                <div className="flex flex-col gap-xs">
                  <label htmlFor="mandate-seller-name" className="font-label text-label-sm text-graphite-500 dark:text-silver-300">
                    {t('vehicles.mandate.sellerName')} *
                  </label>
                  <input
                    id="mandate-seller-name"
                    type="text"
                    value={sellerName}
                    onChange={(e) => setSellerName(e.target.value)}
                    className={inputClass}
                    placeholder="Karim Benali"
                  />
                </div>
                <div className="flex flex-col gap-xs">
                  <label htmlFor="mandate-seller-phone" className="font-label text-label-sm text-graphite-500 dark:text-silver-300">
                    {t('vehicles.mandate.sellerPhone')} *
                  </label>
                  <input
                    id="mandate-seller-phone"
                    type="tel"
                    dir="ltr"
                    value={sellerPhone}
                    onChange={(e) => setSellerPhone(e.target.value)}
                    className={inputClass}
                    placeholder="0555 12 34 56"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button type="button" size="sm" className="h-11" disabled={creatingSeller} onClick={() => void handleSaveNewSeller()}>
                    {t('vehicles.mandate.sellerAddBtn')}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Expiration date + presets */}
          <div className="flex flex-col gap-xs">
            <label htmlFor="mandate-expires" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('vehicles.mandate.expiresLabel')}
            </label>
            <div className="flex flex-wrap items-center gap-xs">
              <input
                id="mandate-expires"
                type="date"
                dir="ltr"
                value={values.mandate_expires_at}
                onChange={(e) => onChange({ mandate_expires_at: e.target.value })}
                className={cn(inputClass, 'sm:max-w-[220px]')}
              />
              {([30, 60, 90] as const).map((days) => (
                <Button
                  key={days}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11"
                  onClick={() => onChange({ mandate_expires_at: addDaysIsoDate(days) })}
                >
                  {t(`vehicles.mandate.preset${days}d`)}
                </Button>
              ))}
            </div>
          </div>

          {/* Seller net price + live millions preview */}
          <div className="flex flex-col gap-xs">
            <label htmlFor="mandate-net-price" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('vehicles.mandate.netPriceLabel')} *
            </label>
            <input
              id="mandate-net-price"
              type="number"
              inputMode="numeric"
              min={0}
              dir="ltr"
              value={values.seller_net_price_dzd}
              onChange={(e) => onChange({ seller_net_price_dzd: e.target.value })}
              placeholder="5200000"
              className={inputClass}
            />
            {netPrice != null && (
              <p className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                <bdi className="num">{formatNumber(netPrice)}</bdi> {lang === 'ar' ? 'دج' : 'DA'} ·{' '}
                <bdi className="num">{formatNumber(toMillions(netPrice))}</bdi> {millionsLabel[lang]}
              </p>
            )}
          </div>

          {/* Commission mode + value + marketing fee */}
          <div className="grid grid-cols-1 gap-sm sm:grid-cols-3">
            <div className="flex flex-col gap-xs">
              <label htmlFor="mandate-comm-type" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('vehicles.mandate.commissionMode')} *
              </label>
              <select
                id="mandate-comm-type"
                value={values.commission_type}
                onChange={(e) => onChange({ commission_type: e.target.value as CommissionType })}
                className={inputClass}
              >
                <option value="percentage">{t('vehicles.mandate.commissionTypes.percentage')}</option>
                <option value="fixed">{t('vehicles.mandate.commissionTypes.fixed')}</option>
                <option value="margin">{t('vehicles.mandate.commissionTypes.margin')}</option>
              </select>
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="mandate-comm-value" className="font-label text-label-md text-navy-900 dark:text-white">
                {values.commission_type === 'percentage'
                  ? t('vehicles.mandate.commissionValuePct')
                  : values.commission_type === 'fixed'
                    ? t('vehicles.mandate.commissionValueFixed')
                    : t('vehicles.mandate.commissionValueMargin')}
              </label>
              <input
                id="mandate-comm-value"
                type="number"
                inputMode="decimal"
                min={0}
                step={values.commission_type === 'percentage' ? '0.5' : '10000'}
                dir="ltr"
                value={values.commission_value}
                onChange={(e) => onChange({ commission_value: e.target.value })}
                placeholder={values.commission_type === 'percentage' ? '4' : '250000'}
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="mandate-marketing-fee" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('vehicles.mandate.marketingFeeLabel')}
              </label>
              <input
                id="mandate-marketing-fee"
                type="number"
                inputMode="numeric"
                min={0}
                dir="ltr"
                value={values.marketing_fee_dzd}
                onChange={(e) => onChange({ marketing_fee_dzd: e.target.value })}
                placeholder="0"
                className={inputClass}
              />
            </div>
          </div>

          {/* Live summary card */}
          {netPrice != null && (
            <div className="flex flex-col gap-sm rounded border border-silver-300/60 bg-white p-md dark:border-navy-800 dark:bg-navy-900">
              <p className="font-label text-label-sm uppercase text-blue-600 dark:text-blue-300">
                {t('vehicles.mandate.summaryTitle')}
              </p>

              <div className="flex flex-col gap-xs font-label text-label-md">
                <div className="flex items-center justify-between gap-sm">
                  <span className="text-graphite-500 dark:text-silver-300">{t('vehicles.mandate.summaryNet')}</span>
                  <span className="font-semibold text-navy-900 tabular-nums dark:text-white">
                    <bdi className="num">{formatNumber(netPrice)}</bdi> {lang === 'ar' ? 'دج' : 'DA'} (
                    <bdi className="num">{formatNumber(toMillions(netPrice))}</bdi> {millionsLabel[lang]})
                  </span>
                </div>

                <div className="flex items-center justify-between gap-sm">
                  <span className="text-graphite-500 dark:text-silver-300">{t('vehicles.mandate.summaryCommission')}</span>
                  <span className="font-semibold text-blue-600 tabular-nums dark:text-blue-300">
                    <bdi className="num">{formatNumber(estimatedCommission)}</bdi> {lang === 'ar' ? 'دج' : 'DA'} (
                    <bdi className="num">{formatNumber(toMillions(estimatedCommission))}</bdi> {millionsLabel[lang]})
                  </span>
                </div>

                {marketingFee > 0 && (
                  <div className="flex items-center justify-between gap-sm">
                    <span className="text-graphite-500 dark:text-silver-300">{t('vehicles.mandate.summaryFee')}</span>
                    <span className="font-semibold text-navy-900 tabular-nums dark:text-white">
                      <bdi className="num">{formatNumber(marketingFee)}</bdi> {lang === 'ar' ? 'دج' : 'DA'}
                    </span>
                  </div>
                )}

                {suggestedPrice != null && (
                  <div className="mt-xs flex flex-wrap items-center justify-between gap-sm border-t border-graphite-100 pt-sm dark:border-navy-800">
                    <div>
                      <span className="block font-label text-label-sm text-graphite-500 dark:text-silver-300">
                        {t('vehicles.mandate.summarySuggested')}
                      </span>
                      <span className="font-price text-price-md text-navy-900 tabular-nums dark:text-white">
                        <bdi className="num">{formatNumber(suggestedPrice)}</bdi> {lang === 'ar' ? 'دج' : 'DA'}{' '}
                        <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">
                          (<bdi className="num">{formatNumber(toMillions(suggestedPrice))}</bdi> {millionsLabel[lang]})
                        </span>
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-11"
                      onClick={() => onApplySuggestedPrice(suggestedPrice)}
                    >
                      {t('vehicles.mandate.applySuggested')}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
