import { useTranslation } from 'react-i18next'

import { priceParts } from '@/lib/price'
import { cn } from '@/lib/utils'
import type { Lang, PriceType } from '@/types/database'

interface PriceDisplayProps {
  priceDzd: number | null | undefined
  priceType: PriceType
  size?: 'md' | 'lg'
  /** Show "Négociable" / "Prix ferme" under the price */
  showType?: boolean
  className?: string
}

/**
 * "7 850 000 DA" + grey "785 millions" (fr) · "7 850 000 دج" + "785 مليون" (ar),
 * or "Prix sur demande". Numbers are bidi-isolated (.num) so they never reorder in RTL.
 */
export function PriceDisplay({ priceDzd, priceType, size = 'md', showType = false, className }: PriceDisplayProps) {
  const { t, i18n } = useTranslation()
  const lang = (i18n.language === 'ar' ? 'ar' : 'fr') as Lang
  const p = priceParts(priceDzd, priceType, lang)

  return (
    <div className={cn('flex flex-col', className)}>
      {p.onRequest ? (
        <p className={cn('font-price text-navy-900 dark:text-white', size === 'lg' ? 'text-price-md md:text-price-lg' : 'text-price-md')}>
          {t('price.onRequest')}
        </p>
      ) : (
        <>
          <p
            className={cn('font-price text-navy-900 dark:text-white', size === 'lg' ? 'text-price-md md:text-price-lg' : 'text-price-md')}
          >
            <span className="num">{p.amount}</span> {p.currency}
          </p>
          <p className="font-label text-label-sm text-graphite-500 dark:text-silver-300">
            <span className="num">{p.millions}</span> {p.millionsUnit}
          </p>
        </>
      )}
      {showType && !p.onRequest && (
        <p className="mt-xs font-label text-label-md text-graphite-700 dark:text-silver-300">
          {priceType === 'negotiable' ? t('price.negotiablePrice') : t('price.fixed')}
        </p>
      )}
    </div>
  )
}
