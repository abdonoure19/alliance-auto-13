import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** False until .env.local holds VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. */
export const isSupabaseConfigured = Boolean(url && anonKey)

if (!isSupabaseConfigured && import.meta.env.DEV) {
  console.warn('[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY absents : données vides (voir .env.example).')
}

/**
 * Browser client: public anon key + the signed-in user's session only.
 * Never a service-role key. `null` while the project is not configured — every
 * data helper handles that case and returns empty data instead of crashing.
 */
export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(url!, anonKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null

/** Public URL of a file in a public bucket, or an app-relative path (demo assets). */
export function mediaUrl(path: string | null | undefined, bucket: 'vehicle-media' | 'site-media' = 'vehicle-media') {
  if (!path) return null
  if (path.startsWith('/') || /^(https?:\/\/|data:image\/|blob:)/i.test(path)) return path
  if (!url) return null
  return `${url}/storage/v1/object/public/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`
}
