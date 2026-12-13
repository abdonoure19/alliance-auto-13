/**
 * Database types — hand-written to mirror supabase/migrations (Phase 1).
 * Replace with the generated file once the local stack runs (Docker):
 *   npx supabase gen types typescript --local > src/types/database.ts
 * and keep the enum unions at the bottom (they are re-exported by src/types/enums.ts).
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

// ---------------------------------------------------------------------------
// Enumerations (CHECK constraints in SQL) — translated in the UI via i18n keys
// ---------------------------------------------------------------------------
export type StaffRole = 'owner' | 'admin' | 'sales' | 'content'
export type Lang = 'fr' | 'ar'
export type BrandOrigin = 'europe' | 'asia' | 'america' | 'other'
export type BodyType =
  | 'citadine'
  | 'compacte'
  | 'berline'
  | 'suv'
  | 'break'
  | 'monospace'
  | 'pickup'
  | 'utilitaire'
  | 'coupe'
  | 'cabriolet'
export type Fuel = 'essence' | 'diesel' | 'gpl' | 'hybride' | 'electrique'
export type Transmission = 'manuelle' | 'automatique'
export type VehicleCondition = 'new' | 'used'
export type VehicleOrigin = 'local' | 'import' | 'other'
export type PriceType = 'fixed' | 'negotiable' | 'on_request'
export type VehicleStatus = 'draft' | 'available' | 'reserved' | 'sold' | 'archived'
export type OwnershipType = 'own_stock' | 'consignment'
export type OwnershipFilter = 'all' | OwnershipType
export type MandateStatus = 'active' | 'expired' | 'withdrawn' | 'settled'
export type CommissionType = 'percentage' | 'fixed' | 'margin'
export type FeatureCategory = 'safety' | 'comfort' | 'multimedia' | 'exterior'
export type VideoKind = 'upload' | 'tiktok' | 'youtube'
export type LeadType =
  | 'info'
  | 'test_drive'
  | 'purchase'
  | 'contact'
  | 'notify'
  | 'whatsapp_click'
  | 'phone_click'
  | 'consignment_intake'

export type IntakeVehicleInfo = {
  brand_id?: string | null
  brand_name?: string | null
  model_id?: string | null
  model_name?: string | null
  version?: string | null
  year?: number | null
  mileage_km?: number | null
  fuel?: Fuel | null
  transmission?: Transmission | null
  desired_net_price_dzd?: number | null
  condition?: VehicleCondition | null
  notes?: string | null
}
export type LeadSource = 'tiktok' | 'instagram' | 'facebook' | 'whatsapp' | 'google' | 'direct' | 'other'
export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'negotiating'
  | 'test_drive_scheduled'
  | 'reserved'
  | 'converted'
  | 'lost'
export type LostReason = 'price' | 'bought_elsewhere' | 'no_answer' | 'financing' | 'other'
export type NoteVia = 'app' | 'telegram'
export type AppointmentStatus = 'requested' | 'confirmed' | 'done' | 'no_show' | 'cancelled'
export type AppointmentSlot = 'morning' | 'afternoon'
export type ReservationStatus = 'active' | 'expired' | 'cancelled' | 'converted'
export type SocialPlatform = 'tiktok' | 'instagram' | 'youtube'
export type BannerPlacement = 'hero' | 'home' | 'catalogue'
export type NotificationChannel = 'in_app' | 'push' | 'telegram'
export type ActorChannel = 'app' | 'telegram' | 'system'
export type AnalyticsEvent =
  | 'page_view'
  | 'vehicle_view'
  | 'search'
  | 'filter_open'
  | 'gallery_open'
  | 'video_play'
  | 'whatsapp_click'
  | 'phone_click'
  | 'share_click'
  | 'favorite_add'
  | 'form_start'
  | 'form_submit'
  | 'tiktok_link_open'
export type Device = 'mobile' | 'tablet' | 'desktop'

/** Bilingual text stored in jsonb (homepage, pages, inspection points…) */
export type InspectionPoint = {
  label_fr: string
  label_ar: string
}
export type WhyPoint = {
  title_fr: string
  title_ar: string
  body_fr: string
  body_ar: string
}
export type FaqItem = { q_fr: string; q_ar?: string; a_fr: string; a_ar?: string }
export type HomepageSettings = {
  hero_headline_fr?: string
  hero_headline_ar?: string
  /** Optional line under the headline (desktop hero) */
  hero_subtitle_fr?: string
  hero_subtitle_ar?: string
  why_points?: WhyPoint[]
  faq?: FaqItem[]
  featured_order?: string[]
}
/** Editable section of a structured page (legal, privacy, about values…) */
export type PageSection = { title_fr: string; title_ar?: string; body_fr: string; body_ar?: string }
export type GalleryImage = { path: string; alt_fr?: string; alt_ar?: string }
export type TeamMember = { name: string; role_fr?: string; role_ar?: string; photo_path?: string }
/** site_settings.pages — every key optional: empty → neutral default or hidden block, never invented data */
export type PagesSettings = {
  about?: {
    story_fr?: string
    story_ar?: string
    values?: PageSection[]
    gallery?: GalleryImage[]
    team?: TeamMember[]
  }
  contact?: {
    /** Optional static map picture (site-media path) shown instead of the neutral map illustration */
    map_image_path?: string
  }
  legal?: { sections?: PageSection[] }
  privacy?: { sections?: PageSection[] }
}
/** Opening hours: key = 0 (Sunday) … 6 (Saturday); missing or null = closed */
export type OpeningHours = Partial<Record<'0' | '1' | '2' | '3' | '4' | '5' | '6', { open: string; close: string }[] | null>>
export type Socials = Partial<Record<'tiktok' | 'instagram' | 'facebook' | 'youtube', string>>

// ---------------------------------------------------------------------------
// Rows
// ---------------------------------------------------------------------------
type Timestamps = { created_at: string; updated_at: string }

export type WilayaRow = Timestamps & {
  code: string
  name_fr: string
  name_ar: string
}
export type BrandRow = Timestamps & {
  id: string
  name: string
  slug: string
  origin: BrandOrigin
  logo_url: string | null
  sort_order: number
  is_active: boolean
}
export type ModelRow = Timestamps & {
  id: string
  brand_id: string
  name: string
  slug: string
  body_type: BodyType | null
  is_active: boolean
}
export type FeatureRow = Timestamps & {
  id: string
  key: string
  category: FeatureCategory
  label_fr: string
  label_ar: string
  sort_order: number
}
export type ProfileRow = Timestamps & {
  id: string
  full_name: string | null
  phone: string | null
  role: StaffRole
  language: Lang
  is_active: boolean
  notification_prefs: Json
}
export type VehicleRow = Timestamps & {
  id: string
  reference: string
  slug: string | null
  brand_id: string
  model_id: string | null
  version: string | null
  year: number | null
  condition: VehicleCondition | null
  mileage_km: number | null
  fuel: Fuel | null
  transmission: Transmission | null
  body_type: BodyType | null
  power_hp: number | null
  engine: string | null
  color_ext: string | null
  color_int: string | null
  doors: number | null
  seats: number | null
  origin: VehicleOrigin | null
  first_hand: boolean | null
  wilaya_code: string | null
  price_dzd: number | null
  price_type: PriceType
  status: VehicleStatus
  is_featured: boolean
  description_fr: string | null
  description_ar: string | null
  inspection_points: InspectionPoint[]
  ownership_type: OwnershipType
  seller_customer_id: string | null
  mandate_status: MandateStatus | null
  mandate_expires_at: string | null
  seller_net_price_dzd: number | null
  commission_type: CommissionType | null
  commission_value: number | null
  marketing_fee_dzd: number
  commission_earned_dzd: number | null
  seller_settled_at: string | null
  published_at: string | null
  sold_at: string | null
  archived_at: string | null
  created_by: string | null
  is_demo: boolean
}
export type VehicleImageRow = Timestamps & {
  id: string
  vehicle_id: string
  storage_path: string
  width: number | null
  height: number | null
  sort_order: number
  is_cover: boolean
  alt_fr: string | null
  alt_ar: string | null
}
export type VehicleVideoRow = Timestamps & {
  id: string
  vehicle_id: string
  kind: VideoKind
  url: string | null
  storage_path: string | null
  thumbnail_path: string | null
  sort_order: number
}
export type VehicleFeatureRow = Timestamps & {
  vehicle_id: string
  feature_id: string
}
export type CustomerRow = Timestamps & {
  id: string
  full_name: string | null
  phone: string | null
  email: string | null
  wilaya_code: string | null
  language: Lang
  anonymized_at: string | null
}
export type LeadRow = Timestamps & {
  id: string
  reference: string
  customer_id: string | null
  vehicle_id: string | null
  type: LeadType
  source: LeadSource
  utm: Json
  message: string | null
  language: Lang
  session_id: string | null
  status: LeadStatus
  lost_reason: LostReason | null
  assigned_to: string | null
  follow_up_at: string | null
  first_contacted_at: string | null
  final_price_dzd: number | null
  converted_at: string | null
  intake_vehicle?: IntakeVehicleInfo | null
}
export type LeadNoteRow = Timestamps & {
  id: string
  lead_id: string
  author_id: string | null
  body: string
  via: NoteVia
}
export type AppointmentRow = Timestamps & {
  id: string
  lead_id: string | null
  vehicle_id: string | null
  starts_at: string
  slot: AppointmentSlot | null
  status: AppointmentStatus
  staff_id: string | null
}
export type ReservationRow = Timestamps & {
  id: string
  vehicle_id: string
  lead_id: string | null
  deposit_dzd: number | null
  expires_at: string | null
  status: ReservationStatus
  created_by: string | null
}
export type TestimonialRow = Timestamps & {
  id: string
  author_name: string
  city: string | null
  rating: number | null
  body_fr: string | null
  body_ar: string | null
  vehicle_id: string | null
  is_published: boolean
  consent_given: boolean
  sort_order: number
}
export type SocialContentRow = Timestamps & {
  id: string
  platform: SocialPlatform
  url: string
  thumbnail_path: string | null
  title: string | null
  vehicle_id: string | null
  is_featured: boolean
  is_published: boolean
  sort_order: number
  is_demo: boolean
}
export type BannerRow = Timestamps & {
  id: string
  title_fr: string | null
  title_ar: string | null
  image_path: string
  link: string | null
  placement: BannerPlacement
  starts_at: string | null
  ends_at: string | null
  is_active: boolean
  sort_order: number
}
export type SiteSettingsRow = Timestamps & {
  id: 1
  business_name: string
  logo_path: string | null
  phone: string | null
  whatsapp: string | null
  email: string | null
  address_fr: string | null
  address_ar: string | null
  wilaya_code: string | null
  map_url: string | null
  hours: OpeningHours
  socials: Socials
  default_language: Lang
  demo_mode: boolean
  homepage: HomepageSettings
  pages: PagesSettings
  financing_note_enabled: boolean
}
export type NotificationRow = Timestamps & {
  id: string
  user_id: string
  kind: string
  payload: Json
  channel: NotificationChannel
  read_at: string | null
}
export type PushSubscriptionRow = Timestamps & {
  id: string
  user_id: string
  endpoint: string
  keys: Json
  user_agent: string | null
}
export type ActivityLogRow = {
  id: string
  actor_id: string | null
  actor_channel: ActorChannel
  entity: string
  entity_id: string | null
  action: string
  before: Json | null
  after: Json | null
  created_at: string
}
export type AnalyticsEventRow = {
  id: string
  occurred_at: string
  session_id: string
  event: AnalyticsEvent
  vehicle_id: string | null
  path: string | null
  referrer: string | null
  source: LeadSource | null
  language: Lang | null
  device: Device | null
  props: Json
  created_at: string
}
export type TelegramLinkRow = Timestamps & {
  id: string
  user_id: string
  telegram_user_id: number
  chat_id: number
  linked_at: string
  revoked_at: string | null
}
export type TelegramLinkCodeRow = Timestamps & {
  id: string
  code_hash: string
  user_id: string
  expires_at: string
  used_at: string | null
}
export type TelegramPendingActionRow = Timestamps & {
  id: string
  user_id: string
  chat_id: number
  action: string
  params: Json
  expires_at: string
  consumed_at: string | null
}

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------
export type PublicVehicleRow = {
  id: string
  reference: string
  slug: string
  brand_id: string
  brand_name: string
  brand_slug: string
  brand_origin: BrandOrigin
  model_id: string | null
  model_name: string | null
  model_slug: string | null
  version: string | null
  year: number | null
  condition: VehicleCondition | null
  mileage_km: number | null
  fuel: Fuel | null
  transmission: Transmission | null
  body_type: BodyType | null
  power_hp: number | null
  engine: string | null
  color_ext: string | null
  color_int: string | null
  doors: number | null
  seats: number | null
  origin: VehicleOrigin | null
  first_hand: boolean | null
  wilaya_code: string | null
  /** null when price_type = on_request */
  price_dzd: number | null
  price_type: PriceType
  status: Extract<VehicleStatus, 'available' | 'reserved' | 'sold'>
  is_featured: boolean
  description_fr: string | null
  description_ar: string | null
  inspection_points: InspectionPoint[]
  published_at: string | null
  sold_at: string | null
  is_demo: boolean
  cover_path: string | null
  second_image_path: string | null
  image_count: number
}
export type PublicSiteSettingsRow = Pick<
  SiteSettingsRow,
  | 'business_name'
  | 'logo_path'
  | 'phone'
  | 'whatsapp'
  | 'email'
  | 'address_fr'
  | 'address_ar'
  | 'wilaya_code'
  | 'map_url'
  | 'hours'
  | 'socials'
  | 'default_language'
  | 'demo_mode'
  | 'homepage'
  | 'pages'
  | 'financing_note_enabled'
>
export type AdminAppointmentSummaryRow = {
  id: string
  lead_id: string | null
  lead_reference: string | null
  lead_status: LeadStatus | null
  lead_assigned_to: string | null
  customer_name: string | null
  customer_phone: string | null
  vehicle_id: string | null
  vehicle_reference: string | null
  vehicle_brand: string | null
  vehicle_model: string | null
  vehicle_year: number | null
  starts_at: string
  slot: AppointmentSlot | null
  status: AppointmentStatus
  staff_id: string | null
  staff_name: string | null
  created_at: string
  updated_at: string
}
export type AdminLeadSummaryRow = {
  id: string
  reference: string
  customer_id: string | null
  customer_name: string | null
  customer_phone: string | null
  customer_wilaya: string | null
  vehicle_id: string | null
  vehicle_reference: string | null
  vehicle_slug: string | null
  vehicle_brand: string | null
  vehicle_model: string | null
  vehicle_year: number | null
  vehicle_status: VehicleStatus | null
  vehicle_price_dzd: number | null
  vehicle_price_type: PriceType | null
  vehicle_cover_path: string | null
  type: LeadType
  source: LeadSource
  utm: Json
  message: string | null
  language: Lang
  status: LeadStatus
  lost_reason: LostReason | null
  assigned_to: string | null
  assigned_name: string | null
  follow_up_at: string | null
  first_contacted_at: string | null
  final_price_dzd: number | null
  converted_at: string | null
  created_at: string
  updated_at: string
  notes_count: number
  intake_vehicle?: IntakeVehicleInfo | null
}
export type AdminVehicleSummaryRow = {
  id: string
  reference: string
  slug: string | null
  brand_id: string
  brand_name: string
  model_id: string | null
  model_name: string | null
  version: string | null
  year: number | null
  condition: VehicleCondition | null
  mileage_km: number | null
  fuel: Fuel | null
  transmission: Transmission | null
  body_type: BodyType | null
  price_dzd: number | null
  price_type: PriceType
  status: VehicleStatus
  is_featured: boolean
  is_demo: boolean
  published_at: string | null
  sold_at: string | null
  archived_at: string | null
  created_at: string
  updated_at: string
  cover_path: string | null
  image_count: number
  views_count: number
  leads_count: number
  ownership_type?: OwnershipType | null
  mandate_status?: MandateStatus | null
  mandate_expires_at?: string | null
  floor_price_dzd?: number | null
  seller_customer_id?: string | null
  seller_name?: string | null
  seller_phone?: string | null
  seller_net_price_dzd?: number | null
  commission_type?: CommissionType | null
  commission_value?: number | null
  marketing_fee_dzd?: number | null
  commission_earned_dzd?: number | null
  seller_settled_at?: string | null
}
export type AdminVehicleStaffViewRow = AdminVehicleSummaryRow & {
  brand_slug: string
  brand_origin: BrandOrigin
  model_slug: string | null
  power_hp: number | null
  engine: string | null
  color_ext: string | null
  color_int: string | null
  doors: number | null
  seats: number | null
  origin: VehicleOrigin | null
  first_hand: boolean | null
  wilaya_code: string | null
  description_fr: string | null
  description_ar: string | null
  inspection_points: InspectionPoint[]
  created_by: string | null
  ownership_type: OwnershipType | null
  mandate_status: MandateStatus | null
  mandate_expires_at: string | null
  floor_price_dzd: number | null
  seller_customer_id: string | null
  seller_name: string | null
  seller_phone: string | null
  seller_net_price_dzd: number | null
  commission_type: CommissionType | null
  commission_value: number | null
  marketing_fee_dzd: number | null
  commission_earned_dzd: number | null
  seller_settled_at: string | null
}
export type VehicleStatsDailyRow = {
  day: string
  vehicle_id: string
  views: number
  sessions: number
  contacts: number
  whatsapp_clicks: number
  phone_clicks: number
}
export type LeadsBySourceRow = {
  day: string
  source: LeadSource
  type: LeadType
  leads: number
  converted: number
}
export type TopVehicles7dRow = {
  vehicle_id: string
  reference: string
  slug: string | null
  brand_name: string
  model_name: string | null
  year: number | null
  status: VehicleStatus
  views_7d: number
  leads_7d: number
}
export type KpiOverviewRow = {
  vehicles_total: number
  vehicles_available: number
  vehicles_reserved: number
  vehicles_sold_month: number
  leads_new_today: number
  leads_uncontacted: number
  leads_follow_up_today: number
  leads_converted_month: number
  declared_sales_dzd_month: number
  vehicle_views_7d: number
}

// ---------------------------------------------------------------------------
// supabase-js Database shape
// ---------------------------------------------------------------------------
type Table<Row, Required extends keyof Row = never> = {
  Row: Row
  Insert: Partial<Row> & Pick<Row, Required>
  Update: Partial<Row>
  Relationships: []
}
type View<Row> = { Row: Row; Relationships: [] }

export type Database = {
  public: {
    Tables: {
      wilayas: Table<WilayaRow, 'code' | 'name_fr' | 'name_ar'>
      brands: Table<BrandRow, 'name' | 'slug'>
      models: Table<ModelRow, 'brand_id' | 'name' | 'slug'>
      features: Table<FeatureRow, 'key' | 'category' | 'label_fr' | 'label_ar'>
      profiles: Table<ProfileRow, 'id'>
      vehicles: Table<VehicleRow, 'brand_id'>
      vehicle_images: Table<VehicleImageRow, 'vehicle_id' | 'storage_path'>
      vehicle_videos: Table<VehicleVideoRow, 'vehicle_id' | 'kind'>
      vehicle_features: Table<VehicleFeatureRow, 'vehicle_id' | 'feature_id'>
      customers: Table<CustomerRow>
      leads: Table<LeadRow, 'type'>
      lead_notes: Table<LeadNoteRow, 'lead_id' | 'body'>
      appointments: Table<AppointmentRow, 'starts_at'>
      reservations: Table<ReservationRow, 'vehicle_id'>
      testimonials: Table<TestimonialRow, 'author_name'>
      social_content: Table<SocialContentRow, 'platform' | 'url'>
      banners: Table<BannerRow, 'image_path'>
      site_settings: Table<SiteSettingsRow>
      notifications: Table<NotificationRow, 'user_id' | 'kind'>
      push_subscriptions: Table<PushSubscriptionRow, 'user_id' | 'endpoint' | 'keys'>
      activity_logs: Table<ActivityLogRow, 'entity' | 'action'>
      analytics_events: Table<AnalyticsEventRow, 'session_id' | 'event'>
      telegram_links: Table<TelegramLinkRow, 'user_id' | 'telegram_user_id' | 'chat_id'>
      telegram_link_codes: Table<TelegramLinkCodeRow, 'code_hash' | 'user_id' | 'expires_at'>
      telegram_pending_actions: Table<TelegramPendingActionRow, 'user_id' | 'chat_id' | 'action'>
    }
    Views: {
      public_vehicles: View<PublicVehicleRow>
      public_site_settings: View<PublicSiteSettingsRow>
      admin_vehicles_summary: View<AdminVehicleSummaryRow>
      admin_vehicles_staff_view: View<AdminVehicleStaffViewRow>
      admin_leads_summary: View<AdminLeadSummaryRow>
      admin_leads_staff_view: View<AdminLeadSummaryRow>
      admin_appointments_summary: View<AdminAppointmentSummaryRow>
      vehicle_stats_daily: View<VehicleStatsDailyRow>
      leads_by_source: View<LeadsBySourceRow>
      top_vehicles_7d: View<TopVehicles7dRow>
      kpi_overview: View<KpiOverviewRow>
    }
    Functions: {
      has_role: { Args: { roles: string[] }; Returns: boolean }
      is_staff: { Args: Record<string, never>; Returns: boolean }
      demo_mode: { Args: Record<string, never>; Returns: boolean }
      vehicle_is_public: { Args: { p_vehicle_id: string }; Returns: boolean }
      slugify: { Args: { value: string }; Returns: string }
      admin_dashboard: { Args: { p_ownership?: string }; Returns: Json }
      admin_set_vehicle_cover: { Args: { p_vehicle_id: string; p_image_id: string }; Returns: undefined }
      admin_duplicate_vehicle: { Args: { p_vehicle_id: string }; Returns: string }
      admin_mark_vehicle_sold: {
        Args: { p_vehicle_id: string; p_lead_id?: string | null; p_final_price_dzd?: number | null }
        Returns: undefined
      }
      admin_upsert_seller_customer: {
        Args: { p_full_name: string; p_phone: string; p_wilaya_code?: string | null }
        Returns: Json
      }
      admin_settle_consignment: {
        Args: { p_vehicle_id: string; p_final_commission_dzd?: number | null }
        Returns: Json
      }
      admin_convert_intake_to_vehicle: {
        Args: { p_lead_id: string }
        Returns: Json
      }
      admin_update_lead_status: {
        Args: {
          p_lead_id: string
          p_status: LeadStatus
          p_lost_reason?: LostReason | null
          p_final_price_dzd?: number | null
          p_deposit_dzd?: number | null
          p_reservation_expires_at?: string | null
        }
        Returns: undefined
      }
      admin_update_appointment_status: {
        Args: { p_appointment_id: string; p_status: AppointmentStatus }
        Returns: undefined
      }
      admin_lead_timeline: {
        Args: { p_lead_id: string }
        Returns: Json
      }
      admin_purge_demo_data: {
        Args: Record<string, never>
        Returns: Json
      }
      admin_analytics_report: {
        Args: { p_start?: string; p_end?: string; p_ownership?: string }
        Returns: Json
      }
      admin_generate_telegram_code: {
        Args: Record<string, never>
        Returns: Json
      }
      admin_list_telegram_links: {
        Args: Record<string, never>
        Returns: Json
      }
      admin_revoke_telegram_link: {
        Args: { p_link_id: string }
        Returns: undefined
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
