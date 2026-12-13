import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

/** Central query keys — invalidate by prefix (e.g. ['vehicles']). */
export const queryKeys = {
  siteSettings: ['site-settings'] as const,
  wilayas: ['wilayas'] as const,
  brands: ['brands'] as const,
  publicVehicles: (params?: unknown) => ['vehicles', 'public', params ?? {}] as const,
  catalogue: ['vehicles', 'catalogue'] as const,
  vehicle: (slug: string) => ['vehicles', 'detail', slug] as const,
  vehicleByReference: (reference: string) => ['vehicles', 'by-reference', reference] as const,
  heroBanner: ['content', 'hero-banner'] as const,
  social: ['content', 'social'] as const,
  testimonials: ['content', 'testimonials'] as const,
}
