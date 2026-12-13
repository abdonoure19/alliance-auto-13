import { useCallback } from 'react'

import { createStoredList } from '@/lib/storedList'

const favorites = createStoredList('aa13:favorites', 100)

/** Favourite vehicle ids (no account needed). The mobile bottom bar badge reads the same store. */
export function useFavorites() {
  const ids = favorites.useIds()
  const toggle = useCallback((id: string) => {
    const current = favorites.get()
    favorites.set(current.includes(id) ? current.filter((x) => x !== id) : [id, ...current])
  }, [])
  const has = useCallback((id: string) => ids.includes(id), [ids])
  return { ids, count: ids.length, toggle, has }
}
