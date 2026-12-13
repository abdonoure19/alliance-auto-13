import type { CommissionType, MandateStatus, OwnershipType, VehicleStatus } from '../types/database.ts'

/**
 * Pure consignment commission calculator matching `public.compute_consignment_commission` 1:1.
 * - `percentage`: `round(salePrice * commissionValue / 100)`
 * - `fixed`: `round(commissionValue)`
 * - `margin`: `max(0, salePrice - sellerNetPrice)`
 */
export function computeConsignmentCommission(
  salePriceDzd: number | null | undefined,
  sellerNetPriceDzd: number | null | undefined,
  commissionType: CommissionType | null | undefined,
  commissionValue: number | null | undefined,
): number {
  const sale = Math.max(0, Math.round(salePriceDzd ?? 0))
  const net = Math.max(0, Math.round(sellerNetPriceDzd ?? 0))
  const val = Math.max(0, Number.isFinite(commissionValue) ? Number(commissionValue) : 0)

  if (commissionType === 'percentage') {
    return Math.max(0, Math.round((sale * val) / 100))
  }
  if (commissionType === 'fixed') {
    return Math.max(0, Math.round(val))
  }
  if (commissionType === 'margin') {
    return Math.max(0, sale - net)
  }
  return 0
}

/**
 * Pure floor / suggested public price calculator matching `public.compute_consignment_floor_price` 1:1.
 * Floor price = seller net price + minimum estimated commission + marketing fee.
 */
export function computeConsignmentFloorPrice(
  sellerNetPriceDzd: number | null | undefined,
  commissionType: CommissionType | null | undefined,
  commissionValue: number | null | undefined,
  marketingFeeDzd: number | null | undefined = 0,
): number | null {
  if (sellerNetPriceDzd == null || !Number.isFinite(sellerNetPriceDzd) || sellerNetPriceDzd < 0) {
    return null
  }
  const net = Math.round(sellerNetPriceDzd)
  const val = Math.max(0, Number.isFinite(commissionValue) ? Number(commissionValue) : 0)
  const fee = Math.max(0, Math.round(marketingFeeDzd ?? 0))

  if (commissionType === 'percentage') {
    return net + Math.max(0, Math.round((net * val) / 100)) + fee
  }
  if (commissionType === 'fixed' || commissionType === 'margin') {
    return net + Math.max(0, Math.round(val)) + fee
  }
  return net + fee
}

/**
 * Computes the live estimated commission in the Step 4 wizard before sale:
 * - If a public price is entered in `margin` mode, reflects `max(0, publicPrice - net)` (or target `commissionValue` if publicPrice isn't set yet).
 * - In `percentage` mode, reflects `round((publicPrice || suggestedPrice) * pct / 100)` when a public price exists, else `round(net * pct / 100)`.
 * - In `fixed` mode, reflects `round(commissionValue)`.
 */
export function estimateWizardCommission(params: {
  sellerNetPriceDzd: number | null
  publicPriceDzd: number | null
  commissionType: CommissionType | null
  commissionValue: number | null
}): number {
  const { sellerNetPriceDzd, publicPriceDzd, commissionType, commissionValue } = params
  const net = Math.max(0, Math.round(sellerNetPriceDzd ?? 0))
  const val = Math.max(0, Number.isFinite(commissionValue) ? Number(commissionValue) : 0)

  if (commissionType === 'fixed') {
    return Math.round(val)
  }
  if (commissionType === 'percentage') {
    const basis = publicPriceDzd != null && publicPriceDzd > 0 ? publicPriceDzd : net
    return Math.max(0, Math.round((basis * val) / 100))
  }
  if (commissionType === 'margin') {
    if (publicPriceDzd != null && publicPriceDzd > 0) {
      return Math.max(0, Math.round(publicPriceDzd) - net)
    }
    return Math.round(val)
  }
  return 0
}

/** Net amount to transfer back to the seller once sold (`salePrice - commissionEarned`). */
export function computeSellerPayoutDzd(salePriceDzd: number | null | undefined, commissionEarnedDzd: number | null | undefined): number {
  const sale = Math.max(0, Math.round(salePriceDzd ?? 0))
  const comm = Math.max(0, Math.round(commissionEarnedDzd ?? 0))
  return Math.max(0, sale - comm)
}

export function isConsignmentUnsettled(v: {
  ownership_type?: OwnershipType | null
  status: VehicleStatus
  seller_settled_at?: string | null
  mandate_status?: MandateStatus | null
}): boolean {
  return (
    v.ownership_type === 'consignment' &&
    v.status === 'sold' &&
    v.seller_settled_at == null &&
    v.mandate_status !== 'settled'
  )
}

export function isMandateExpired(
  v: {
    ownership_type?: OwnershipType | null
    status: VehicleStatus
    mandate_status?: MandateStatus | null
    mandate_expires_at?: string | null
  },
  nowMs = Date.now(),
): boolean {
  if (v.ownership_type !== 'consignment' || v.status === 'sold' || v.status === 'archived') return false
  if (v.mandate_status === 'expired') return true
  if (!v.mandate_expires_at) return false
  return new Date(v.mandate_expires_at).getTime() < nowMs
}
