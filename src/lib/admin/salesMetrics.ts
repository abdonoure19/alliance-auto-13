export interface LeadSaleLike {
  status: string
  final_price_dzd: number | null
}

/**
 * Criterion 14: "Ventes déclarées" aggregates ONLY converted leads with a
 * declared final_price_dzd. Inquiries / new / negotiating / reserved / lost
 * leads are never counted as sales or revenue.
 */
export function computeDeclaredSalesDzd(leads: readonly LeadSaleLike[]): { totalDzd: number; count: number } {
  let totalDzd = 0
  let count = 0
  for (const lead of leads) {
    if (lead.status === 'converted' && typeof lead.final_price_dzd === 'number' && lead.final_price_dzd >= 0) {
      totalDzd += lead.final_price_dzd
      count += 1
    }
  }
  return { totalDzd, count }
}
