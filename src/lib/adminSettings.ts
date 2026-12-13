import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Lang, OpeningHours, ProfileRow, SiteSettingsRow, Socials, StaffRole } from '@/types/database'

export interface OwnerSettingsInput {
  business_name: string
  logo_path: string | null
  phone: string | null
  whatsapp: string | null
  email: string | null
  address_fr: string | null
  address_ar: string | null
  wilaya_code: string | null
  map_url: string | null
  socials: Socials
  hours: OpeningHours
  default_language: Lang
  demo_mode: boolean
  financing_note_enabled: boolean
}

const useDevStore = import.meta.env.DEV && !isSupabaseConfigured
const devStore = () => import('@/lib/dev/adminPhase8Store')

export async function fetchAdminSiteSettings(): Promise<SiteSettingsRow | null> {
  if (useDevStore) return (await devStore()).devGetSettingsSnapshot()
  if (!supabase) return null
  const { data, error } = await supabase.from('site_settings').select('*').eq('id', 1).maybeSingle()
  if (error) throw error
  return data
}

export async function updateOwnerSiteSettings(role: StaffRole, input: OwnerSettingsInput): Promise<SiteSettingsRow> {
  if (useDevStore) return (await devStore()).devUpdateOwnerSettings(role, input)
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase.from('site_settings').update(input).eq('id', 1).select('*').single()
  if (error) throw error
  return data
}

export async function purgeDemoData(role: StaffRole): Promise<{ vehicles_deleted: number; social_deleted: number; total_deleted: number }> {
  if (useDevStore) return (await devStore()).devPurgeDemoData(role)
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase.rpc('admin_purge_demo_data')
  if (error) throw error
  return data as unknown as { vehicles_deleted: number; social_deleted: number; total_deleted: number }
}

export async function fetchTeamProfiles(): Promise<ProfileRow[]> {
  if (useDevStore) return (await devStore()).devListProfiles()
  if (!supabase) return []
  const { data, error } = await supabase.from('profiles').select('*').order('created_at')
  if (error) throw error
  return data ?? []
}

export async function inviteStaffMember(
  actorRole: StaffRole,
  input: { email: string; full_name: string; phone: string | null; role: StaffRole; language: Lang },
): Promise<void> {
  if (useDevStore) {
    await (await devStore()).devInviteProfile(actorRole, input)
    return
  }
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase.functions.invoke<{ ok?: boolean; error?: string }>('invite-user', { body: input })
  if (error || !data?.ok) throw new Error(data?.error ?? error?.message ?? 'invite_failed')
}

export async function updateStaffMemberRole(
  actorRole: StaffRole,
  actorId: string,
  targetId: string,
  patch: { role?: StaffRole; is_active?: boolean },
): Promise<void> {
  if (useDevStore) return (await devStore()).devSetProfileRole(actorRole, actorId, targetId, patch)
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase.functions.invoke<{ ok?: boolean; error?: string }>('set-role', {
    body: { user_id: targetId, ...patch },
  })
  if (error || !data?.ok) throw new Error(data?.error ?? error?.message ?? 'set_role_failed')
}

export async function updateOwnNotificationPrefs(userId: string, prefs: Record<string, string[]>): Promise<void> {
  if (useDevStore) return (await devStore()).devUpdateNotificationPrefs(userId, prefs)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('profiles').update({ notification_prefs: prefs }).eq('id', userId)
  if (error) throw error
}

export interface TelegramLinkItem {
  id: string
  user_id: string
  full_name: string | null
  role: StaffRole
  telegram_user_id: number
  linked_at: string
}

export interface TelegramCodeResult {
  code: string
  expires_at: string
}

export async function fetchTelegramLinks(role: StaffRole, userId: string): Promise<TelegramLinkItem[]> {
  if (role === 'content') return []
  if (useDevStore) return (await devStore()).devListTelegramLinks(role, userId)
  if (!supabase) return []
  const { data, error } = await supabase.rpc('admin_list_telegram_links')
  if (error) throw error
  return (Array.isArray(data) ? data : []) as unknown as TelegramLinkItem[]
}

export async function generateTelegramLinkCode(role: StaffRole, userId: string): Promise<TelegramCodeResult> {
  if (role === 'content') throw new Error('forbidden')
  if (useDevStore) return (await devStore()).devGenerateTelegramCode(role, userId)
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase.rpc('admin_generate_telegram_code')
  if (error) throw error
  return data as unknown as TelegramCodeResult
}

export async function revokeTelegramLink(role: StaffRole, userId: string, linkId: string): Promise<void> {
  if (role === 'content') throw new Error('forbidden')
  if (useDevStore) return (await devStore()).devRevokeTelegramLink(role, userId, linkId)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.rpc('admin_revoke_telegram_link', { p_link_id: linkId })
  if (error) throw error
}
