import { supabase } from '@/lib/supabase'
import type { BannerRow, SocialContentRow, TestimonialRow } from '@/types/database'

import { usesDemoData } from './vehicles'

export type HeroBanner = Pick<BannerRow, 'id' | 'title_fr' | 'title_ar' | 'image_path' | 'link'>
export type SocialItem = Pick<
  SocialContentRow,
  'id' | 'platform' | 'url' | 'thumbnail_path' | 'title' | 'vehicle_id' | 'is_demo'
>
export type Testimonial = Pick<
  TestimonialRow,
  'id' | 'author_name' | 'city' | 'rating' | 'body_fr' | 'body_ar' | 'vehicle_id'
>

const demo = () => import('./demo/source')

/** Active hero banner within its date window (RLS already limits anon to active banners). */
export async function fetchHeroBanner(): Promise<HeroBanner | null> {
  if (usesDemoData) return (await demo()).fetchHeroBanner()
  if (!supabase) return null
  const now = new Date().toISOString()
  const { data, error } = await supabase
    .from('banners')
    .select('id, title_fr, title_ar, image_path, link')
    .eq('placement', 'hero')
    .eq('is_active', true)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .order('sort_order')
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function fetchSocialContent(): Promise<SocialItem[]> {
  if (usesDemoData) return (await demo()).fetchSocialContent()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('social_content')
    .select('id, platform, url, thumbnail_path, title, vehicle_id, is_demo')
    .eq('is_published', true)
    .order('is_featured', { ascending: false })
    .order('sort_order')
    .limit(6)
  if (error) throw error
  return data ?? []
}

/** Published (and therefore consented) testimonials only. The seed has none → section hidden. */
export async function fetchTestimonials(): Promise<Testimonial[]> {
  if (usesDemoData) return (await demo()).fetchTestimonials()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('testimonials')
    .select('id, author_name, city, rating, body_fr, body_ar, vehicle_id')
    .eq('is_published', true)
    .order('sort_order')
    .limit(6)
  if (error) throw error
  return data ?? []
}
