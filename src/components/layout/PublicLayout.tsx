import { useEffect, useRef, useState } from 'react'
import { Outlet, ScrollRestoration, useLocation, useMatches, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'

import { Toaster } from '@/components/ui/sonner'
import i18n, { applyLanguage } from '@/i18n'
import { langFromPath, localizePath, readStoredLang, storeLang, stripLangPrefix } from '@/i18n/locale'
import { track } from '@/lib/analytics'
import { captureAttribution } from '@/lib/attribution'
import { cn } from '@/lib/utils'

import { DemoBanner } from './DemoBanner'
import { MobileBottomBar } from './MobileBottomBar'
import { PublicFooter } from './PublicFooter'
import { PublicHeader } from './PublicHeader'

export interface PublicRouteHandle {
  /** Vehicle page: the StickyContactBar replaces the bottom bar (phase 2) */
  hideBottomBar?: boolean
}

const REDIRECT_FLAG = 'aa13:lang-redirect-done'

/**
 * Public shell for / (fr) and /ar (ar, RTL). The language comes from the URL; this layout
 * loads Arabic resources + font, sets <html lang dir>, and remembers the choice.
 */
export function PublicLayout() {
  const { t } = useTranslation()
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  const lang = langFromPath(pathname)
  const [ready, setReady] = useState(lang === 'fr' || i18n.hasResourceBundle('ar', 'common'))
  const matches = useMatches()
  const hideBottomBar = matches.some((m) => (m.handle as PublicRouteHandle | undefined)?.hideBottomBar)
  const isHome = stripLangPrefix(pathname) === '/'
  // /v/:reference is language-neutral: it must not overwrite the remembered language it reads.
  const isShortLink = stripLangPrefix(pathname).startsWith('/v/')

  // First visit of the session on a French URL while Arabic was chosen before → same page in Arabic.
  const redirectChecked = useRef(false)
  useEffect(() => {
    if (redirectChecked.current) return
    redirectChecked.current = true
    captureAttribution(new URLSearchParams(search), pathname)
    try {
      if (sessionStorage.getItem(REDIRECT_FLAG)) return
      sessionStorage.setItem(REDIRECT_FLAG, '1')
    } catch {
      return
    }
    if (lang === 'fr' && readStoredLang() === 'ar') {
      navigate(localizePath(pathname, 'ar') + search + hash, { replace: true })
    }
  }, [lang, pathname, search, hash, navigate])

  // page_view on every route change (after the attribution capture above)
  useEffect(() => track('page_view'), [pathname])

  useEffect(() => {
    let alive = true
    void applyLanguage(lang).then(() => alive && setReady(true))
    if (!isShortLink) storeLang(lang)
    return () => {
      alive = false
    }
  }, [lang, isShortLink])

  return (
    <div
      className={cn(
        'flex min-h-dvh flex-col bg-background',
        // room for the fixed 64px mobile bar (bottom bar, or StickyContactBar on vehicle pages)
        'pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0',
      )}
    >
      <a
        href="#main"
        className="sr-only z-50 rounded-sm bg-blue-600 px-base py-sm text-white focus:not-sr-only focus:fixed focus:start-base focus:top-base"
      >
        {t('nav.skipToContent')}
      </a>
      <PublicHeader />
      <main
        id="main"
        className={cn('flex flex-1 flex-col pt-14', isHome ? 'lg:pt-0' : 'lg:pt-[72px]')}
      >
        {!isHome && <DemoBanner />}
        {ready ? <Outlet /> : <div className="min-h-[60dvh]" aria-busy="true" />}
      </main>
      <PublicFooter />
      {!hideBottomBar && <MobileBottomBar />}
      <Toaster />
      <ScrollRestoration />
    </div>
  )
}
