import type { Lang } from '@/types/database'

/** Languages shown in the switch. `en` exists as empty namespaces but is not offered. */
export const LANGS: readonly Lang[] = ['fr', 'ar'] as const
export const DEFAULT_LANG: Lang = 'fr'
const STORAGE_KEY = 'aa13:lang'

export const dirOf = (lang: Lang) => (lang === 'ar' ? 'rtl' : 'ltr')

/** Language of a public path: /ar and /ar/... are Arabic, everything else French. */
export function langFromPath(pathname: string): Lang {
  return pathname === '/ar' || pathname.startsWith('/ar/') ? 'ar' : 'fr'
}

/** Path without the /ar prefix ("/ar/vehicules/x" → "/vehicules/x", "/ar" → "/"). */
export function stripLangPrefix(pathname: string): string {
  if (pathname === '/ar') return '/'
  return pathname.startsWith('/ar/') ? pathname.slice(3) : pathname
}

/** Same page in another language ("/vehicules/x" ↔ "/ar/vehicules/x"). */
export function localizePath(pathname: string, lang: Lang): string {
  const base = stripLangPrefix(pathname)
  if (lang === 'fr') return base
  return base === '/' ? '/ar' : `/ar${base}`
}

export function readStoredLang(): Lang | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY)
    return v === 'fr' || v === 'ar' ? v : null
  } catch {
    return null
  }
}

export function storeLang(lang: Lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    /* private mode: ignore */
  }
}
