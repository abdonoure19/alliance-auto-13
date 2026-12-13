import { useQuery } from '@tanstack/react-query'

import { fetchHeroBanner, fetchSocialContent, fetchTestimonials } from '@/lib/data/content'
import { fetchWilayas } from '@/lib/data/reference'
import { queryKeys } from '@/lib/query'

export const useHeroBanner = () => useQuery({ queryKey: queryKeys.heroBanner, queryFn: fetchHeroBanner })
export const useSocialContent = () => useQuery({ queryKey: queryKeys.social, queryFn: fetchSocialContent })
export const useTestimonials = () => useQuery({ queryKey: queryKeys.testimonials, queryFn: fetchTestimonials })
/** 58 wilayas — reference data, cached for the session */
export const useWilayas = () => useQuery({ queryKey: queryKeys.wilayas, queryFn: fetchWilayas, staleTime: Infinity })
