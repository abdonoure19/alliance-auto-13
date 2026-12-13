import { supabase } from '@/lib/supabase'
import type { PublicSiteSettingsRow } from '@/types/database'

/** Neutral defaults used while Supabase is not configured or the row is missing. Never invented contacts. */
export const EMPTY_SETTINGS: PublicSiteSettingsRow = {
  business_name: 'ALLIANCE AUTO 13',
  logo_path: null,
  phone: null,
  whatsapp: null,
  email: null,
  address_fr: null,
  address_ar: null,
  wilaya_code: null,
  map_url: null,
  hours: {},
  socials: {},
  default_language: 'fr',
  demo_mode: false,
  homepage: {},
  pages: {},
  financing_note_enabled: false,
}

export async function fetchPublicSiteSettings(): Promise<PublicSiteSettingsRow> {
  if (import.meta.env.DEV && !supabase) return (await import('./demo/source')).demoSettings(EMPTY_SETTINGS)
  if (!supabase) return EMPTY_SETTINGS
  const { data, error } = await supabase.from('public_site_settings').select('*').maybeSingle()
  if (error) throw error
  return data ? { ...EMPTY_SETTINGS, ...data } : EMPTY_SETTINGS
}
