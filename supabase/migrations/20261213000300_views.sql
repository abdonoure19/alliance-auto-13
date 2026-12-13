-- =============================================================================
-- ALLIANCE AUTO 13 — Phase 1 · 03 · Views (all security_invoker: RLS of the
-- caller applies, so a sales user only aggregates what they may see)
-- =============================================================================

-- Public catalogue: publishable rows only (available, reserved, sold ≤ 30 days),
-- demo rows only in demo mode. Brand/model names and the two first photos are
-- joined so a VehicleCard needs a single query.
create or replace view public.public_vehicles
with (security_invoker = true)
as
select
  v.id,
  v.reference,
  v.slug,
  v.brand_id,
  b.name  as brand_name,
  b.slug  as brand_slug,
  b.origin as brand_origin,
  v.model_id,
  m.name  as model_name,
  m.slug  as model_slug,
  v.version,
  v.year,
  v.condition,
  v.mileage_km,
  v.fuel,
  v.transmission,
  v.body_type,
  v.power_hp,
  v.engine,
  v.color_ext,
  v.color_int,
  v.doors,
  v.seats,
  v.origin,
  v.first_hand,
  v.wilaya_code,
  case when v.price_type = 'on_request' then null else v.price_dzd end as price_dzd,
  v.price_type,
  v.status,
  v.is_featured,
  v.description_fr,
  v.description_ar,
  v.inspection_points,
  v.published_at,
  v.sold_at,
  v.is_demo,
  cover.storage_path  as cover_path,
  second.storage_path as second_image_path,
  (select count(*) from public.vehicle_images i where i.vehicle_id = v.id)::int as image_count
from public.vehicles v
join public.brands b on b.id = v.brand_id
left join public.models m on m.id = v.model_id
left join lateral (
  select i.storage_path from public.vehicle_images i
  where i.vehicle_id = v.id and i.is_cover
  limit 1
) cover on true
left join lateral (
  select i.storage_path from public.vehicle_images i
  where i.vehicle_id = v.id and not i.is_cover
  order by i.sort_order, i.created_at
  limit 1
) second on true
where public.is_vehicle_public(v.status, v.sold_at, v.is_demo);

-- Public site settings: only the columns the website may show
create or replace view public.public_site_settings
with (security_invoker = true)
as
select
  s.business_name,
  s.logo_path,
  s.phone,
  s.whatsapp,
  s.email,
  s.address_fr,
  s.address_ar,
  s.wilaya_code,
  s.map_url,
  s.hours,
  s.socials,
  s.default_language,
  s.demo_mode,
  s.homepage,
  s.pages,
  s.financing_note_enabled
from public.site_settings s
where s.id = 1;

-- Daily vehicle views and contact actions (Africa/Algiers days)
create or replace view public.vehicle_stats_daily
with (security_invoker = true)
as
select
  (e.occurred_at at time zone 'Africa/Algiers')::date as day,
  e.vehicle_id,
  count(*) filter (where e.event = 'vehicle_view')::int as views,
  count(distinct e.session_id) filter (where e.event = 'vehicle_view')::int as sessions,
  count(*) filter (where e.event in ('whatsapp_click', 'phone_click', 'form_submit'))::int as contacts,
  count(*) filter (where e.event = 'whatsapp_click')::int as whatsapp_clicks,
  count(*) filter (where e.event = 'phone_click')::int as phone_clicks
from public.analytics_events e
where e.vehicle_id is not null
group by 1, 2;

create or replace view public.leads_by_source
with (security_invoker = true)
as
select
  (l.created_at at time zone 'Africa/Algiers')::date as day,
  l.source,
  l.type,
  count(*)::int as leads,
  count(*) filter (where l.status = 'converted')::int as converted
from public.leads l
group by 1, 2, 3;

create or replace view public.top_vehicles_7d
with (security_invoker = true)
as
select
  v.id as vehicle_id,
  v.reference,
  v.slug,
  b.name as brand_name,
  m.name as model_name,
  v.year,
  v.status,
  coalesce(ev.views, 0)::int as views_7d,
  coalesce(ld.leads, 0)::int as leads_7d
from public.vehicles v
join public.brands b on b.id = v.brand_id
left join public.models m on m.id = v.model_id
left join (
  select e.vehicle_id, count(*) as views
  from public.analytics_events e
  where e.event = 'vehicle_view' and e.occurred_at >= now() - interval '7 days'
  group by e.vehicle_id
) ev on ev.vehicle_id = v.id
left join (
  select l.vehicle_id, count(*) as leads
  from public.leads l
  where l.created_at >= now() - interval '7 days'
  group by l.vehicle_id
) ld on ld.vehicle_id = v.id
where v.status <> 'archived';

-- One row of headline figures. "Ventes déclarées" = converted leads only.
create or replace view public.kpi_overview
with (security_invoker = true)
as
with bounds as (
  select
    date_trunc('day', now() at time zone 'Africa/Algiers') at time zone 'Africa/Algiers' as today_start,
    date_trunc('month', now() at time zone 'Africa/Algiers') at time zone 'Africa/Algiers' as month_start
)
select
  (select count(*) from public.vehicles v where v.status <> 'archived')::int as vehicles_total,
  (select count(*) from public.vehicles v where v.status = 'available')::int as vehicles_available,
  (select count(*) from public.vehicles v where v.status = 'reserved')::int as vehicles_reserved,
  (select count(*) from public.vehicles v, bounds where v.status = 'sold' and v.sold_at >= bounds.month_start)::int as vehicles_sold_month,
  (select count(*) from public.leads l, bounds where l.created_at >= bounds.today_start)::int as leads_new_today,
  (select count(*) from public.leads l where l.status = 'new')::int as leads_uncontacted,
  (select count(*) from public.leads l, bounds
     where l.follow_up_at >= bounds.today_start
       and l.follow_up_at < bounds.today_start + interval '1 day'
       and l.status not in ('converted', 'lost'))::int as leads_follow_up_today,
  (select count(*) from public.leads l, bounds where l.status = 'converted' and l.converted_at >= bounds.month_start)::int as leads_converted_month,
  (select coalesce(sum(l.final_price_dzd), 0) from public.leads l, bounds
     where l.status = 'converted' and l.converted_at >= bounds.month_start)::bigint as declared_sales_dzd_month,
  (select count(*) from public.analytics_events e
     where e.event = 'vehicle_view' and e.occurred_at >= now() - interval '7 days')::int as vehicle_views_7d;
