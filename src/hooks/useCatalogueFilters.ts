import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'

import { type Filters, type LockedFilters, parseFilters, serializeFilters } from '@/lib/catalogue/filters'

/**
 * Filters, sort and "pages shown" live in the query string: reload, share and Back restore the
 * exact state. Filter edits replace the history entry (Back leaves the catalogue instead of
 * replaying every tap); any change other than `pages` resets pagination to 1.
 */
export function useCatalogueFilters(locked: LockedFilters = {}) {
  const [params, setParams] = useSearchParams()
  const key = params.toString()
  const lockedKey = JSON.stringify(locked)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const filters = useMemo(() => parseFilters(new URLSearchParams(key), locked), [key, lockedKey])

  const setFilters = useCallback(
    (next: Filters | ((prev: Filters) => Filters)) => {
      setParams(
        (prevParams) => {
          const prev = parseFilters(prevParams, locked)
          const value = typeof next === 'function' ? next(prev) : next
          const resetPages = JSON.stringify({ ...value, pages: 0 }) !== JSON.stringify({ ...prev, pages: 0 })
          return serializeFilters(resetPages ? { ...value, pages: 1 } : value, locked)
        },
        { replace: true, preventScrollReset: true },
      )
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setParams, lockedKey],
  )

  return { filters, setFilters }
}
