-- =============================================================================
-- ALLIANCE AUTO 13 — Phase 11.5 · Consignment / Dépôt-vente Mandates & Commissions
--
--   1. Extends `vehicles` with consignment ownership, mandate lifecycle & commission
--      tracking (strict CHECK invariant + column-level privilege isolation).
--   2. `admin_vehicles_staff_view` (security_invoker = true):
--      - owner / admin: full mandate financials + seller customer details.
--      - sales: ownership_type, mandate_status, mandate_expires_at, floor_price_dzd ONLY.
--      - content: zero mandate financial or seller data.
--      - `public_vehicles` remains 100% free of seller/commission fields.
--   3. Extends `leads` with `type = 'consignment_intake'` + `intake_vehicle jsonb`,
--      updates `submit_lead(jsonb)` and creates `admin_leads_staff_view`.
--   4. Automatic commission calculation on sale (`vehicle_before_write`,
--      `admin_mark_vehicle_sold`, `admin_update_lead_status`), plus atomic RPCs:
--      `admin_upsert_seller_customer`, `admin_settle_consignment`,
--      `admin_convert_intake_to_vehicle`.
--   5. Dashboard & Analytics report updated with origin filter (`all` | `own_stock` |
--      `consignment`) and separate `Commissions dépôt-vente` KPIs (settled vs pending),
--      strictly respecting Criterion 14.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Extend `vehicles` with consignment & commission columns (idempotent)
-- ---------------------------------------------------------------------------
alter table public.vehicles
  add column if not exists ownership_type text not null default 'own_stock',
  add column if not exists seller_customer_id uuid references public.customers (id) on delete set null,
  add column if not exists mandate_status text,
  add column if not exists mandate_expires_at timestamptz,
  add column if not exists seller_net_price_dzd bigint,
  add column if not exists commission_type text,
  add column if not exists commission_value numeric(12, 2),
  add column if not exists marketing_fee_dzd bigint not null default 0,
  add column if not exists commission_earned_dzd bigint,
  add column if not exists seller_settled_at timestamptz;

alter table public.vehicles
  drop constraint if exists vehicles_ownership_type_chk,
  drop constraint if exists vehicles_mandate_status_chk,
  drop constraint if exists vehicles_consignment_mandate_status_chk,
  drop constraint if exists vehicles_seller_net_price_chk,
  drop constraint if exists vehicles_commission_type_chk,
  drop constraint if exists vehicles_commission_value_chk,
  drop constraint if exists vehicles_marketing_fee_chk,
  drop constraint if exists vehicles_commission_earned_chk;

alter table public.vehicles
  add constraint vehicles_ownership_type_chk
    check (ownership_type in ('own_stock', 'consignment')),
  add constraint vehicles_mandate_status_chk
    check (mandate_status is null or mandate_status in ('active', 'expired', 'withdrawn', 'settled')),
  add constraint vehicles_consignment_mandate_status_chk
    check (
      (ownership_type = 'own_stock' and mandate_status is null)
      or (ownership_type = 'consignment' and mandate_status is not null)
    ),
  add constraint vehicles_seller_net_price_chk
    check (seller_net_price_dzd is null or seller_net_price_dzd >= 0),
  add constraint vehicles_commission_type_chk
    check (commission_type is null or commission_type in ('percentage', 'fixed', 'margin')),
  add constraint vehicles_commission_value_chk
    check (commission_value is null or commission_value >= 0),
  add constraint vehicles_marketing_fee_chk
    check (marketing_fee_dzd >= 0),
  add constraint vehicles_commission_earned_chk
    check (commission_earned_dzd is null or commission_earned_dzd >= 0);

create index if not exists vehicles_ownership_idx
  on public.vehicles (ownership_type, mandate_status);

create index if not exists vehicles_seller_customer_idx
  on public.vehicles (seller_customer_id)
  where seller_customer_id is not null;

-- ---------------------------------------------------------------------------
-- 2. Defence-in-depth column grants on `public.vehicles`
--    - `anon`: strictly public listing columns only (zero consignment columns).
--    - `authenticated`: cannot directly SELECT private seller/commission columns
--      from `public.vehicles`; role-scoped projection goes through
--      `admin_vehicles_staff_view` (`security_invoker = true`).
-- ---------------------------------------------------------------------------
revoke all on public.vehicles from anon;
grant select (
  id, reference, slug, brand_id, model_id, version, year, condition, mileage_km, fuel,
  transmission, body_type, power_hp, engine, color_ext, color_int, doors, seats, origin,
  first_hand, wilaya_code, price_dzd, price_type, status, is_featured, description_fr,
  description_ar, inspection_points, published_at, sold_at, archived_at, is_demo,
  created_at, updated_at
) on public.vehicles to anon;

revoke select on public.vehicles from authenticated;
grant select (
  id, reference, slug, brand_id, model_id, version, year, condition, mileage_km, fuel,
  transmission, body_type, power_hp, engine, color_ext, color_int, doors, seats, origin,
  first_hand, wilaya_code, price_dzd, price_type, status, is_featured, description_fr,
  description_ar, inspection_points, published_at, sold_at, archived_at, created_by, is_demo,
  created_at, updated_at, ownership_type, mandate_status, mandate_expires_at
) on public.vehicles to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Pure commission & floor-price calculators + role-scoped projection
-- ---------------------------------------------------------------------------
create or replace function public.compute_consignment_commission(
  p_sale_price bigint,
  p_net_price bigint,
  p_type text,
  p_value numeric
)
returns bigint
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case
    when p_type = 'percentage' then
      greatest(0::bigint, round(coalesce(p_sale_price, 0)::numeric * coalesce(p_value, 0) / 100.0)::bigint)
    when p_type = 'fixed' then
      greatest(0::bigint, round(coalesce(p_value, 0))::bigint)
    when p_type = 'margin' then
      greatest(0::bigint, coalesce(p_sale_price, 0) - coalesce(p_net_price, 0))
    else
      0::bigint
  end;
$$;

create or replace function public.compute_consignment_floor_price(
  p_net_price bigint,
  p_type text,
  p_value numeric,
  p_marketing_fee bigint default 0
)
returns bigint
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case
    when p_net_price is null then null::bigint
    when p_type = 'percentage' then
      p_net_price
      + greatest(0::bigint, round(p_net_price::numeric * coalesce(p_value, 0) / 100.0)::bigint)
      + greatest(0::bigint, coalesce(p_marketing_fee, 0))
    when p_type in ('fixed', 'margin') then
      p_net_price
      + greatest(0::bigint, round(coalesce(p_value, 0))::bigint)
      + greatest(0::bigint, coalesce(p_marketing_fee, 0))
    else
      p_net_price + greatest(0::bigint, coalesce(p_marketing_fee, 0))
  end;
$$;

create or replace function public.vehicle_mandate_projection(p_vehicle_id uuid)
returns table (
  ownership_type text,
  mandate_status text,
  mandate_expires_at timestamptz,
  floor_price_dzd bigint,
  seller_customer_id uuid,
  seller_name text,
  seller_phone text,
  seller_net_price_dzd bigint,
  commission_type text,
  commission_value numeric(12, 2),
  marketing_fee_dzd bigint,
  commission_earned_dzd bigint,
  seller_settled_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_is_manager boolean := public.is_privileged() or public.has_role(array['owner', 'admin']);
  v_is_sales boolean := public.has_role(array['sales']);
begin
  if not v_is_manager and not v_is_sales then
    return query
    select
      null::text,
      null::text,
      null::timestamptz,
      null::bigint,
      null::uuid,
      null::text,
      null::text,
      null::bigint,
      null::text,
      null::numeric(12, 2),
      null::bigint,
      null::bigint,
      null::timestamptz;
    return;
  end if;

  return query
  select
    v.ownership_type,
    v.mandate_status,
    v.mandate_expires_at,
    case
      when v.ownership_type = 'consignment' then
        public.compute_consignment_floor_price(
          v.seller_net_price_dzd,
          v.commission_type,
          v.commission_value,
          v.marketing_fee_dzd
        )
      else null::bigint
    end as floor_price_dzd,
    case when v_is_manager then v.seller_customer_id else null::uuid end,
    case when v_is_manager then c.full_name else null::text end,
    case when v_is_manager then c.phone else null::text end,
    case when v_is_manager then v.seller_net_price_dzd else null::bigint end,
    case when v_is_manager then v.commission_type else null::text end,
    case when v_is_manager then v.commission_value else null::numeric(12, 2) end,
    case when v_is_manager then v.marketing_fee_dzd else null::bigint end,
    case when v_is_manager then v.commission_earned_dzd else null::bigint end,
    case when v_is_manager then v.seller_settled_at else null::timestamptz end
  from public.vehicles v
  left join public.customers c on c.id = v.seller_customer_id
  where v.id = p_vehicle_id;
end;
$$;

revoke execute on function public.vehicle_mandate_projection(uuid) from public, anon;
grant execute on function public.vehicle_mandate_projection(uuid) to authenticated, service_role;

create or replace view public.admin_vehicles_staff_view
with (security_invoker = true)
as
select
  v.id,
  v.reference,
  v.slug,
  v.brand_id,
  b.name as brand_name,
  b.slug as brand_slug,
  b.origin as brand_origin,
  v.model_id,
  m.name as model_name,
  m.slug as model_slug,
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
  v.price_dzd,
  v.price_type,
  v.status,
  v.is_featured,
  v.description_fr,
  v.description_ar,
  v.inspection_points,
  v.is_demo,
  v.published_at,
  v.sold_at,
  v.archived_at,
  v.created_by,
  v.created_at,
  v.updated_at,
  cover.storage_path as cover_path,
  (select count(*) from public.vehicle_images i where i.vehicle_id = v.id)::int as image_count,
  (select count(*) from public.analytics_events e where e.vehicle_id = v.id and e.event = 'vehicle_view')::int as views_count,
  (select count(*) from public.leads l where l.vehicle_id = v.id)::int as leads_count,
  mp.ownership_type,
  mp.mandate_status,
  mp.mandate_expires_at,
  mp.floor_price_dzd,
  mp.seller_customer_id,
  mp.seller_name,
  mp.seller_phone,
  mp.seller_net_price_dzd,
  mp.commission_type,
  mp.commission_value,
  mp.marketing_fee_dzd,
  mp.commission_earned_dzd,
  mp.seller_settled_at
from public.vehicles v
join public.brands b on b.id = v.brand_id
left join public.models m on m.id = v.model_id
left join lateral (
  select i.storage_path from public.vehicle_images i
  where i.vehicle_id = v.id and i.is_cover
  limit 1
) cover on true
left join lateral public.vehicle_mandate_projection(v.id) mp on true;

revoke all on public.admin_vehicles_staff_view from public, anon;
grant select on public.admin_vehicles_staff_view to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 4. Extend `leads` for public consignment intake (`consignment_intake`)
-- ---------------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'leads'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%whatsapp_click%'
  loop
    execute format('alter table public.leads drop constraint if exists %I', r.conname);
  end loop;
end;
$$;

alter table public.leads
  add column if not exists intake_vehicle jsonb;

alter table public.leads
  drop constraint if exists leads_type_check,
  drop constraint if exists leads_intake_vehicle_chk;

alter table public.leads
  add constraint leads_type_check
    check (type in ('info', 'test_drive', 'purchase', 'contact', 'notify', 'whatsapp_click', 'phone_click', 'consignment_intake')),
  add constraint leads_intake_vehicle_chk
    check (intake_vehicle is null or jsonb_typeof(intake_vehicle) = 'object');

create or replace view public.admin_leads_staff_view
with (security_invoker = true)
as
select
  l.id,
  l.reference,
  l.customer_id,
  c.full_name as customer_name,
  c.phone as customer_phone,
  c.wilaya_code as customer_wilaya,
  l.vehicle_id,
  v.reference as vehicle_reference,
  v.slug as vehicle_slug,
  b.name as vehicle_brand,
  m.name as vehicle_model,
  v.year as vehicle_year,
  v.status as vehicle_status,
  v.price_dzd as vehicle_price_dzd,
  v.price_type as vehicle_price_type,
  cover.storage_path as vehicle_cover_path,
  l.type,
  l.source,
  l.utm,
  l.message,
  l.language,
  l.status,
  l.lost_reason,
  l.assigned_to,
  pr.full_name as assigned_name,
  l.follow_up_at,
  l.first_contacted_at,
  l.final_price_dzd,
  l.converted_at,
  l.created_at,
  l.updated_at,
  (select count(*) from public.lead_notes n where n.lead_id = l.id)::int as notes_count,
  l.intake_vehicle
from public.leads l
left join public.customers c on c.id = l.customer_id
left join public.vehicles v on v.id = l.vehicle_id
left join public.brands b on b.id = v.brand_id
left join public.models m on m.id = v.model_id
left join public.profiles pr on pr.id = l.assigned_to
left join lateral (
  select i.storage_path from public.vehicle_images i
  where i.vehicle_id = v.id and i.is_cover
  limit 1
) cover on true;

revoke all on public.admin_leads_staff_view from public, anon;
grant select on public.admin_leads_staff_view to authenticated, service_role;

-- Update `submit_lead(jsonb)` (service_role only) to store `intake_vehicle`
create or replace function public.submit_lead(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type        text := p ->> 'type';
  v_phone       text := nullif(p ->> 'phone', '');
  v_vehicle_id  uuid;
  v_customer_id uuid;
  v_new_customer boolean := false;
  v_lead        record;
  v_appointment uuid;
  v_notified    int := 0;
  v_vehicle_ref text;
  v_intake      jsonb := case
    when (p ->> 'type') = 'consignment_intake' and jsonb_typeof(p -> 'intake_vehicle') = 'object'
    then p -> 'intake_vehicle'
    else null
  end;
begin
  if nullif(p ->> 'vehicle_id', '') is not null then
    select v.id, v.reference
      into v_vehicle_id, v_vehicle_ref
      from public.vehicles v
     where v.id = (p ->> 'vehicle_id')::uuid
       and public.is_vehicle_public(v.status, v.sold_at, v.is_demo);
  end if;

  if v_phone is not null then
    insert into public.customers (full_name, phone, wilaya_code, language)
    values (
      nullif(p ->> 'full_name', ''),
      v_phone,
      nullif(p ->> 'wilaya_code', ''),
      coalesce(p ->> 'language', 'fr')
    )
    on conflict (phone) do update
      set full_name   = coalesce(excluded.full_name, public.customers.full_name),
          wilaya_code = coalesce(excluded.wilaya_code, public.customers.wilaya_code),
          language    = excluded.language
    returning id, (xmax = 0) into v_customer_id, v_new_customer;
  end if;

  insert into public.leads (customer_id, vehicle_id, type, source, utm, message, language, session_id, intake_vehicle)
  values (
    v_customer_id,
    v_vehicle_id,
    v_type,
    coalesce(p ->> 'source', 'direct'),
    coalesce(p -> 'utm', '{}'::jsonb),
    nullif(p ->> 'message', ''),
    coalesce(p ->> 'language', 'fr'),
    nullif(p ->> 'session_id', ''),
    v_intake
  )
  returning id, reference into v_lead;

  if v_type = 'test_drive' then
    insert into public.appointments (lead_id, vehicle_id, starts_at, slot, status)
    values (
      v_lead.id,
      v_vehicle_id,
      ((p ->> 'preferred_date')::date
        + case when p ->> 'preferred_slot' = 'afternoon' then time '13:00' else time '09:00' end)
        at time zone 'Africa/Algiers',
      p ->> 'preferred_slot',
      'requested'
    )
    returning id into v_appointment;
  end if;

  if v_type not in ('whatsapp_click', 'phone_click') then
    insert into public.notifications (user_id, kind, payload, channel)
    select pr.id,
           'new_lead',
           jsonb_build_object(
             'lead_id', v_lead.id,
             'reference', v_lead.reference,
             'type', v_type,
             'source', coalesce(p ->> 'source', 'direct'),
             'vehicle_id', v_vehicle_id,
             'vehicle_reference', v_vehicle_ref
           ),
           'in_app'
      from public.profiles pr
     where pr.is_active
       and pr.role in ('owner', 'admin', 'sales')
       and coalesce(pr.notification_prefs -> 'new_lead', '["in_app"]'::jsonb) ? 'in_app';
    get diagnostics v_notified = row_count;
  end if;

  return jsonb_build_object(
    'lead_id', v_lead.id,
    'reference', v_lead.reference,
    'customer_id', v_customer_id,
    'new_customer', v_new_customer,
    'appointment_id', v_appointment,
    'vehicle_id', v_vehicle_id,
    'vehicle_reference', v_vehicle_ref,
    'notified', v_notified
  );
end;
$$;

revoke execute on function public.submit_lead(jsonb) from public, anon, authenticated;
grant execute on function public.submit_lead(jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- 5. Vehicle write trigger & sale / settlement / intake-conversion RPCs
-- ---------------------------------------------------------------------------
create or replace function public.vehicle_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_brand text;
  v_model text;
  v_missing text[] := '{}';
  v_images integer;
  v_has_cover boolean;
  v_entering_public boolean;
  v_sale_price bigint;
  -- Sales may only change price & status (never consignment/commission columns)
  v_sales_cols text[] := array['price_dzd', 'price_type', 'status', 'updated_at', 'published_at', 'sold_at', 'archived_at'];
begin
  if tg_op = 'UPDATE' then
    if new.reference is distinct from old.reference then
      raise exception 'vehicle_reference_immutable' using errcode = '42501';
    end if;

    if not public.is_privileged()
       and not public.has_role(array['owner', 'admin'])
       and public.has_role(array['sales']) then
      if (to_jsonb(new) - v_sales_cols) is distinct from (to_jsonb(old) - v_sales_cols) then
        raise exception 'sales_can_only_edit_price_and_status' using errcode = '42501';
      end if;
      if new.status in ('draft', 'archived') and new.status is distinct from old.status then
        raise exception 'sales_cannot_unpublish' using errcode = '42501';
      end if;
    end if;
  end if;

  -- Ownership / mandate normalization
  if new.ownership_type = 'own_stock' then
    new.mandate_status := null;
    new.mandate_expires_at := null;
    new.seller_customer_id := null;
    new.seller_net_price_dzd := null;
    new.commission_type := null;
    new.commission_value := null;
    new.marketing_fee_dzd := 0;
    new.commission_earned_dzd := null;
    new.seller_settled_at := null;
  elsif new.ownership_type = 'consignment' then
    if new.mandate_status is null then
      new.mandate_status := 'active';
    end if;
    new.marketing_fee_dzd := coalesce(new.marketing_fee_dzd, 0);
  end if;

  -- Slug: brand-model-version-year-reference. Frozen once published.
  if new.slug is null or (new.published_at is null and new.status = 'draft') then
    select b.name into v_brand from public.brands b where b.id = new.brand_id;
    select m.name into v_model from public.models m where m.id = new.model_id;
    new.slug := public.slugify(concat_ws(' ', v_brand, v_model, new.version, new.year::text, new.reference));
  end if;

  -- Lifecycle dates & automatic consignment commission calculation at sale
  if new.status in ('available', 'reserved', 'sold') and new.published_at is null then
    new.published_at := now();
  end if;

  if new.status = 'sold' and (tg_op = 'INSERT' or old.status is distinct from 'sold') then
    new.sold_at := coalesce(new.sold_at, now());
    if new.ownership_type = 'consignment' then
      v_sale_price := coalesce(
        nullif(current_setting('app.sale_price_dzd', true), '')::bigint,
        new.price_dzd,
        0
      );
      new.commission_earned_dzd := public.compute_consignment_commission(
        v_sale_price,
        new.seller_net_price_dzd,
        new.commission_type,
        new.commission_value
      );
      if new.seller_settled_at is null then
        new.mandate_status := 'active';
      end if;
    end if;
  elsif new.status <> 'sold' then
    new.sold_at := null;
    if new.ownership_type = 'consignment' and new.seller_settled_at is null then
      new.commission_earned_dzd := null;
    end if;
  end if;

  if new.status = 'archived' and (tg_op = 'INSERT' or old.status is distinct from 'archived') then
    new.archived_at := now();
  elsif new.status <> 'archived' then
    new.archived_at := null;
  end if;

  -- Publication rule (Criterion 5 + consignment Step 4 requirements)
  v_entering_public := new.status in ('available', 'reserved', 'sold')
    and (tg_op = 'INSERT' or old.status in ('draft', 'archived'));

  if v_entering_public then
    if new.model_id is null then v_missing := array_append(v_missing, 'model'); end if;
    if new.year is null then v_missing := array_append(v_missing, 'year'); end if;
    if new.condition is null then v_missing := array_append(v_missing, 'condition'); end if;
    if new.fuel is null then v_missing := array_append(v_missing, 'fuel'); end if;
    if new.transmission is null then v_missing := array_append(v_missing, 'transmission'); end if;
    if new.price_type <> 'on_request' and new.price_dzd is null then v_missing := array_append(v_missing, 'price'); end if;
    if new.condition = 'used' and new.mileage_km is null then v_missing := array_append(v_missing, 'mileage'); end if;

    if new.ownership_type = 'consignment' then
      if new.seller_customer_id is null then v_missing := array_append(v_missing, 'seller'); end if;
      if new.seller_net_price_dzd is null or new.seller_net_price_dzd <= 0 then
        v_missing := array_append(v_missing, 'seller_net_price');
      end if;
      if new.commission_type is null then v_missing := array_append(v_missing, 'commission_type'); end if;
    end if;

    select count(*), coalesce(bool_or(i.is_cover), false)
      into v_images, v_has_cover
      from public.vehicle_images i
     where i.vehicle_id = new.id;
    if v_images < 4 then v_missing := array_append(v_missing, 'photos'); end if;
    if not v_has_cover then v_missing := array_append(v_missing, 'cover'); end if;

    if cardinality(v_missing) > 0 then
      raise exception 'vehicle_not_publishable'
        using errcode = 'P0001',
              detail = array_to_string(v_missing, ','),
              hint = 'Missing: ' || array_to_string(v_missing, ', ');
    end if;
  end if;

  return new;
end;
$$;

-- Mark sold + compute consignment commission from p_final_price_dzd (or price_dzd)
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
  v_vehicle public.vehicles%rowtype;
  v_sale_price bigint;
begin
  v_is_manager := public.is_privileged() or public.has_role(array['owner', 'admin']);
  v_is_sales := public.has_role(array['sales']);
  if not v_is_manager and not v_is_sales then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_vehicle from public.vehicles where id = p_vehicle_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  v_sale_price := coalesce(p_final_price_dzd, v_vehicle.price_dzd, 0);
  perform set_config('app.sale_price_dzd', v_sale_price::text, true);
  perform set_config('app.activity_action', 'mark_sold', true);

  if v_vehicle.ownership_type = 'consignment' and v_vehicle.status = 'sold' and v_vehicle.seller_settled_at is null then
    update public.vehicles
       set commission_earned_dzd = public.compute_consignment_commission(
             v_sale_price,
             v_vehicle.seller_net_price_dzd,
             v_vehicle.commission_type,
             v_vehicle.commission_value
           ),
           mandate_status = 'active'
     where id = p_vehicle_id;
  else
    update public.vehicles
       set status = 'sold'
     where id = p_vehicle_id;
  end if;

  perform set_config('app.sale_price_dzd', '', true);
  perform set_config('app.activity_action', '', true);

  if p_lead_id is not null then
    if not v_is_manager and not public.can_access_lead(p_lead_id) then
      raise exception 'forbidden' using errcode = '42501';
    end if;

    update public.leads
       set status = 'converted',
           final_price_dzd = coalesce(p_final_price_dzd, final_price_dzd, v_vehicle.price_dzd),
           assigned_to = coalesce(assigned_to, auth.uid())
     where id = p_lead_id;
  end if;
end;
$$;

-- Lead status transition: converting a lead on a consignment vehicle also computes commission_earned_dzd
create or replace function public.admin_update_lead_status(
  p_lead_id uuid,
  p_status text,
  p_lost_reason text default null,
  p_final_price_dzd bigint default null,
  p_deposit_dzd bigint default null,
  p_reservation_expires_at timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lead public.leads%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_is_manager boolean;
  v_is_sales boolean;
  v_actor uuid := auth.uid();
  v_effective_price bigint;
begin
  v_is_manager := public.is_privileged() or public.has_role(array['owner', 'admin']);
  v_is_sales := public.has_role(array['sales']);
  if not v_is_manager and not v_is_sales then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_status not in ('new', 'contacted', 'negotiating', 'test_drive_scheduled', 'reserved', 'converted', 'lost') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;

  if p_status = 'lost' and (p_lost_reason is null or p_lost_reason not in ('price', 'bought_elsewhere', 'no_answer', 'financing', 'other')) then
    raise exception 'lost_reason_required' using errcode = '22023';
  end if;

  select * into v_lead from public.leads where id = p_lead_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if not v_is_manager and not public.can_access_lead(p_lead_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_effective_price := coalesce(p_final_price_dzd, v_lead.final_price_dzd);

  update public.leads
     set status = p_status,
         lost_reason = case when p_status = 'lost' then p_lost_reason else null end,
         final_price_dzd = case when p_status = 'converted' then v_effective_price else final_price_dzd end,
         assigned_to = case when v_is_sales and assigned_to is null then v_actor else assigned_to end
   where id = p_lead_id;

  if p_status = 'reserved' and v_lead.vehicle_id is not null then
    if exists (select 1 from public.reservations r where r.vehicle_id = v_lead.vehicle_id and r.status = 'active') then
      update public.reservations
         set lead_id = p_lead_id,
             deposit_dzd = coalesce(p_deposit_dzd, deposit_dzd),
             expires_at = coalesce(p_reservation_expires_at, expires_at)
       where vehicle_id = v_lead.vehicle_id and status = 'active';
    else
      insert into public.reservations (vehicle_id, lead_id, deposit_dzd, expires_at, status, created_by)
      values (v_lead.vehicle_id, p_lead_id, p_deposit_dzd, p_reservation_expires_at, 'active', v_actor);
    end if;
    update public.vehicles
       set status = 'reserved'
     where id = v_lead.vehicle_id and status = 'available';

  elsif p_status = 'converted' and v_lead.vehicle_id is not null and v_lead.type <> 'consignment_intake' then
    update public.reservations
       set status = 'converted'
     where vehicle_id = v_lead.vehicle_id and status = 'active';

    select * into v_vehicle from public.vehicles where id = v_lead.vehicle_id for update;
    if found and v_vehicle.status <> 'archived' then
      perform set_config('app.sale_price_dzd', coalesce(v_effective_price, v_vehicle.price_dzd, 0)::text, true);
      if v_vehicle.status = 'sold' and v_vehicle.ownership_type = 'consignment' and v_vehicle.seller_settled_at is null then
        update public.vehicles
           set commission_earned_dzd = public.compute_consignment_commission(
                 coalesce(v_effective_price, v_vehicle.price_dzd, 0),
                 v_vehicle.seller_net_price_dzd,
                 v_vehicle.commission_type,
                 v_vehicle.commission_value
               ),
               mandate_status = 'active'
         where id = v_vehicle.id;
      elsif v_vehicle.status <> 'sold' then
        update public.vehicles
           set status = 'sold'
         where id = v_vehicle.id;
      end if;
      perform set_config('app.sale_price_dzd', '', true);
    end if;
  end if;
end;
$$;

-- Quick seller customer upsert for Wizard Step 4 (owner / admin only)
create or replace function public.admin_upsert_seller_customer(
  p_full_name text,
  p_phone text,
  p_wilaya_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := trim(coalesce(p_full_name, ''));
  v_phone text := regexp_replace(trim(coalesce(p_phone, '')), '[\s\-\.\(\)]+', '', 'g');
  v_wilaya text := nullif(trim(coalesce(p_wilaya_code, '')), '');
  v_row public.customers%rowtype;
begin
  if not public.is_privileged() and not public.has_role(array['owner', 'admin']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if v_phone ~ '^00213[0-9]{8,9}$' then
    v_phone := '+213' || substr(v_phone, 6);
  elsif v_phone ~ '^213[0-9]{8,9}$' then
    v_phone := '+' || v_phone;
  elsif v_phone ~ '^0[567][0-9]{8}$' then
    v_phone := '+213' || substr(v_phone, 2);
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if v_phone !~ '^\+213[0-9]{8,9}$' then
    raise exception 'invalid_phone' using errcode = '22023';
  end if;

  insert into public.customers (full_name, phone, wilaya_code)
  values (v_name, v_phone, v_wilaya)
  on conflict (phone) do update
    set full_name = coalesce(nullif(excluded.full_name, ''), public.customers.full_name),
        wilaya_code = coalesce(excluded.wilaya_code, public.customers.wilaya_code)
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'full_name', v_row.full_name,
    'phone', v_row.phone,
    'wilaya_code', v_row.wilaya_code
  );
end;
$$;

-- Settle consignment commission with the seller (owner / admin only)
create or replace function public.admin_settle_consignment(
  p_vehicle_id uuid,
  p_final_commission_dzd bigint default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_vehicle public.vehicles%rowtype;
  v_commission bigint;
  v_settled_at timestamptz := now();
begin
  if not public.is_privileged() and not public.has_role(array['owner', 'admin']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_final_commission_dzd is not null and p_final_commission_dzd < 0 then
    raise exception 'invalid_commission' using errcode = '22023';
  end if;

  select * into v_vehicle from public.vehicles where id = p_vehicle_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if v_vehicle.ownership_type <> 'consignment' or v_vehicle.status <> 'sold' then
    raise exception 'invalid_consignment_state' using errcode = '22023';
  end if;

  v_commission := coalesce(
    p_final_commission_dzd,
    v_vehicle.commission_earned_dzd,
    public.compute_consignment_commission(
      v_vehicle.price_dzd,
      v_vehicle.seller_net_price_dzd,
      v_vehicle.commission_type,
      v_vehicle.commission_value
    )
  );

  perform set_config('app.activity_action', 'settle_consignment', true);
  update public.vehicles
     set commission_earned_dzd = v_commission,
         seller_settled_at = v_settled_at,
         mandate_status = 'settled'
   where id = p_vehicle_id;
  perform set_config('app.activity_action', '', true);

  return jsonb_build_object(
    'vehicle_id', p_vehicle_id,
    'commission_earned_dzd', v_commission,
    'seller_settled_at', v_settled_at,
    'mandate_status', 'settled'
  );
end;
$$;

-- 1-click conversion of a `consignment_intake` lead into a draft consignment vehicle (owner / admin only)
create or replace function public.admin_convert_intake_to_vehicle(p_lead_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lead public.leads%rowtype;
  v_intake jsonb;
  v_brand_id uuid;
  v_model_id uuid;
  v_body_type text;
  v_brand_text text;
  v_model_text text;
  v_version_text text;
  v_year smallint;
  v_mileage integer;
  v_fuel text;
  v_transmission text;
  v_desired_price bigint;
  v_wilaya text;
  v_notes text;
  v_vehicle_id uuid;
  v_vehicle_ref text;
begin
  if not public.is_privileged() and not public.has_role(array['owner', 'admin']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_lead from public.leads where id = p_lead_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if v_lead.type <> 'consignment_intake' then
    raise exception 'invalid_lead_type' using errcode = '22023';
  end if;

  if v_lead.vehicle_id is not null then
    raise exception 'already_converted' using errcode = '22023';
  end if;

  v_intake := coalesce(v_lead.intake_vehicle, '{}'::jsonb);

  if (v_intake ->> 'brand_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select b.id into v_brand_id from public.brands b where b.id = (v_intake ->> 'brand_id')::uuid;
  end if;
  v_brand_text := nullif(trim(coalesce(v_intake ->> 'brand_name', v_intake ->> 'brand', '')), '');
  if v_brand_id is null and v_brand_text is not null then
    select b.id into v_brand_id
      from public.brands b
     where lower(b.name) = lower(v_brand_text)
        or b.slug = public.slugify(v_brand_text)
     limit 1;
  end if;
  if v_brand_id is null then
    select b.id into v_brand_id from public.brands b order by b.sort_order, b.name limit 1;
  end if;

  if (v_intake ->> 'model_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select m.id, m.body_type
      into v_model_id, v_body_type
      from public.models m
     where m.id = (v_intake ->> 'model_id')::uuid
       and m.brand_id = v_brand_id;
  end if;
  v_model_text := nullif(trim(coalesce(v_intake ->> 'model_name', v_intake ->> 'model', '')), '');
  if v_model_id is null and v_model_text is not null then
    select m.id, m.body_type
      into v_model_id, v_body_type
      from public.models m
     where m.brand_id = v_brand_id
       and (lower(m.name) = lower(v_model_text) or m.slug = public.slugify(v_model_text))
     limit 1;
  end if;

  v_version_text := nullif(trim(coalesce(v_intake ->> 'version', '')), '');
  if v_model_id is null and v_model_text is not null then
    v_version_text := trim(concat_ws(' ', v_model_text, v_version_text));
  end if;

  if (v_intake ->> 'year') ~ '^[0-9]{4}$' then
    v_year := (v_intake ->> 'year')::smallint;
    if v_year < 1950 or v_year > 2100 then v_year := null; end if;
  end if;

  if (v_intake ->> 'mileage_km') ~ '^[0-9]+$' then
    v_mileage := (v_intake ->> 'mileage_km')::integer;
  end if;

  v_fuel := case
    when (v_intake ->> 'fuel') in ('essence', 'diesel', 'gpl', 'hybride', 'electrique') then v_intake ->> 'fuel'
    else null
  end;

  v_transmission := case
    when (v_intake ->> 'transmission') in ('manuelle', 'automatique') then v_intake ->> 'transmission'
    else null
  end;

  if coalesce(v_intake ->> 'desired_net_price_dzd', v_intake ->> 'desired_price_dzd', '') ~ '^[0-9]+$' then
    v_desired_price := coalesce(v_intake ->> 'desired_net_price_dzd', v_intake ->> 'desired_price_dzd')::bigint;
  end if;

  if v_lead.customer_id is not null then
    select c.wilaya_code into v_wilaya from public.customers c where c.id = v_lead.customer_id;
  end if;

  v_notes := nullif(trim(coalesce(v_intake ->> 'notes', v_lead.message, '')), '');

  perform set_config('app.activity_action', 'convert_intake_to_vehicle', true);

  insert into public.vehicles (
    brand_id,
    model_id,
    version,
    year,
    condition,
    mileage_km,
    fuel,
    transmission,
    body_type,
    wilaya_code,
    status,
    ownership_type,
    mandate_status,
    seller_customer_id,
    seller_net_price_dzd,
    commission_type,
    description_fr,
    created_by,
    is_demo
  )
  values (
    v_brand_id,
    v_model_id,
    v_version_text,
    v_year,
    case when coalesce(v_intake ->> 'condition', '') in ('new', 'used') then v_intake ->> 'condition' else 'used' end,
    v_mileage,
    v_fuel,
    v_transmission,
    v_body_type,
    v_wilaya,
    'draft',
    'consignment',
    'active',
    v_lead.customer_id,
    v_desired_price,
    'percentage',
    case when v_lead.language = 'fr' then v_notes else null end,
    auth.uid(),
    false
  )
  returning id, reference into v_vehicle_id, v_vehicle_ref;

  -- Mark intake lead converted without setting final_price_dzd (never counted as a car sale)
  update public.leads
     set vehicle_id = v_vehicle_id,
         status = 'converted',
         assigned_to = coalesce(assigned_to, auth.uid())
   where id = p_lead_id;

  perform set_config('app.activity_action', '', true);

  return jsonb_build_object(
    'vehicle_id', v_vehicle_id,
    'reference', v_vehicle_ref
  );
end;
$$;

revoke execute on function public.admin_upsert_seller_customer(text, text, text) from public, anon;
revoke execute on function public.admin_settle_consignment(uuid, bigint) from public, anon;
revoke execute on function public.admin_convert_intake_to_vehicle(uuid) from public, anon;

grant execute on function public.admin_upsert_seller_customer(text, text, text) to authenticated, service_role;
grant execute on function public.admin_settle_consignment(uuid, bigint) to authenticated, service_role;
grant execute on function public.admin_convert_intake_to_vehicle(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 6. Commission aggregation helper + origin-filtered Dashboard & Analytics
-- ---------------------------------------------------------------------------
create or replace function public.admin_consignment_commissions_summary(
  p_start timestamptz,
  p_end timestamptz
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_total bigint := 0;
  v_settled bigint := 0;
  v_pending bigint := 0;
  v_count int := 0;
begin
  if not public.is_privileged() and not public.has_role(array['owner', 'admin']) then
    return jsonb_build_object(
      'total_dzd', 0,
      'settled_dzd', 0,
      'pending_dzd', 0,
      'sold_count', 0
    );
  end if;

  select
    coalesce(sum(coalesce(v.commission_earned_dzd, 0)), 0)::bigint,
    coalesce(sum(coalesce(v.commission_earned_dzd, 0)) filter (where v.seller_settled_at is not null), 0)::bigint,
    coalesce(sum(coalesce(v.commission_earned_dzd, 0)) filter (where v.seller_settled_at is null), 0)::bigint,
    count(*)::int
  into v_total, v_settled, v_pending, v_count
  from public.vehicles v
  where v.ownership_type = 'consignment'
    and v.status = 'sold'
    and v.sold_at is not null
    and v.sold_at >= p_start
    and v.sold_at <= p_end;

  return jsonb_build_object(
    'total_dzd', v_total,
    'settled_dzd', v_settled,
    'pending_dzd', v_pending,
    'sold_count', v_count
  );
end;
$$;

revoke execute on function public.admin_consignment_commissions_summary(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_consignment_commissions_summary(timestamptz, timestamptz) to authenticated, service_role;

drop function if exists public.admin_dashboard();
create or replace function public.admin_dashboard(p_ownership text default 'all')
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with
  b as (
    select
      (now() at time zone 'Africa/Algiers')::date as today,
      date_trunc('month', now() at time zone 'Africa/Algiers')::date as month0,
      date_trunc('month', now() at time zone 'Africa/Algiers') at time zone 'Africa/Algiers' as month_start,
      case when p_ownership in ('own_stock', 'consignment') then p_ownership else 'all' end as own_filter
  ),
  comm as (
    select public.admin_consignment_commissions_summary((select month_start from b), now()) as c
  ),
  days as (
    select generate_series((b.today - 29)::timestamp, b.today::timestamp, interval '1 day')::date as d from b
  ),
  months as (
    select generate_series((b.month0 - interval '11 months')::timestamp, b.month0::timestamp, interval '1 month')::date as m from b
  ),
  views_ev as (
    select (e.occurred_at at time zone 'Africa/Algiers')::date as d, e.vehicle_id
    from public.analytics_events e, b
    where e.event = 'vehicle_view' and e.occurred_at >= (b.month0 - interval '11 months') - interval '1 day'
  ),
  leads_all as (
    select (l.created_at at time zone 'Africa/Algiers')::date as d, l.source, l.status, l.vehicle_id, l.type
    from public.leads l, b
    where l.created_at >= (b.month0 - interval '11 months') - interval '1 day'
  ),
  top_views as (
    select v.vehicle_id, count(*)::int as views
    from views_ev v, b
    where v.vehicle_id is not null and v.d > b.today - 30
    group by v.vehicle_id
  ),
  top_leads as (
    select l.vehicle_id, count(*)::int as leads
    from leads_all l, b
    where l.vehicle_id is not null and l.d > b.today - 30
    group by l.vehicle_id
  ),
  vehicle_label as (
    select v.id, v.reference, v.year, v.status, v.ownership_type, br.name as brand_name, mo.name as model_name
    from public.vehicles v
    cross join b
    join public.brands br on br.id = v.brand_id
    left join public.models mo on mo.id = v.model_id
    where (b.own_filter = 'all' or v.ownership_type = b.own_filter)
  )
  select jsonb_build_object(
    'generated_at', now(),
    'ownership_filter', (select own_filter from b),
    'kpi', (
      select to_jsonb(k) || jsonb_build_object(
        'vehicles_sold_month', (
          select count(*)::int from public.vehicles v cross join b
          where v.status = 'sold'
            and v.sold_at >= b.month_start
            and (b.own_filter = 'all' or v.ownership_type = b.own_filter)
        ),
        'leads_converted_month', (
          select count(*)::int
          from public.leads l
          left join public.vehicles v on v.id = l.vehicle_id
          cross join b
          where l.status = 'converted'
            and l.type <> 'consignment_intake'
            and l.converted_at >= b.month_start
            and (b.own_filter = 'all' or v.ownership_type = b.own_filter)
        ),
        'declared_sales_dzd_month', (
          select coalesce(sum(l.final_price_dzd), 0)::bigint
          from public.leads l
          left join public.vehicles v on v.id = l.vehicle_id
          cross join b
          where l.status = 'converted'
            and l.type <> 'consignment_intake'
            and l.final_price_dzd is not null
            and l.converted_at >= b.month_start
            and (b.own_filter = 'all' or v.ownership_type = b.own_filter)
        ),
        'declared_sales_count_month', (
          select count(*)::int
          from public.leads l
          left join public.vehicles v on v.id = l.vehicle_id
          cross join b
          where l.status = 'converted'
            and l.type <> 'consignment_intake'
            and l.final_price_dzd is not null
            and l.converted_at >= b.month_start
            and (b.own_filter = 'all' or v.ownership_type = b.own_filter)
        ),
        'consignment_commissions_dzd_month', case
          when (select own_filter from b) = 'own_stock' then 0::bigint
          else ((select c ->> 'total_dzd' from comm)::bigint)
        end,
        'consignment_commissions_settled_dzd_month', case
          when (select own_filter from b) = 'own_stock' then 0::bigint
          else ((select c ->> 'settled_dzd' from comm)::bigint)
        end,
        'consignment_commissions_pending_dzd_month', case
          when (select own_filter from b) = 'own_stock' then 0::bigint
          else ((select c ->> 'pending_dzd' from comm)::bigint)
        end
      )
      from public.kpi_overview k
    ),
    'views_daily', (
      select coalesce(jsonb_agg(jsonb_build_object('period', days.d, 'value', coalesce(x.n, 0)) order by days.d), '[]'::jsonb)
      from days left join (select d, count(*)::int n from views_ev group by d) x on x.d = days.d
    ),
    'views_monthly', (
      select coalesce(jsonb_agg(jsonb_build_object('period', months.m, 'value', coalesce(x.n, 0)) order by months.m), '[]'::jsonb)
      from months left join (select date_trunc('month', d)::date m, count(*)::int n from views_ev group by 1) x on x.m = months.m
    ),
    'leads_daily', (
      select coalesce(jsonb_agg(jsonb_build_object('period', days.d, 'value', coalesce(x.n, 0), 'converted', coalesce(x.c, 0)) order by days.d), '[]'::jsonb)
      from days left join (
        select d, count(*)::int n, count(*) filter (where status = 'converted' and type <> 'consignment_intake')::int c from leads_all group by d
      ) x on x.d = days.d
    ),
    'leads_monthly', (
      select coalesce(jsonb_agg(jsonb_build_object('period', months.m, 'value', coalesce(x.n, 0), 'converted', coalesce(x.c, 0)) order by months.m), '[]'::jsonb)
      from months left join (
        select date_trunc('month', d)::date m, count(*)::int n, count(*) filter (where status = 'converted' and type <> 'consignment_intake')::int c from leads_all group by 1
      ) x on x.m = months.m
    ),
    'leads_by_source', (
      select coalesce(jsonb_agg(jsonb_build_object('source', s.source, 'value', s.n) order by s.n desc), '[]'::jsonb)
      from (select l.source, count(*)::int n from leads_all l cross join b where l.d > b.today - 30 group by l.source) s
    ),
    'stock_by_status', (
      select coalesce(jsonb_agg(jsonb_build_object('key', s.status, 'value', s.n)), '[]'::jsonb)
      from (
        select v.status, count(*)::int n from public.vehicles v cross join b
        where (b.own_filter = 'all' or v.ownership_type = b.own_filter)
          and (
            v.status in ('draft', 'available', 'reserved')
            or (v.status = 'sold' and v.sold_at > now() - interval '30 days')
          )
        group by v.status
      ) s
    ),
    'stock_by_body', (
      select coalesce(jsonb_agg(jsonb_build_object('key', s.body, 'value', s.n) order by s.n desc), '[]'::jsonb)
      from (
        select coalesce(v.body_type, 'other') as body, count(*)::int n from public.vehicles v cross join b
        where v.status in ('available', 'reserved')
          and (b.own_filter = 'all' or v.ownership_type = b.own_filter)
        group by 1
      ) s
    ),
    'top_by_views', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'vehicle_id', sub.vehicle_id, 'reference', sub.reference, 'brand_name', sub.brand_name, 'model_name', sub.model_name,
        'year', sub.year, 'status', sub.status, 'ownership_type', sub.ownership_type, 'views', sub.views, 'leads', sub.leads
      ) order by sub.views desc, sub.reference), '[]'::jsonb)
      from (
        select t.vehicle_id, t.views, vl.reference, vl.brand_name, vl.model_name, vl.year, vl.status, vl.ownership_type, coalesce(tl.leads, 0) as leads
        from top_views t
        join vehicle_label vl on vl.id = t.vehicle_id
        left join top_leads tl on tl.vehicle_id = t.vehicle_id
        order by t.views desc, vl.reference
        limit 10
      ) sub
    ),
    'top_by_leads', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'vehicle_id', sub.vehicle_id, 'reference', sub.reference, 'brand_name', sub.brand_name, 'model_name', sub.model_name,
        'year', sub.year, 'status', sub.status, 'ownership_type', sub.ownership_type, 'views', sub.views, 'leads', sub.leads
      ) order by sub.leads desc, sub.reference), '[]'::jsonb)
      from (
        select t.vehicle_id, t.leads, vl.reference, vl.brand_name, vl.model_name, vl.year, vl.status, vl.ownership_type, coalesce(tv.views, 0) as views
        from top_leads t
        join vehicle_label vl on vl.id = t.vehicle_id
        left join top_views tv on tv.vehicle_id = t.vehicle_id
        order by t.leads desc, vl.reference
        limit 10
      ) sub
    ),
    'activity', (
      select coalesce(jsonb_agg(a.item order by a.created_at desc), '[]'::jsonb)
      from (
        select al.created_at, jsonb_build_object(
          'id', al.id,
          'created_at', al.created_at,
          'entity', al.entity,
          'action', al.action,
          'channel', al.actor_channel,
          'actor_name', pr.full_name,
          'reference', coalesce(al.after ->> 'reference', al.before ->> 'reference', ld.reference, vl2.reference),
          'label', case when vl2.id is not null then concat_ws(' ', vl2.brand_name, vl2.model_name, vl2.year::text) end,
          'subject_name', case when al.entity = 'profiles' then coalesce(al.after ->> 'full_name', tp.full_name) end,
          'status_before', al.before ->> 'status',
          'status_after', al.after ->> 'status',
          'role_before', case when al.entity = 'profiles' then al.before ->> 'role' end,
          'role_after', case when al.entity = 'profiles' then al.after ->> 'role' end,
          'active_after', case when al.entity = 'profiles' then (al.after ->> 'is_active')::boolean end
        ) as item
        from public.activity_logs al
        left join public.profiles pr on pr.id = al.actor_id
        left join public.profiles tp on al.entity = 'profiles' and tp.id = al.entity_id
        left join public.leads ld on al.entity = 'lead_notes' and ld.id = (al.after ->> 'lead_id')::uuid
        left join (
          select v.id, v.reference, v.year, br.name as brand_name, mo.name as model_name
          from public.vehicles v
          join public.brands br on br.id = v.brand_id
          left join public.models mo on mo.id = v.model_id
        ) vl2 on al.entity = 'vehicles' and vl2.id = al.entity_id
        order by al.created_at desc
        limit 8
      ) a
    ),
    'content', jsonb_build_object(
      'videos_published', (select count(*)::int from public.social_content s where s.is_published),
      'videos_featured', (select count(*)::int from public.social_content s where s.is_published and s.is_featured),
      'testimonials_published', (select count(*)::int from public.testimonials t where t.is_published),
      'banners_active', (
        select count(*)::int from public.banners bn
        where bn.is_active and (bn.starts_at is null or bn.starts_at <= now()) and (bn.ends_at is null or bn.ends_at > now())
      )
    )
  );
$$;

revoke execute on function public.admin_dashboard(text) from public, anon;
grant execute on function public.admin_dashboard(text) to authenticated, service_role;

drop function if exists public.admin_analytics_report(timestamptz, timestamptz);
create or replace function public.admin_analytics_report(
  p_start timestamptz default now() - interval '30 days',
  p_end timestamptz default now(),
  p_ownership text default 'all'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_role text;
  v_uid uuid := auth.uid();
  v_own_filter text := case when p_ownership in ('own_stock', 'consignment') then p_ownership else 'all' end;
  v_is_full boolean;
  v_is_sales boolean;
  v_is_content boolean;
  v_sessions int := 0;
  v_vehicle_views int := 0;
  v_vehicle_sessions int := 0;
  v_vehicle_contact_sessions int := 0;
  v_whatsapp_clicks int := 0;
  v_phone_clicks int := 0;
  v_leads_total int := 0;
  v_leads_contacted int := 0;
  v_leads_converted int := 0;
  v_test_drives int := 0;
  v_declared_sales_dzd bigint := 0;
  v_commissions_total_dzd bigint := 0;
  v_commissions_settled_dzd bigint := 0;
  v_commissions_pending_dzd bigint := 0;
  v_avg_response_min numeric := null;
  v_forms_by_type jsonb := '[]'::jsonb;
  v_leads_by_source jsonb := '[]'::jsonb;
  v_top_vehicles jsonb := '[]'::jsonb;
begin
  select p.role into v_role from public.profiles p where p.id = v_uid and p.is_active;
  if v_role is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_is_full := v_role in ('owner', 'admin');
  v_is_sales := v_role = 'sales';
  v_is_content := v_role = 'content';

  -- Traffic metrics (owner/admin/content)
  if v_is_full or v_is_content then
    select
      count(distinct e.session_id)::int,
      count(*) filter (where e.event = 'vehicle_view')::int,
      count(distinct e.session_id) filter (where e.event = 'vehicle_view')::int,
      count(distinct e.session_id) filter (where e.event in ('whatsapp_click', 'phone_click', 'form_submit') and e.vehicle_id is not null)::int,
      count(*) filter (where e.event = 'whatsapp_click')::int,
      count(*) filter (where e.event = 'phone_click')::int
    into v_sessions, v_vehicle_views, v_vehicle_sessions, v_vehicle_contact_sessions, v_whatsapp_clicks, v_phone_clicks
    from public.analytics_events e
    left join public.vehicles v on v.id = e.vehicle_id
    where e.occurred_at >= p_start and e.occurred_at <= p_end
      and (v_own_filter = 'all' or e.vehicle_id is null or v.ownership_type = v_own_filter);
  end if;

  -- Lead & conversion metrics (owner/admin = all, sales = own assigned leads)
  if v_is_full or v_is_sales then
    select
      count(*)::int,
      count(*) filter (where l.status <> 'new')::int,
      count(*) filter (where l.status = 'converted' and l.type <> 'consignment_intake')::int,
      count(*) filter (where l.type = 'test_drive')::int,
      coalesce(sum(l.final_price_dzd) filter (where l.status = 'converted' and l.type <> 'consignment_intake' and l.final_price_dzd is not null), 0)::bigint,
      round(avg(extract(epoch from (l.first_contacted_at - l.created_at)) / 60.0) filter (where l.first_contacted_at is not null), 1)
    into v_leads_total, v_leads_contacted, v_leads_converted, v_test_drives, v_declared_sales_dzd, v_avg_response_min
    from public.leads l
    left join public.vehicles v on v.id = l.vehicle_id
    where l.created_at >= p_start and l.created_at <= p_end
      and (v_is_full or l.assigned_to = v_uid)
      and (
        v_own_filter = 'all'
        or (l.vehicle_id is not null and v.ownership_type = v_own_filter)
        or (v_own_filter = 'consignment' and l.type = 'consignment_intake')
      );

    select coalesce(jsonb_agg(jsonb_build_object('type', s.type, 'value', s.n) order by s.n desc), '[]'::jsonb)
    into v_forms_by_type
    from (
      select l.type, count(*)::int n
      from public.leads l
      left join public.vehicles v on v.id = l.vehicle_id
      where l.created_at >= p_start and l.created_at <= p_end
        and (v_is_full or l.assigned_to = v_uid)
        and (
          v_own_filter = 'all'
          or (l.vehicle_id is not null and v.ownership_type = v_own_filter)
          or (v_own_filter = 'consignment' and l.type = 'consignment_intake')
        )
      group by l.type
    ) s;

    select coalesce(jsonb_agg(jsonb_build_object('source', s.source, 'value', s.n, 'converted', s.c) order by s.n desc), '[]'::jsonb)
    into v_leads_by_source
    from (
      select l.source, count(*)::int n, count(*) filter (where l.status = 'converted' and l.type <> 'consignment_intake')::int c
      from public.leads l
      left join public.vehicles v on v.id = l.vehicle_id
      where l.created_at >= p_start and l.created_at <= p_end
        and (v_is_full or l.assigned_to = v_uid)
        and (
          v_own_filter = 'all'
          or (l.vehicle_id is not null and v.ownership_type = v_own_filter)
          or (v_own_filter = 'consignment' and l.type = 'consignment_intake')
        )
      group by l.source
    ) s;
  end if;

  -- Consignment commissions (owner / admin ONLY; always separate from declared_sales_dzd)
  if v_is_full and v_own_filter <> 'own_stock' then
    select
      coalesce(sum(coalesce(v.commission_earned_dzd, 0)), 0)::bigint,
      coalesce(sum(coalesce(v.commission_earned_dzd, 0)) filter (where v.seller_settled_at is not null), 0)::bigint,
      coalesce(sum(coalesce(v.commission_earned_dzd, 0)) filter (where v.seller_settled_at is null), 0)::bigint
    into v_commissions_total_dzd, v_commissions_settled_dzd, v_commissions_pending_dzd
    from public.vehicles v
    where v.ownership_type = 'consignment'
      and v.status = 'sold'
      and v.sold_at is not null
      and v.sold_at >= p_start
      and v.sold_at <= p_end;
  end if;

  -- Top vehicles (origin + commission_earned_dzd exposed ONLY to owner/admin)
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  into v_top_vehicles
  from (
    select
      v.id as vehicle_id,
      v.reference,
      b.name as brand_name,
      m.name as model_name,
      v.year,
      case when v_is_content then null else v.ownership_type end as ownership_type,
      case
        when v_is_full and v.ownership_type = 'consignment' and v.status = 'sold'
        then coalesce(v.commission_earned_dzd, 0)
        else null
      end as commission_earned_dzd,
      case when (v_is_full or v_is_content) then coalesce(ev.views, 0)::int else 0 end as views,
      case when (v_is_full or v_is_content) then coalesce(ev.contacts, 0)::int else 0 end as contacts,
      case when (v_is_full or v_is_sales) then coalesce(ld.leads, 0)::int else 0 end as leads,
      case
        when (v_is_full or v_is_content) and coalesce(ev.sessions, 0) > 0
        then round((coalesce(ev.contact_sessions, 0)::numeric / ev.sessions::numeric) * 100, 1)
        else 0
      end as conversion_rate
    from public.vehicles v
    join public.brands b on b.id = v.brand_id
    left join public.models m on m.id = v.model_id
    left join (
      select
        e.vehicle_id,
        count(*) filter (where e.event = 'vehicle_view') as views,
        count(distinct e.session_id) filter (where e.event = 'vehicle_view') as sessions,
        count(*) filter (where e.event in ('whatsapp_click', 'phone_click', 'form_submit')) as contacts,
        count(distinct e.session_id) filter (where e.event in ('whatsapp_click', 'phone_click', 'form_submit')) as contact_sessions
      from public.analytics_events e
      where e.vehicle_id is not null and e.occurred_at >= p_start and e.occurred_at <= p_end
      group by e.vehicle_id
    ) ev on ev.vehicle_id = v.id
    left join (
      select l.vehicle_id, count(*) as leads
      from public.leads l
      where l.vehicle_id is not null and l.created_at >= p_start and l.created_at <= p_end
        and (v_is_full or l.assigned_to = v_uid)
      group by l.vehicle_id
    ) ld on ld.vehicle_id = v.id
    where v.status <> 'archived'
      and (v_own_filter = 'all' or v.ownership_type = v_own_filter)
      and (
        ((v_is_full or v_is_content) and coalesce(ev.views, 0) > 0)
        or ((v_is_full or v_is_sales) and coalesce(ld.leads, 0) > 0)
        or (v_is_full and v.ownership_type = 'consignment' and v.status = 'sold' and v.sold_at >= p_start and v.sold_at <= p_end)
      )
    order by views desc, leads desc, v.sold_at desc nulls last
    limit 10
  ) t;

  return jsonb_build_object(
    'role', v_role,
    'ownership_filter', v_own_filter,
    'period', jsonb_build_object('start', p_start, 'end', p_end),
    'kpis', jsonb_build_object(
      'sessions', v_sessions,
      'vehicle_views', v_vehicle_views,
      'whatsapp_clicks', v_whatsapp_clicks,
      'phone_clicks', v_phone_clicks,
      'leads_total', v_leads_total,
      'test_drive_requests', v_test_drives,
      'leads_converted', v_leads_converted,
      'declared_sales_dzd', v_declared_sales_dzd,
      'consignment_commissions_dzd', v_commissions_total_dzd,
      'consignment_commissions_settled_dzd', v_commissions_settled_dzd,
      'consignment_commissions_pending_dzd', v_commissions_pending_dzd,
      'conversion_rate', case when v_vehicle_sessions > 0 then round((v_vehicle_contact_sessions::numeric / v_vehicle_sessions::numeric) * 100, 1) else 0 end,
      'avg_first_response_min', v_avg_response_min
    ),
    'funnel', jsonb_build_object(
      'vehicle_views', v_vehicle_views,
      'contact_actions', v_whatsapp_clicks + v_phone_clicks + v_leads_total,
      'leads', v_leads_total,
      'contacted', v_leads_contacted,
      'converted', v_leads_converted
    ),
    'forms_by_type', v_forms_by_type,
    'leads_by_source', v_leads_by_source,
    'top_vehicles', v_top_vehicles
  );
end;
$$;

revoke execute on function public.admin_analytics_report(timestamptz, timestamptz, text) from public, anon;
grant execute on function public.admin_analytics_report(timestamptz, timestamptz, text) to authenticated, service_role;
