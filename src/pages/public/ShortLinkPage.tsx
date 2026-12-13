import { useQuery } from '@tanstack/react-query'
import { Navigate, useParams, useSearchParams } from 'react-router'

import { useLocalePath } from '@/hooks/useLang'
import { supabase } from '@/lib/supabase'

import NotFoundPage from './NotFoundPage'

const SRC_KEY = 'aa13:src'

/**
 * /v/:reference?src=tiktok — short link shared on TikTok/Instagram.
 * Stores the traffic source for the session, then opens the vehicle page.
 * (Social previews come from the share-preview Edge Function in phase 11.)
 */
export default function ShortLinkPage() {
  const { reference = '' } = useParams()
  const [params] = useSearchParams()
  const lp = useLocalePath()
  const src = params.get('src')
  if (src) {
    try {
      sessionStorage.setItem(SRC_KEY, src.slice(0, 32))
    } catch {
      /* ignore */
    }
  }

  const ref = reference.toUpperCase()
  const { data, isPending } = useQuery({
    queryKey: ['vehicles', 'by-reference', ref],
    enabled: /^AA13-\d{4,}$/.test(ref),
    queryFn: async () => {
      if (!supabase) return null
      const { data, error } = await supabase.from('public_vehicles').select('slug').eq('reference', ref).maybeSingle()
      if (error) throw error
      return data
    },
  })

  if (!/^AA13-\d{4,}$/.test(ref)) return <NotFoundPage />
  if (isPending) return <div className="min-h-[60dvh]" aria-busy="true" />
  if (!data?.slug) return <NotFoundPage />
  return <Navigate to={lp(`/vehicules/${data.slug}`)} replace />
}
