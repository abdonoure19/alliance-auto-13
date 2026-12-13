import { useCallback } from 'react'
import { useLocation } from 'react-router'

import { langFromPath, localizePath } from '@/i18n/locale'
import type { Lang } from '@/types/database'

/** Current public language, derived from the URL (/ar prefix = Arabic). */
export function useLang(): Lang {
  return langFromPath(useLocation().pathname)
}

/** Builds links in the current language: lp('/vehicules') → '/ar/vehicules' on Arabic pages. */
export function useLocalePath() {
  const lang = useLang()
  return useCallback(
    (path: string) => {
      const [p, query = ''] = path.split('?')
      return localizePath(p, lang) + (query ? `?${query}` : '')
    },
    [lang],
  )
}

export function pick<T extends Record<string, unknown>>(row: T, field: string, lang: Lang): string | null {
  const ar = row[`${field}_ar`] as string | null | undefined
  const fr = row[`${field}_fr`] as string | null | undefined
  return (lang === 'ar' && ar) || fr || null
}
