import { useCallback } from 'react'

import { createStoredList } from '@/lib/storedList'

const MAX = 6
const recent = createStoredList('aa13:recently-viewed', MAX)

/** Last 6 vehicles opened, most recent first. */
export function useRecentlyViewed() {
  const ids = recent.useIds()
  const record = useCallback((id: string) => {
    const current = recent.get()
    if (current[0] === id) return
    recent.set([id, ...current.filter((x) => x !== id)])
  }, [])
  return { ids, record }
}
