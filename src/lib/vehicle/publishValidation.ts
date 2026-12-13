import type { CommissionType, OwnershipType } from '../../types/database.ts'

export type WizardStepNumber = 1 | 2 | 3 | 4 | 5 | 6

export interface PublishValidationInput {
  images: ReadonlyArray<{ is_cover: boolean }>
  brand_id: string | null | undefined
  model_id: string | null | undefined
  year: number | null | undefined
  condition: 'new' | 'used' | null | undefined
  mileage_km: number | null | undefined
  fuel: string | null | undefined
  transmission: string | null | undefined
  price_type: 'fixed' | 'negotiable' | 'on_request' | null | undefined
  price_dzd: number | null | undefined
  ownership_type?: OwnershipType | null | undefined
  seller_customer_id?: string | null | undefined
  seller_net_price_dzd?: number | null | undefined
  commission_type?: CommissionType | null | undefined
}

export interface PublishValidationError {
  field:
    | 'photos'
    | 'cover'
    | 'brand'
    | 'model'
    | 'condition'
    | 'year'
    | 'mileage'
    | 'fuel'
    | 'transmission'
    | 'price'
    | 'seller'
    | 'seller_net_price'
    | 'commission_type'
  step: WizardStepNumber
  messageKey: string
}

export const MIN_PUBLISH_PHOTOS = 4

/**
 * Criterion 5: Strict publication check matching `vehicle_before_write()` in SQL.
 * Every missing requirement points to the exact wizard step (1..6).
 */
export function validateVehicleForPublish(input: PublishValidationInput): {
  valid: boolean
  errors: PublishValidationError[]
} {
  const errors: PublishValidationError[] = []

  // Step 1 — Photos
  if (input.images.length < MIN_PUBLISH_PHOTOS) {
    errors.push({ field: 'photos', step: 1, messageKey: 'vehicles.validation.photos' })
  }
  if (!input.images.some((img) => img.is_cover)) {
    errors.push({ field: 'cover', step: 1, messageKey: 'vehicles.validation.cover' })
  }

  // Step 2 — Brand & Model
  if (!input.brand_id) {
    errors.push({ field: 'brand', step: 2, messageKey: 'vehicles.validation.brand' })
  }
  if (!input.model_id) {
    errors.push({ field: 'model', step: 2, messageKey: 'vehicles.validation.model' })
  }

  // Step 3 — Key specs
  if (!input.condition) {
    errors.push({ field: 'condition', step: 3, messageKey: 'vehicles.validation.condition' })
  }
  if (input.year == null || Number.isNaN(input.year) || input.year < 1950 || input.year > 2100) {
    errors.push({ field: 'year', step: 3, messageKey: 'vehicles.validation.year' })
  }
  if (input.condition === 'used' && (input.mileage_km == null || Number.isNaN(input.mileage_km) || input.mileage_km < 0)) {
    errors.push({ field: 'mileage', step: 3, messageKey: 'vehicles.validation.mileage' })
  }
  if (!input.fuel) {
    errors.push({ field: 'fuel', step: 3, messageKey: 'vehicles.validation.fuel' })
  }
  if (!input.transmission) {
    errors.push({ field: 'transmission', step: 3, messageKey: 'vehicles.validation.transmission' })
  }

  // Step 4 — Price & Mandate
  if (input.price_type !== 'on_request' && (input.price_dzd == null || Number.isNaN(input.price_dzd) || input.price_dzd < 0)) {
    errors.push({ field: 'price', step: 4, messageKey: 'vehicles.validation.price' })
  }
  if (input.ownership_type === 'consignment') {
    if (!input.seller_customer_id) {
      errors.push({ field: 'seller', step: 4, messageKey: 'vehicles.validation.seller' })
    }
    if (
      input.seller_net_price_dzd == null ||
      Number.isNaN(input.seller_net_price_dzd) ||
      input.seller_net_price_dzd <= 0
    ) {
      errors.push({ field: 'seller_net_price', step: 4, messageKey: 'vehicles.validation.sellerNetPrice' })
    }
    if (!input.commission_type) {
      errors.push({ field: 'commission_type', step: 4, messageKey: 'vehicles.validation.commissionType' })
    }
  }

  return { valid: errors.length === 0, errors }
}
