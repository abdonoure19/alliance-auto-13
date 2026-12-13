import { blobToDataUrl, processVehicleImage } from '@/lib/imageProcessor'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type {
  BannerPlacement,
  BannerRow,
  HomepageSettings,
  PagesSettings,
  SiteSettingsRow,
  SocialContentRow,
  SocialPlatform,
  TestimonialRow,
} from '@/types/database'

export interface SocialInput {
  platform: SocialPlatform
  url: string
  thumbnail_path?: string | null
  title?: string | null
  vehicle_id?: string | null
  is_featured: boolean
  is_published: boolean
  sort_order: number
}

export interface BannerInput {
  title_fr?: string | null
  title_ar?: string | null
  image_path: string
  link?: string | null
  placement: BannerPlacement
  starts_at?: string | null
  ends_at?: string | null
  is_active: boolean
  sort_order: number
}

export interface TestimonialInput {
  author_name: string
  city?: string | null
  rating?: number | null
  body_fr?: string | null
  body_ar?: string | null
  vehicle_id?: string | null
  is_published: boolean
  consent_given: boolean
  sort_order: number
}

const useDevStore = import.meta.env.DEV && !isSupabaseConfigured
const devStore = () => import('@/lib/dev/adminPhase8Store')

export async function uploadSiteMedia(file: File, folder = 'content'): Promise<string> {
  const processed = await processVehicleImage(file)
  if (useDevStore) {
    return blobToDataUrl(processed.blob)
  }
  if (!supabase) throw new Error('supabase_unavailable')
  const path = `${folder}/${crypto.randomUUID()}.${processed.extension}`
  const { error } = await supabase.storage.from('site-media').upload(path, processed.blob, {
    contentType: processed.mimeType,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error
  return path
}

export async function fetchTiktokOembed(url: string): Promise<{ title: string | null; thumbnail_url: string | null; author_name: string | null }> {
  if (useDevStore) {
    return { title: 'Présentation showroom ALLIANCE AUTO 13', thumbnail_url: null, author_name: '@allianceauto13' }
  }
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase.functions.invoke<{ ok: boolean; title: string | null; thumbnail_url: string | null; author_name: string | null }>(
    'tiktok-oembed',
    { body: { url } },
  )
  if (error || !data) throw error ?? new Error('oembed_failed')
  return { title: data.title, thumbnail_url: data.thumbnail_url, author_name: data.author_name }
}

// ---------------------------------------------------------------------------
// Social Content
// ---------------------------------------------------------------------------
export async function fetchSocialAdmin(): Promise<SocialContentRow[]> {
  if (useDevStore) return (await devStore()).devListSocialAdmin()
  if (!supabase) return []
  const { data, error } = await supabase.from('social_content').select('*').order('sort_order').order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function saveSocialAdmin(id: string | null, input: SocialInput): Promise<SocialContentRow> {
  if (useDevStore) return (await devStore()).devSaveSocial(id, input)
  if (!supabase) throw new Error('supabase_unavailable')
  if (!id) {
    const { data, error } = await supabase.from('social_content').insert(input).select('*').single()
    if (error) throw error
    return data
  }
  const { data, error } = await supabase.from('social_content').update(input).eq('id', id).select('*').single()
  if (error) throw error
  return data
}

export async function deleteSocialAdmin(id: string): Promise<void> {
  if (useDevStore) return (await devStore()).devDeleteSocial(id)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('social_content').delete().eq('id', id)
  if (error) throw error
}

// ---------------------------------------------------------------------------
// Banners
// ---------------------------------------------------------------------------
export async function fetchBannersAdmin(): Promise<BannerRow[]> {
  if (useDevStore) return (await devStore()).devListBannersAdmin()
  if (!supabase) return []
  const { data, error } = await supabase.from('banners').select('*').order('sort_order').order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function saveBannerAdmin(id: string | null, input: BannerInput): Promise<BannerRow> {
  if (useDevStore) return (await devStore()).devSaveBanner(id, input)
  if (!supabase) throw new Error('supabase_unavailable')
  if (!id) {
    const { data, error } = await supabase.from('banners').insert(input).select('*').single()
    if (error) throw error
    return data
  }
  const { data, error } = await supabase.from('banners').update(input).eq('id', id).select('*').single()
  if (error) throw error
  return data
}

export async function deleteBannerAdmin(id: string): Promise<void> {
  if (useDevStore) return (await devStore()).devDeleteBanner(id)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('banners').delete().eq('id', id)
  if (error) throw error
}

// ---------------------------------------------------------------------------
// Testimonials
// ---------------------------------------------------------------------------
export async function fetchTestimonialsAdmin(): Promise<TestimonialRow[]> {
  if (useDevStore) return (await devStore()).devListTestimonialsAdmin()
  if (!supabase) return []
  const { data, error } = await supabase.from('testimonials').select('*').order('sort_order').order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function saveTestimonialAdmin(id: string | null, input: TestimonialInput): Promise<TestimonialRow> {
  if (input.is_published && !input.consent_given) {
    throw new Error('consent_required')
  }
  if (useDevStore) return (await devStore()).devSaveTestimonial(id, input)
  if (!supabase) throw new Error('supabase_unavailable')
  if (!id) {
    const { data, error } = await supabase.from('testimonials').insert(input).select('*').single()
    if (error) throw error
    return data
  }
  const { data, error } = await supabase.from('testimonials').update(input).eq('id', id).select('*').single()
  if (error) throw error
  return data
}

export async function deleteTestimonialAdmin(id: string): Promise<void> {
  if (useDevStore) return (await devStore()).devDeleteTestimonial(id)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('testimonials').delete().eq('id', id)
  if (error) throw error
}

// ---------------------------------------------------------------------------
// Featured vehicles + Homepage / Pages / Socials settings
// ---------------------------------------------------------------------------
export async function setVehicleFeatured(vehicleId: string, isFeatured: boolean): Promise<void> {
  if (useDevStore) return (await import('@/lib/dev/adminVehiclesStore')).devSetVehicleFeatured(vehicleId, isFeatured)
  if (!supabase) throw new Error('supabase_unavailable')
  const { error } = await supabase.from('vehicles').update({ is_featured: isFeatured }).eq('id', vehicleId)
  if (error) throw error
}

export async function updateContentSiteSettings(patch: {
  homepage?: HomepageSettings
  pages?: PagesSettings
  socials?: SiteSettingsRow['socials']
}): Promise<SiteSettingsRow> {
  if (useDevStore) return (await devStore()).devUpdateContentSettings(patch)
  if (!supabase) throw new Error('supabase_unavailable')
  const { data, error } = await supabase.from('site_settings').update(patch).eq('id', 1).select('*').single()
  if (error) throw error
  return data
}
