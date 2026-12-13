import type { Lang, PriceType } from '@/types/database'

const NBSP = ' '

/** 7850000 → "7 850 000" (non-breaking spaces, Western digits in both languages). */
export function formatNumber(value: number): string {
  const [int, dec] = Math.abs(value).toString().split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)
  return (value < 0 ? '-' : '') + grouped + (dec ? `,${dec}` : '')
}

/**
 * Algerian "millions" reading: price_dzd / 10 000 (millions of centimes).
 * 7 850 000 DA → 785 ; 3 455 000 DA → 345,5 (one decimal at most).
 */
export function toMillions(priceDzd: number): number {
  return Math.round(priceDzd / 1000) / 10
}

export const currencyLabel: Record<Lang, string> = { fr: 'DA', ar: 'دج' }
export const millionsLabel: Record<Lang, string> = { fr: 'millions', ar: 'مليون' }

export interface PriceParts {
  onRequest: boolean
  amount: string | null
  currency: string
  millions: string | null
  millionsUnit: string
}

export function priceParts(priceDzd: number | null | undefined, priceType: PriceType, lang: Lang): PriceParts {
  const onRequest = priceType === 'on_request' || priceDzd == null
  return {
    onRequest,
    amount: onRequest ? null : formatNumber(priceDzd!),
    currency: currencyLabel[lang],
    millions: onRequest ? null : formatNumber(toMillions(priceDzd!)),
    millionsUnit: millionsLabel[lang],
  }
}

/** Plain text, e.g. for WhatsApp / Telegram: "7 850 000 DA (785 millions)" */
export function formatPriceText(priceDzd: number | null, priceType: PriceType, lang: Lang, onRequestLabel: string) {
  const p = priceParts(priceDzd, priceType, lang)
  if (p.onRequest) return onRequestLabel
  return `${p.amount} ${p.currency} (${p.millions} ${p.millionsUnit})`
}
