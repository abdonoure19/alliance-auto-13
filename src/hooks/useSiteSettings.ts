import { useQuery } from '@tanstack/react-query'

import { EMPTY_SETTINGS, fetchPublicSiteSettings } from '@/lib/data/settings'
import { queryKeys } from '@/lib/query'

/** Public settings (contacts, socials, homepage texts). Empty fields mean "hide on the public site". */
export function useSiteSettings() {
  const query = useQuery({
    queryKey: queryKeys.siteSettings,
    queryFn: fetchPublicSiteSettings,
    staleTime: 5 * 60_000,
  })
  return { ...query, settings: query.data ?? EMPTY_SETTINGS }
}
