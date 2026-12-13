import { useQuery } from '@tanstack/react-query'

import { fetchCatalogue, fetchSlugByReference, fetchVehicleBySlug } from '@/lib/data/vehicles'
import { queryKeys } from '@/lib/query'

/** Whole public catalogue (vehicles + brands + models), cached: filters/sorts run client-side. */
export function useCatalogue() {
  return useQuery({ queryKey: queryKeys.catalogue, queryFn: fetchCatalogue })
}

export function useVehicleDetail(slug: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicle(slug ?? ''),
    queryFn: () => fetchVehicleBySlug(slug!),
    enabled: !!slug,
  })
}

export function useSlugByReference(reference: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.vehicleByReference(reference),
    queryFn: () => fetchSlugByReference(reference),
    enabled,
  })
}
