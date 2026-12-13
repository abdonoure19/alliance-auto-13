-- =============================================================================
-- ALLIANCE AUTO 13 — Phase 1 · 01 · Core schema
-- Tables, sequences, constraints. Enumerations are text + CHECK (easy to evolve,
-- translated in the UI through i18n keys — never stored as display text).
-- Idempotent: safe to re-run.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Slug without extensions (unaccent is not needed): lower-case ASCII, dashes.
create or replace function public.slugify(value text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select trim(both '-' from regexp_replace(
    lower(translate(
      coalesce(value, ''),
      'ÀÁÂÃÄÅàáâãäåÇçÈÉÊËèéêëÌÍÎÏìíîïÑñÒÓÔÕÖØòóôõöøÙÚÛÜùúûüÝýÿŒœÆæ''’',
      'AAAAAAaaaaaaCcEEEEeeeeIIIIiiiiNnOOOOOOooooooUUUUuuuuYyyOoAa--'
    )),
    '[^a-z0-9]+', '-', 'g'
  ));
$$;

-- ---------------------------------------------------------------------------
-- Sequences (never reused: sequences never go backwards)
-- ---------------------------------------------------------------------------
create sequence if not exists public.vehicle_reference_seq as bigint start 1 no cycle;
create sequence if not exists public.lead_reference_seq as bigint start 1 no cycle;

create or replace function public.next_vehicle_reference()
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  -- AA13-0001 … AA13-9999, then AA13-10000 (never truncated, never reused)
  select 'AA13-' || lpad(n::text, greatest(4, length(n::text)), '0')
  from (select nextval('public.vehicle_reference_seq') as n) s;
$$;

create or replace function public.next_lead_reference()
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select 'D-' || lpad(n::text, greatest(6, length(n::text)), '0')
  from (select nextval('public.lead_reference_seq') as n) s;
$$;

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------
create table if not exists public.wilayas (
  code        text primary key check (code ~ '^[0-9]{2}$'),
  name_fr     text not null,
  name_ar     text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.brands (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  origin      text not null default 'other' check (origin in ('europe', 'asia', 'america', 'other')),
  logo_url    text,
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.models (
  id          uuid primary key default gen_random_uuid(),
  brand_id    uuid not null references public.brands (id) on delete restrict,
  name        text not null,
  slug        text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  body_type   text check (body_type in ('citadine', 'compacte', 'berline', 'suv', 'break', 'monospace', 'pickup', 'utilitaire', 'coupe', 'cabriolet')),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (brand_id, slug)
);
create index if not exists models_brand_id_idx on public.models (brand_id);

create table if not exists public.features (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique check (key ~ '^[a-z0-9_]+$'),
  category    text not null check (category in ('safety', 'comfort', 'multimedia', 'exterior')),
  label_fr    text not null,
  label_ar    text not null,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Staff
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  full_name           text,
  phone               text,
  role                text not null default 'sales' check (role in ('owner', 'admin', 'sales', 'content')),
  language            text not null default 'fr' check (language in ('fr', 'ar')),
  is_active           boolean not null default false,
  notification_prefs  jsonb not null default '{"new_lead": ["in_app", "telegram"], "follow_up": ["in_app", "telegram"], "daily_summary": ["telegram"]}'::jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
-- Exactly one owner at most
create unique index if not exists profiles_single_owner_idx on public.profiles ((true)) where role = 'owner';

-- ---------------------------------------------------------------------------
-- Vehicles
-- ---------------------------------------------------------------------------
create table if not exists public.vehicles (
  id                 uuid primary key default gen_random_uuid(),
  reference          text not null unique default public.next_vehicle_reference(),
  slug               text unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  brand_id           uuid not null references public.brands (id) on delete restrict,
  model_id           uuid references public.models (id) on delete restrict,
  version            text,
  year               smallint check (year between 1950 and 2100),
  condition          text check (condition in ('new', 'used')),
  mileage_km         integer check (mileage_km >= 0),
  fuel               text check (fuel in ('essence', 'diesel', 'gpl', 'hybride', 'electrique')),
  transmission       text check (transmission in ('manuelle', 'automatique')),
  body_type          text check (body_type in ('citadine', 'compacte', 'berline', 'suv', 'break', 'monospace', 'pickup', 'utilitaire', 'coupe', 'cabriolet')),
  power_hp           smallint check (power_hp > 0),
  engine             text,
  color_ext          text,
  color_int          text,
  doors              smallint check (doors between 2 and 6),
  seats              smallint check (seats between 1 and 9),
  origin             text check (origin in ('local', 'import', 'other')),
  first_hand         boolean,
  wilaya_code        text references public.wilayas (code),
  price_dzd          bigint check (price_dzd >= 0),
  price_type         text not null default 'negotiable' check (price_type in ('fixed', 'negotiable', 'on_request')),
  status             text not null default 'draft' check (status in ('draft', 'available', 'reserved', 'sold', 'archived')),
  is_featured        boolean not null default false,
  description_fr     text,
  description_ar     text,
  inspection_points  jsonb not null default '[]'::jsonb check (jsonb_typeof(inspection_points) = 'array'),
  published_at       timestamptz,
  sold_at            timestamptz,
  archived_at        timestamptz,
  created_by         uuid references public.profiles (id) on delete set null,
  is_demo            boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists vehicles_status_idx on public.vehicles (status);
create index if not exists vehicles_brand_id_idx on public.vehicles (brand_id);
create index if not exists vehicles_model_id_idx on public.vehicles (model_id);
create index if not exists vehicles_published_at_idx on public.vehicles (published_at desc);
create index if not exists vehicles_price_idx on public.vehicles (price_dzd);

create table if not exists public.vehicle_images (
  id            uuid primary key default gen_random_uuid(),
  vehicle_id    uuid not null references public.vehicles (id) on delete cascade,
  -- Path inside the vehicle-media bucket. Demo rows use an app-relative path (/demo/...).
  storage_path  text not null,
  width         integer check (width > 0),
  height        integer check (height > 0),
  sort_order    integer not null default 0,
  is_cover      boolean not null default false,
  alt_fr        text,
  alt_ar        text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists vehicle_images_vehicle_idx on public.vehicle_images (vehicle_id, sort_order);
-- One cover per vehicle
create unique index if not exists vehicle_images_one_cover_idx on public.vehicle_images (vehicle_id) where is_cover;

create table if not exists public.vehicle_videos (
  id              uuid primary key default gen_random_uuid(),
  vehicle_id      uuid not null references public.vehicles (id) on delete cascade,
  kind            text not null check (kind in ('upload', 'tiktok', 'youtube')),
  url             text,
  storage_path    text,
  thumbnail_path  text,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check ((kind = 'upload' and storage_path is not null) or (kind <> 'upload' and url is not null))
);
create index if not exists vehicle_videos_vehicle_idx on public.vehicle_videos (vehicle_id, sort_order);

create table if not exists public.vehicle_features (
  vehicle_id  uuid not null references public.vehicles (id) on delete cascade,
  feature_id  uuid not null references public.features (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (vehicle_id, feature_id)
);
create index if not exists vehicle_features_feature_idx on public.vehicle_features (feature_id);

-- ---------------------------------------------------------------------------
-- CRM
-- ---------------------------------------------------------------------------
create table if not exists public.customers (
  id              uuid primary key default gen_random_uuid(),
  full_name       text check (char_length(full_name) between 2 and 80),
  -- Normalised Algerian number: +213 followed by 8 (landline) or 9 (mobile) digits
  phone           text unique check (phone ~ '^\+213[0-9]{8,9}$'),
  email           text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  wilaya_code     text references public.wilayas (code),
  language        text not null default 'fr' check (language in ('fr', 'ar')),
  anonymized_at   timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.leads (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique default public.next_lead_reference(),
  customer_id      uuid references public.customers (id) on delete set null,
  vehicle_id       uuid references public.vehicles (id) on delete set null,
  type             text not null check (type in ('info', 'test_drive', 'purchase', 'contact', 'notify', 'whatsapp_click', 'phone_click')),
  source           text not null default 'direct' check (source in ('tiktok', 'instagram', 'facebook', 'whatsapp', 'google', 'direct', 'other')),
  utm              jsonb not null default '{}'::jsonb check (jsonb_typeof(utm) = 'object'),
  message          text check (char_length(message) <= 1000),
  language         text not null default 'fr' check (language in ('fr', 'ar')),
  session_id       text,
  status           text not null default 'new' check (status in ('new', 'contacted', 'negotiating', 'test_drive_scheduled', 'reserved', 'converted', 'lost')),
  lost_reason      text check (lost_reason in ('price', 'bought_elsewhere', 'no_answer', 'financing', 'other')),
  assigned_to      uuid references public.profiles (id) on delete set null,
  follow_up_at     timestamptz,
  final_price_dzd  bigint check (final_price_dzd >= 0),
  converted_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint leads_lost_reason_required check (status <> 'lost' or lost_reason is not null)
);
create index if not exists leads_status_idx on public.leads (status);
create index if not exists leads_assigned_idx on public.leads (assigned_to);
create index if not exists leads_vehicle_idx on public.leads (vehicle_id);
create index if not exists leads_customer_idx on public.leads (customer_id);
create index if not exists leads_created_idx on public.leads (created_at desc);

create table if not exists public.lead_notes (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid not null references public.leads (id) on delete cascade,
  author_id   uuid references public.profiles (id) on delete set null,
  body        text not null check (char_length(body) between 1 and 4000),
  via         text not null default 'app' check (via in ('app', 'telegram')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists lead_notes_lead_idx on public.lead_notes (lead_id, created_at);

create table if not exists public.appointments (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid references public.leads (id) on delete cascade,
  vehicle_id  uuid references public.vehicles (id) on delete set null,
  starts_at   timestamptz not null,
  slot        text check (slot in ('morning', 'afternoon')),
  status      text not null default 'requested' check (status in ('requested', 'confirmed', 'done', 'no_show', 'cancelled')),
  staff_id    uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists appointments_starts_idx on public.appointments (starts_at);

create table if not exists public.reservations (
  id           uuid primary key default gen_random_uuid(),
  vehicle_id   uuid not null references public.vehicles (id) on delete cascade,
  lead_id      uuid references public.leads (id) on delete set null,
  deposit_dzd  bigint check (deposit_dzd >= 0),
  expires_at   timestamptz,
  status       text not null default 'active' check (status in ('active', 'expired', 'cancelled', 'converted')),
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
-- At most one active reservation per vehicle
create unique index if not exists reservations_one_active_idx on public.reservations (vehicle_id) where status = 'active';

-- ---------------------------------------------------------------------------
-- Content
-- ---------------------------------------------------------------------------
create table if not exists public.testimonials (
  id             uuid primary key default gen_random_uuid(),
  author_name    text not null,
  city           text,
  rating         smallint check (rating between 1 and 5),
  body_fr        text,
  body_ar        text,
  vehicle_id     uuid references public.vehicles (id) on delete set null,
  is_published   boolean not null default false,
  consent_given  boolean not null default false,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint testimonials_consent_to_publish check (not is_published or consent_given),
  constraint testimonials_has_body check (body_fr is not null or body_ar is not null)
);

create table if not exists public.social_content (
  id              uuid primary key default gen_random_uuid(),
  platform        text not null check (platform in ('tiktok', 'instagram', 'youtube')),
  url             text not null,
  thumbnail_path  text,
  title           text,
  vehicle_id      uuid references public.vehicles (id) on delete set null,
  is_featured     boolean not null default false,
  is_published    boolean not null default true,
  sort_order      integer not null default 0,
  is_demo         boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.banners (
  id          uuid primary key default gen_random_uuid(),
  title_fr    text,
  title_ar    text,
  image_path  text not null,
  link        text,
  placement   text not null default 'hero' check (placement in ('hero', 'home', 'catalogue')),
  starts_at   timestamptz,
  ends_at     timestamptz,
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

-- Single row (id = 1). Contact fields stay NULL until the owner fills them.
create table if not exists public.site_settings (
  id                smallint primary key default 1 check (id = 1),
  business_name     text not null default 'ALLIANCE AUTO 13',
  logo_path         text,
  phone             text check (phone is null or phone ~ '^\+213[0-9]{8,9}$'),
  whatsapp          text check (whatsapp is null or whatsapp ~ '^\+213[0-9]{9}$'),
  email             text,
  address_fr        text,
  address_ar        text,
  wilaya_code       text references public.wilayas (code),
  map_url           text,
  hours             jsonb not null default '{}'::jsonb check (jsonb_typeof(hours) = 'object'),
  socials           jsonb not null default '{}'::jsonb check (jsonb_typeof(socials) = 'object'),
  default_language  text not null default 'fr' check (default_language in ('fr', 'ar')),
  demo_mode         boolean not null default false,
  homepage          jsonb not null default '{}'::jsonb check (jsonb_typeof(homepage) = 'object'),
  pages             jsonb not null default '{}'::jsonb check (jsonb_typeof(pages) = 'object'),
  financing_note_enabled boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  kind        text not null,
  payload     jsonb not null default '{}'::jsonb,
  channel     text not null default 'in_app' check (channel in ('in_app', 'push', 'telegram')),
  read_at     timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

create table if not exists public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  endpoint    text not null unique,
  keys        jsonb not null,
  user_agent  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Logs & analytics (append-only, created_at only)
-- ---------------------------------------------------------------------------
create table if not exists public.activity_logs (
  id             uuid primary key default gen_random_uuid(),
  actor_id       uuid, -- no FK on purpose: the log is append-only and must survive user deletion
  actor_channel  text not null default 'app' check (actor_channel in ('app', 'telegram', 'system')),
  entity         text not null,
  entity_id      uuid,
  action         text not null,
  before         jsonb,
  after          jsonb,
  created_at     timestamptz not null default now()
);
create index if not exists activity_logs_entity_idx on public.activity_logs (entity, entity_id);
create index if not exists activity_logs_created_idx on public.activity_logs (created_at desc);

create table if not exists public.analytics_events (
  id           uuid primary key default gen_random_uuid(),
  occurred_at  timestamptz not null default now(),
  session_id   text not null check (char_length(session_id) <= 64),
  event        text not null check (event in ('page_view', 'vehicle_view', 'search', 'filter_open', 'gallery_open', 'video_play', 'whatsapp_click', 'phone_click', 'share_click', 'favorite_add', 'form_start', 'form_submit', 'tiktok_link_open')),
  vehicle_id   uuid references public.vehicles (id) on delete set null,
  path         text,
  referrer     text,
  source       text check (source in ('tiktok', 'instagram', 'facebook', 'whatsapp', 'google', 'direct', 'other')),
  language     text check (language in ('fr', 'ar')),
  device       text check (device in ('mobile', 'tablet', 'desktop')),
  props        jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index if not exists analytics_events_occurred_idx on public.analytics_events (occurred_at desc);
create index if not exists analytics_events_vehicle_idx on public.analytics_events (vehicle_id, occurred_at desc);
create index if not exists analytics_events_event_idx on public.analytics_events (event, occurred_at desc);

-- ---------------------------------------------------------------------------
-- Telegram (service role only)
-- ---------------------------------------------------------------------------
create table if not exists public.telegram_links (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles (id) on delete cascade,
  telegram_user_id  bigint not null,
  chat_id           bigint not null,
  linked_at         timestamptz not null default now(),
  revoked_at        timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create unique index if not exists telegram_links_active_tg_idx on public.telegram_links (telegram_user_id) where revoked_at is null;

create table if not exists public.telegram_link_codes (
  id          uuid primary key default gen_random_uuid(),
  code_hash   text not null unique,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.telegram_pending_actions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  chat_id      bigint not null,
  action       text not null,
  params       jsonb not null default '{}'::jsonb,
  expires_at   timestamptz not null default (now() + interval '5 minutes'),
  consumed_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at triggers on every mutable table
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'wilayas', 'brands', 'models', 'features', 'profiles', 'vehicles', 'vehicle_images',
    'vehicle_videos', 'vehicle_features', 'customers', 'leads', 'lead_notes', 'appointments',
    'reservations', 'testimonials', 'social_content', 'banners', 'site_settings',
    'notifications', 'push_subscriptions', 'telegram_links', 'telegram_link_codes',
    'telegram_pending_actions'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t
    );
  end loop;
end;
$$;
