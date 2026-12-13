// DEV ONLY — stateful in-memory store for Phase 8 (Content, Analytics & Settings),
// synchronized with the public demo dataset when Supabase is not configured.
// Never bundled in `dist/` (loaded dynamically only under `import.meta.env.DEV && !isSupabaseConfigured`).
import type { AnalyticsReport } from '@/lib/adminAnalytics'
import type { BannerInput, SocialInput, TestimonialInput } from '@/lib/adminContent'
import type { OwnerSettingsInput, TelegramCodeResult, TelegramLinkItem } from '@/lib/adminSettings'
import { normalizeDzPhone } from '@/lib/phone'
import type {
  BannerRow,
  HomepageSettings,
  Lang,
  OwnershipFilter,
  PagesSettings,
  ProfileRow,
  SiteSettingsRow,
  SocialContentRow,
  StaffRole,
  TestimonialRow,
} from '@/types/database'

import { DEMO_HOMEPAGE, DEMO_SOCIAL } from '../data/demo/dataset'
import { devPurgeDemoVehicles } from './adminVehiclesStore'

const nowIso = () => new Date().toISOString()

interface Phase8State {
  settings: SiteSettingsRow
  social: SocialContentRow[]
  banners: BannerRow[]
  testimonials: TestimonialRow[]
  profiles: ProfileRow[]
  telegramLinks: TelegramLinkItem[]
}

const initialState = (): Phase8State => {
  const ts = nowIso()
  return {
    settings: {
      id: 1,
      business_name: 'ALLIANCE AUTO 13',
      logo_path: null,
      phone: normalizeDzPhone(import.meta.env.VITE_DEV_PHONE ?? '') ?? null,
      whatsapp: normalizeDzPhone(import.meta.env.VITE_DEV_WHATSAPP ?? '') ?? null,
      email: null,
      address_fr: null,
      address_ar: null,
      wilaya_code: null,
      map_url: null,
      hours: {},
      socials: {},
      default_language: 'fr',
      demo_mode: true,
      homepage: { ...DEMO_HOMEPAGE },
      pages: {},
      financing_note_enabled: false,
      created_at: ts,
      updated_at: ts,
    },
    social: DEMO_SOCIAL.map((s) => ({
      ...s,
      is_published: true,
      created_at: ts,
      updated_at: ts,
    })),
    banners: [],
    testimonials: [],
    profiles: [
      {
        id: '00000000-0000-4000-8000-000000000001',
        full_name: 'Younes B.',
        phone: '+213550000001',
        role: 'owner',
        language: 'fr',
        is_active: true,
        notification_prefs: { new_lead: ['in_app', 'telegram'], follow_up: ['in_app', 'telegram'], daily_summary: ['telegram'] },
        created_at: ts,
        updated_at: ts,
      },
      {
        id: '00000000-0000-4000-8000-000000000002',
        full_name: 'Nadia M.',
        phone: '+213550000002',
        role: 'admin',
        language: 'fr',
        is_active: true,
        notification_prefs: { new_lead: ['in_app', 'telegram'], follow_up: ['in_app'], daily_summary: ['telegram'] },
        created_at: ts,
        updated_at: ts,
      },
      {
        id: '00000000-0000-4000-8000-000000000003',
        full_name: 'Karim S.',
        phone: '+213550000003',
        role: 'sales',
        language: 'fr',
        is_active: true,
        notification_prefs: { new_lead: ['in_app', 'telegram'], follow_up: ['in_app', 'telegram'], daily_summary: [] },
        created_at: ts,
        updated_at: ts,
      },
      {
        id: '00000000-0000-4000-8000-000000000004',
        full_name: 'Lina K.',
        phone: '+213550000004',
        role: 'content',
        language: 'ar',
        is_active: true,
        notification_prefs: { new_lead: [], follow_up: [], daily_summary: [] },
        created_at: ts,
        updated_at: ts,
      },
    ],
    telegramLinks: [
      {
        id: '00000000-0000-4000-8000-000000009001',
        user_id: '00000000-0000-4000-8000-000000000002',
        full_name: 'Nadia M.',
        role: 'admin',
        telegram_user_id: 718293041,
        linked_at: ts,
      },
    ],
  }
}

let state: Phase8State | null = null
const getState = () => (state ??= initialState())

export function devGetSettingsSnapshot(): SiteSettingsRow {
  return structuredClone(getState().settings)
}

export function devListPublicSocial(): SocialContentRow[] {
  const s = getState()
  return s.social
    .filter((item) => item.is_published && (!item.is_demo || s.settings.demo_mode))
    .sort((a, b) => (a.is_featured === b.is_featured ? a.sort_order - b.sort_order : a.is_featured ? -1 : 1))
}

export function devListPublicHeroBanners(): BannerRow[] {
  const now = Date.now()
  return getState()
    .banners.filter((b) => {
      if (!b.is_active || b.placement !== 'hero') return false
      if (b.starts_at && new Date(b.starts_at).getTime() > now) return false
      if (b.ends_at && new Date(b.ends_at).getTime() <= now) return false
      return true
    })
    .sort((a, b) => a.sort_order - b.sort_order)
}

export function devListPublicTestimonials(): TestimonialRow[] {
  return getState()
    .testimonials.filter((t) => t.is_published && t.consent_given)
    .sort((a, b) => a.sort_order - b.sort_order)
}

export async function devListSocialAdmin(): Promise<SocialContentRow[]> {
  return [...getState().social].sort((a, b) => a.sort_order - b.sort_order)
}

export async function devSaveSocial(id: string | null, input: SocialInput): Promise<SocialContentRow> {
  const s = getState()
  const ts = nowIso()
  if (!id) {
    const row: SocialContentRow = {
      id: crypto.randomUUID(),
      platform: input.platform,
      url: input.url,
      thumbnail_path: input.thumbnail_path ?? null,
      title: input.title ?? null,
      vehicle_id: input.vehicle_id ?? null,
      is_featured: input.is_featured,
      is_published: input.is_published,
      sort_order: input.sort_order,
      is_demo: false,
      created_at: ts,
      updated_at: ts,
    }
    s.social.push(row)
    return row
  }
  const idx = s.social.findIndex((x) => x.id === id)
  if (idx < 0) throw new Error('not_found')
  s.social[idx] = { ...s.social[idx], ...input, updated_at: ts }
  return s.social[idx]
}

export async function devDeleteSocial(id: string): Promise<void> {
  const s = getState()
  s.social = s.social.filter((x) => x.id !== id)
}

export async function devListBannersAdmin(): Promise<BannerRow[]> {
  return [...getState().banners].sort((a, b) => a.sort_order - b.sort_order)
}

export async function devSaveBanner(id: string | null, input: BannerInput): Promise<BannerRow> {
  const s = getState()
  const ts = nowIso()
  if (!id) {
    const row: BannerRow = {
      id: crypto.randomUUID(),
      title_fr: input.title_fr ?? null,
      title_ar: input.title_ar ?? null,
      image_path: input.image_path,
      link: input.link ?? null,
      placement: input.placement,
      starts_at: input.starts_at ?? null,
      ends_at: input.ends_at ?? null,
      is_active: input.is_active,
      sort_order: input.sort_order,
      created_at: ts,
      updated_at: ts,
    }
    s.banners.push(row)
    return row
  }
  const idx = s.banners.findIndex((x) => x.id === id)
  if (idx < 0) throw new Error('not_found')
  s.banners[idx] = { ...s.banners[idx], ...input, updated_at: ts }
  return s.banners[idx]
}

export async function devDeleteBanner(id: string): Promise<void> {
  const s = getState()
  s.banners = s.banners.filter((x) => x.id !== id)
}

export async function devListTestimonialsAdmin(): Promise<TestimonialRow[]> {
  return [...getState().testimonials].sort((a, b) => a.sort_order - b.sort_order)
}

export async function devSaveTestimonial(id: string | null, input: TestimonialInput): Promise<TestimonialRow> {
  if (input.is_published && !input.consent_given) {
    throw new Error('testimonials_consent_to_publish')
  }
  const s = getState()
  const ts = nowIso()
  if (!id) {
    const row: TestimonialRow = {
      id: crypto.randomUUID(),
      author_name: input.author_name,
      city: input.city ?? null,
      rating: input.rating ?? null,
      body_fr: input.body_fr ?? null,
      body_ar: input.body_ar ?? null,
      vehicle_id: input.vehicle_id ?? null,
      is_published: input.is_published,
      consent_given: input.consent_given,
      sort_order: input.sort_order,
      created_at: ts,
      updated_at: ts,
    }
    s.testimonials.push(row)
    return row
  }
  const idx = s.testimonials.findIndex((x) => x.id === id)
  if (idx < 0) throw new Error('not_found')
  s.testimonials[idx] = { ...s.testimonials[idx], ...input, updated_at: ts }
  return s.testimonials[idx]
}

export async function devDeleteTestimonial(id: string): Promise<void> {
  const s = getState()
  s.testimonials = s.testimonials.filter((x) => x.id !== id)
}

export async function devUpdateContentSettings(patch: {
  homepage?: HomepageSettings
  pages?: PagesSettings
  socials?: SiteSettingsRow['socials']
}): Promise<SiteSettingsRow> {
  const s = getState()
  s.settings = {
    ...s.settings,
    ...(patch.homepage ? { homepage: patch.homepage } : {}),
    ...(patch.pages ? { pages: patch.pages } : {}),
    ...(patch.socials ? { socials: patch.socials } : {}),
    updated_at: nowIso(),
  }
  return structuredClone(s.settings)
}

export async function devUpdateOwnerSettings(role: StaffRole, input: OwnerSettingsInput): Promise<SiteSettingsRow> {
  if (role !== 'owner') throw new Error('forbidden_settings_change')
  const s = getState()
  s.settings = {
    ...s.settings,
    ...input,
    updated_at: nowIso(),
  }
  return structuredClone(s.settings)
}

export async function devPurgeDemoData(role: StaffRole): Promise<{ vehicles_deleted: number; social_deleted: number; total_deleted: number }> {
  if (role !== 'owner') throw new Error('forbidden')
  const s = getState()
  const vDeleted = await devPurgeDemoVehicles()
  const beforeSocial = s.social.length
  s.social = s.social.filter((x) => !x.is_demo)
  const sDeleted = beforeSocial - s.social.length
  s.settings.demo_mode = false
  s.settings.updated_at = nowIso()
  return { vehicles_deleted: vDeleted, social_deleted: sDeleted, total_deleted: vDeleted + sDeleted }
}

export async function devListProfiles(): Promise<ProfileRow[]> {
  return getState().profiles.map((p) => ({ ...p }))
}

export async function devInviteProfile(
  actorRole: StaffRole,
  input: { email: string; full_name: string; phone: string | null; role: StaffRole; language: Lang },
): Promise<ProfileRow> {
  if (actorRole !== 'owner' && actorRole !== 'admin') throw new Error('forbidden')
  if (input.role === 'owner') throw new Error(actorRole === 'owner' ? 'single_owner' : 'owner_protected')
  const ts = nowIso()
  const row: ProfileRow = {
    id: crypto.randomUUID(),
    full_name: input.full_name,
    phone: input.phone,
    role: input.role,
    language: input.language,
    is_active: true,
    notification_prefs: { new_lead: ['in_app', 'telegram'], follow_up: ['in_app', 'telegram'], daily_summary: ['telegram'] },
    created_at: ts,
    updated_at: ts,
  }
  getState().profiles.push(row)
  return { ...row }
}

export async function devSetProfileRole(
  actorRole: StaffRole,
  actorId: string,
  targetId: string,
  patch: { role?: StaffRole; is_active?: boolean },
): Promise<void> {
  if (actorRole !== 'owner' && actorRole !== 'admin') throw new Error('forbidden')
  const s = getState()
  const p = s.profiles.find((x) => x.id === targetId)
  if (!p) throw new Error('not_found')
  if (actorRole !== 'owner' && (p.role === 'owner' || patch.role === 'owner')) throw new Error('owner_protected')
  if (p.id === actorId) throw new Error('cannot_modify_self')
  if (p.role === 'owner' && ((patch.role && patch.role !== 'owner') || patch.is_active === false)) {
    throw new Error('last_owner')
  }
  if (patch.role) p.role = patch.role
  if (patch.is_active !== undefined) p.is_active = patch.is_active
  p.updated_at = nowIso()
}

export async function devUpdateNotificationPrefs(userId: string, prefs: Record<string, string[]>): Promise<void> {
  const p = getState().profiles.find((x) => x.id === userId)
  if (p) p.notification_prefs = prefs
}

export async function devListTelegramLinks(role: StaffRole, userId: string): Promise<TelegramLinkItem[]> {
  if (role === 'content') return []
  const links = getState().telegramLinks
  if (role === 'owner') return [...links]
  return links.filter((l) => l.user_id === userId)
}

export async function devGenerateTelegramCode(role: StaffRole, userId: string): Promise<TelegramCodeResult> {
  if (role === 'content') throw new Error('forbidden')
  void userId
  const num = Math.floor(100000 + Math.random() * 900000)
  return {
    code: String(num),
    expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
  }
}

export async function devRevokeTelegramLink(role: StaffRole, userId: string, linkId: string): Promise<void> {
  if (role === 'content') throw new Error('forbidden')
  const s = getState()
  const idx = s.telegramLinks.findIndex((l) => l.id === linkId)
  if (idx < 0) throw new Error('not_found')
  if (role !== 'owner' && s.telegramLinks[idx].user_id !== userId) throw new Error('forbidden')
  s.telegramLinks.splice(idx, 1)
}

export async function devAnalyticsReport(
  role: StaffRole,
  start: string,
  end: string,
  ownershipFilter: OwnershipFilter = 'all',
): Promise<AnalyticsReport> {
  const days = Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86_400_000))
  const scale = days <= 10 ? 0.35 : days <= 35 ? 1 : 2.6
  const isSales = role === 'sales'
  const isContent = role === 'content'
  const isFull = role === 'owner' || role === 'admin'
  const originFactor = ownershipFilter === 'consignment' ? 0.3 : ownershipFilter === 'own_stock' ? 0.7 : 1

  const sessions = isSales ? 0 : Math.round(1420 * scale * originFactor)
  const vehicle_views = isSales ? 0 : Math.round(4820 * scale * originFactor)
  const whatsapp_clicks = isSales ? 0 : Math.round(148 * scale * originFactor)
  const phone_clicks = isSales ? 0 : Math.round(54 * scale * originFactor)
  const leads_total = isContent ? 0 : isSales ? Math.round(18 * scale) : Math.round(64 * scale * originFactor)
  const leads_contacted = isContent ? 0 : isSales ? Math.round(14 * scale) : Math.round(49 * scale * originFactor)
  const leads_converted = isContent ? 0 : isSales ? Math.max(1, Math.round(2 * scale)) : Math.max(1, Math.round(5 * scale * originFactor))
  const test_drive_requests = isContent ? 0 : isSales ? Math.round(5 * scale) : Math.round(19 * scale * originFactor)
  const declared_sales_dzd = isContent ? 0 : isSales ? 4_150_000 * Math.max(1, Math.round(scale)) : Math.round(14_400_000 * Math.max(1, Math.round(scale)) * originFactor)
  const consignment_commissions_dzd = isFull && ownershipFilter !== 'own_stock' ? Math.round(510_000 * Math.max(1, Math.round(scale))) : 0
  const consignment_commissions_settled_dzd = isFull && ownershipFilter !== 'own_stock' ? Math.round(260_000 * Math.max(1, Math.round(scale))) : 0
  const consignment_commissions_pending_dzd = consignment_commissions_dzd - consignment_commissions_settled_dzd

  const allTopVehicles: AnalyticsReport['top_vehicles'] = [
    {
      vehicle_id: '1',
      reference: 'AA13-0001',
      brand_name: 'Renault',
      model_name: 'Clio',
      year: 2023,
      ownership_type: isContent ? null : 'own_stock',
      commission_earned_dzd: null,
      views: isSales ? 0 : Math.round(1240 * scale),
      contacts: isSales ? 0 : Math.round(62 * scale),
      leads: isContent ? 0 : isSales ? 6 : Math.round(18 * scale),
      conversion_rate: isSales ? 0 : 5.0,
    },
    {
      vehicle_id: '2',
      reference: 'AA13-0003',
      brand_name: 'Peugeot',
      model_name: '208',
      year: 2022,
      ownership_type: isContent ? null : 'consignment',
      commission_earned_dzd: isFull ? 250_000 : null,
      views: isSales ? 0 : Math.round(980 * scale),
      contacts: isSales ? 0 : Math.round(44 * scale),
      leads: isContent ? 0 : isSales ? 4 : Math.round(11 * scale),
      conversion_rate: isSales ? 0 : 4.5,
    },
    {
      vehicle_id: '3',
      reference: 'AA13-0012',
      brand_name: 'Mercedes-Benz',
      model_name: 'GLC',
      year: 2024,
      ownership_type: isContent ? null : 'own_stock',
      commission_earned_dzd: null,
      views: isSales ? 0 : Math.round(865 * scale),
      contacts: isSales ? 0 : Math.round(31 * scale),
      leads: isContent ? 0 : isSales ? 2 : Math.round(9 * scale),
      conversion_rate: isSales ? 0 : 3.6,
    },
  ]

  return {
    role,
    ownership_filter: ownershipFilter,
    period: { start, end },
    kpis: {
      sessions,
      vehicle_views,
      whatsapp_clicks,
      phone_clicks,
      leads_total,
      test_drive_requests,
      leads_converted,
      declared_sales_dzd,
      consignment_commissions_dzd,
      consignment_commissions_settled_dzd,
      consignment_commissions_pending_dzd,
      conversion_rate: isSales ? 0 : 4.2,
      avg_first_response_min: isContent ? null : isSales ? 28.5 : 34.2,
    },
    funnel: {
      vehicle_views,
      contact_actions: isSales ? leads_total : whatsapp_clicks + phone_clicks + leads_total,
      leads: leads_total,
      contacted: leads_contacted,
      converted: leads_converted,
    },
    forms_by_type: isContent
      ? []
      : [
          { type: 'info', value: isSales ? 8 : Math.round(24 * scale * originFactor) },
          { type: 'test_drive', value: test_drive_requests },
          { type: 'purchase', value: isSales ? 4 : Math.round(13 * scale * originFactor) },
          { type: 'contact', value: isSales ? 1 : Math.round(8 * scale * originFactor) },
          ...(ownershipFilter !== 'own_stock' ? [{ type: 'consignment_intake' as const, value: isSales ? 1 : Math.round(4 * scale) }] : []),
        ],
    leads_by_source: isContent
      ? []
      : [
          { source: 'tiktok', value: isSales ? 8 : Math.round(31 * scale * originFactor), converted: isSales ? 1 : 3 },
          { source: 'instagram', value: isSales ? 4 : Math.round(15 * scale * originFactor), converted: 1 },
          { source: 'whatsapp', value: isSales ? 3 : Math.round(9 * scale * originFactor), converted: 1 },
          { source: 'facebook', value: isSales ? 2 : Math.round(5 * scale * originFactor), converted: 0 },
          { source: 'google', value: isSales ? 1 : Math.round(4 * scale * originFactor), converted: 0 },
        ],
    top_vehicles:
      ownershipFilter === 'all'
        ? allTopVehicles
        : allTopVehicles.filter((v) => v.ownership_type === ownershipFilter),
  }
}
