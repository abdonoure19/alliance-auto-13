import { useCallback, useSyncExternalStore } from 'react'

const KEY = 'aa13:favorites'
const listeners = new Set<() => void>()

function read(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

let cache: string[] = typeof window === 'undefined' ? [] : read()

function write(ids: string[]) {
  cache = ids
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ids))
  } catch {
    /* private mode / quota: keep in memory only */
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = read()
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Favourite vehicle ids, stored in localStorage (no account needed), synced across tabs. */
export function useFavorites() {
  const ids = useSyncExternalStore(subscribe, () => cache, () => [])
  const toggle = useCallback((id: string) => {
    write(cache.includes(id) ? cache.filter((x) => x !== id) : [...cache, id])
  }, [])
  const has = useCallback((id: string) => ids.includes(id), [ids])
  return { ids, count: ids.length, toggle, has }
}
