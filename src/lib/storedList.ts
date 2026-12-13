import { useSyncExternalStore } from 'react'

/**
 * A list of ids persisted in localStorage (try/catch: private mode, quota, disabled storage
 * all degrade to memory-only), shared by every component and synced across tabs.
 */
export function createStoredList(key: string, max = Infinity) {
  const listeners = new Set<() => void>()

  const read = (): string[] => {
    try {
      const raw = window.localStorage.getItem(key)
      const parsed: unknown = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, max) : []
    } catch {
      return []
    }
  }

  let cache: string[] = typeof window === 'undefined' ? [] : read()

  const write = (ids: string[]) => {
    cache = ids.slice(0, max)
    try {
      window.localStorage.setItem(key, JSON.stringify(cache))
    } catch {
      /* keep in memory only */
    }
    listeners.forEach((l) => l())
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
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

  const empty: string[] = []
  return {
    get: () => cache,
    set: write,
    useIds: () => useSyncExternalStore(subscribe, () => cache, () => empty),
  }
}
