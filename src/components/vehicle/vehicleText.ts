import type { CatalogueVehicle } from '@/lib/data/types'

/** "Corolla Dynamic 1.8 Hybrid" */
export const modelLine = (v: Pick<CatalogueVehicle, 'model_name' | 'version'>) =>
  [v.model_name, v.version].filter(Boolean).join(' ')

/** "Toyota Corolla Dynamic 1.8 Hybrid 2021" */
export const vehicleTitle = (v: Pick<CatalogueVehicle, 'brand_name' | 'model_name' | 'version' | 'year'>) =>
  [v.brand_name, v.model_name, v.version, v.year].filter(Boolean).join(' ')
