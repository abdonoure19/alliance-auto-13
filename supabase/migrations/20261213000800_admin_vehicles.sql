-- =============================================================================
-- ALLIANCE AUTO 13 — Phase 6 · Admin vehicle management helpers
--
--   admin_vehicles_list()       security invoker: vehicles + brand/model/cover/counts
--   admin_set_vehicle_cover()   atomic cover image switch (owner/admin)
--   admin_duplicate_vehicle()   copy business fields + features as draft, NO media/ref/stats
--   admin_mark_vehicle_sold()   mark vehicle sold + optional lead converted w/ final_price_dzd
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. List view for /admin/vehicules (security_invoker so caller RLS applies)
-- ---------------------------------------------------------------------------
create or replace view public.admin_vehicles_summary
with (security_invoker = true)
as
select
  v.id,
  v.reference,
  v.slug,
  v.brand_id,
  b.name as brand_name,
  v.model_id,
  m.name as model_name,
  v.version,
  v.year,
  v.condition,
  v.mileage_km,
  v.fuel,
  v.transmission,
  v.body_type,
  v.price_dzd,
  v.price_type,
  v.status,
  v.is_featured,
  v.is_demo,
  v.published_at,
  v.sold_at,
  v.archived_at,
  v.created_at,
  v.updated_at,
  cover.storage_path as cover_path,
  (select count(*) from public.vehicle_images i where i.vehicle_id = v.id)::int as image_count,
  (select count(*) from public.analytics_events e where e.vehicle_id = v.id and e.event = 'vehicle_view')::int as views_count,
  (select count(*) from public.leads l where l.vehicle_id = v.id)::int as leads_count
from public.vehicles v
join public.brands b on b.id = v.brand_id
left join public.models m on m.id = v.model_id
left join lateral (
  select i.storage_path from public.vehicle_images i
  where i.vehicle_id = v.id and i.is_cover
  limit 1
) cover on true;

grant select on public.admin_vehicles_summary to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Atomic cover switch (prevents unique-index conflict on vehicle_images_one_cover_idx)
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_vehicle_cover(p_vehicle_id uuid, p_image_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_privileged() and not public.has_role(array['owner', 'admin']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.vehicle_images i where i.id = p_image_id and i.vehicle_id = p_vehicle_id
  ) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  update public.vehicle_images set is_cover = false where vehicle_id = p_vehicle_id and is_cover;
  update public.vehicle_images set is_cover = true where id = p_image_id and vehicle_id = p_vehicle_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Duplicate vehicle: copies business fields + inspection_points + features,
--    excludes photos, videos, reference, slug, status (= 'draft'), and stats.
-- ---------------------------------------------------------------------------
create or replace function public.admin_duplicate_vehicle(p_vehicle_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_src public.vehicles%rowtype;
  v_new_id uuid;
begin
  if not public.is_privileged() and not public.has_role(array['owner', 'admin']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_src from public.vehicles where id = p_vehicle_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  insert into public.vehicles (
    brand_id, model_id, version, year, condition, mileage_km, fuel, transmission, body_type,
    power_hp, engine, color_ext, color_int, doors, seats, origin, first_hand, wilaya_code,
    price_dzd, price_type, status, is_featured, description_fr, description_ar,
    inspection_points, created_by, is_demo
  )
  values (
    v_src.brand_id, v_src.model_id, v_src.version, v_src.year, v_src.condition, v_src.mileage_km,
    v_src.fuel, v_src.transmission, v_src.body_type, v_src.power_hp, v_src.engine,
    v_src.color_ext, v_src.color_int, v_src.doors, v_src.seats, v_src.origin, v_src.first_hand,
    v_src.wilaya_code, v_src.price_dzd, v_src.price_type, 'draft', false,
    v_src.description_fr, v_src.description_ar, v_src.inspection_points, auth.uid(), v_src.is_demo
  )
  returning id into v_new_id;

  insert into public.vehicle_features (vehicle_id, feature_id)
  select v_new_id, vf.feature_id
  from public.vehicle_features vf
  where vf.vehicle_id = p_vehicle_id;

  return v_new_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Mark sold + optionally link & convert a lead with final_price_dzd
-- ---------------------------------------------------------------------------
create or replace function public.admin_mark_vehicle_sold(
  p_vehicle_id uuid,
  p_lead_id uuid default null,
  p_final_price_dzd bigint default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_manager boolean;
  v_is_sales boolean;
begin
  v_is_manager := public.is_privileged() or public.has_role(array['owner', 'admin']);
  v_is_sales := public.has_role(array['sales']);
  if not v_is_manager and not v_is_sales then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.vehicles
     set status = 'sold'
   where id = p_vehicle_id;

  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if p_lead_id is not null then
    if not v_is_manager and not public.can_access_lead(p_lead_id) then
      raise exception 'forbidden' using errcode = '42501';
    end if;

    update public.leads
       set status = 'converted',
           final_price_dzd = coalesce(p_final_price_dzd, final_price_dzd),
           assigned_to = coalesce(assigned_to, auth.uid())
     where id = p_lead_id;
  end if;
end;
$$;

revoke execute on function public.admin_set_vehicle_cover(uuid, uuid) from public, anon;
revoke execute on function public.admin_duplicate_vehicle(uuid) from public, anon;
revoke execute on function public.admin_mark_vehicle_sold(uuid, uuid, bigint) from public, anon;
grant execute on function public.admin_set_vehicle_cover(uuid, uuid) to authenticated, service_role;
grant execute on function public.admin_duplicate_vehicle(uuid) to authenticated, service_role;
grant execute on function public.admin_mark_vehicle_sold(uuid, uuid, bigint) to authenticated, service_role;
