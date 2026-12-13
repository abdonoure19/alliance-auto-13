import { useEffect } from 'react'
import { Navigate, useLocation, useParams, useSearchParams } from 'react-router'

import { useLang } from '@/hooks/useLang'
import { useSlugByReference } from '@/hooks/useVehicles'
import { localizePath, readStoredLang } from '@/i18n/locale'
import { track } from '@/lib/analytics'
import { captureAttribution, readAttribution } from '@/lib/attribution'

import NotFoundPage from './NotFoundPage'

const REFERENCE = /^AA13-\d{4,}$/

/**
 * /v/:reference?src=tiktok — short link for bios and videos. Stores src + UTM for the session,
 * then opens the vehicle page in the remembered language (/ar if Arabic was chosen before).
 * Unknown or non-public reference → 404. (Social previews: share-preview function, phase 11.)
 */
export default function ShortLinkPage() {
  const { reference = '' } = useParams()
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const urlLang = useLang()
  const ref = reference.toUpperCase()
  const valid = REFERENCE.test(ref)
  const { data: slug, isPending } = useSlugByReference(ref, valid)

  useEffect(() => {
    captureAttribution(params, pathname)
    if (readAttribution().source === 'tiktok') track('tiktok_link_open', { props: { reference: ref } })
  }, [params, pathname, ref])

  if (!valid) return <NotFoundPage />
  if (isPending) return <div className="min-h-[60dvh]" aria-busy="true" />
  if (!slug) return <NotFoundPage />
  const lang = urlLang === 'ar' ? 'ar' : (readStoredLang() ?? 'fr')
  return <Navigate to={localizePath(`/vehicules/${slug}`, lang)} replace />
}
