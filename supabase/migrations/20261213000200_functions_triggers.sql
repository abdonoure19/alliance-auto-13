-- =============================================================================
-- ALLIANCE AUTO 13 — Phase 1 · 02 · Role helpers, business triggers, audit log
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Role helpers (SECURITY DEFINER: read profiles without tripping its own RLS)
-- ---------------------------------------------------------------------------
create or replace function public.has_role(roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_active
      and p.role = any (roles)
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role(array['owner', 'admin', 'sales', 'content']);
$$;

-- True for the service role (Edge Functions) and for direct database sessions with no
-- API request context (migrations, seed, pg_cron). Deliberately NOT based on
-- current_user: inside SECURITY DEFINER functions current_user is always the owner.
create or replace function public.is_privileged()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      or coalesce(nullif(current_setting('request.jwt.claims', true), ''), '') = '';
$$;

create or replace function public.demo_mode()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.demo_mode from public.site_settings s where s.id = 1), false);
$$;

-- Publication rule shared by RLS, the public_vehicles view, sitemap and counts.
create or replace function public.is_vehicle_public(p_status text, p_sold_at timestamptz, p_is_demo boolean)
returns boolean
language sql
stable
set search_path = ''
as $$
  select (
      p_status in ('available', 'reserved')
      or (p_status = 'sold' and p_sold_at is not null and p_sold_at > now() - interval '30 days')
    )
    and (not p_is_demo or public.demo_mode());
$$;

create or replace function public.vehicle_is_public(p_vehicle_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.vehicles v
    where v.id = p_vehicle_id
      and public.is_vehicle_public(v.status, v.sold_at, v.is_demo)
  );
$$;

-- Lead visibility (permissions matrix): owner/admin all; sales assigned to them or unassigned.
create or replace function public.can_access_lead(p_lead_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role(array['owner', 'admin'])
      or (
        public.has_role(array['sales'])
        and exists (
          select 1 from public.leads l
          where l.id = p_lead_id
            and (l.assigned_to = auth.uid() or l.assigned_to is null)
        )
      );
$$;

create or replace function public.can_access_customer(p_customer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role(array['owner', 'admin'])
      or (
        public.has_role(array['sales'])
        and exists (
          select 1 from public.leads l
          where l.customer_id = p_customer_id
            and (l.assigned_to = auth.uid() or l.assigned_to is null)
        )
      );
$$;

-- ---------------------------------------------------------------------------
-- New auth user → profile. Role only from app_metadata (settable by the
-- service role / invite-user function, never by the user). No role → inactive.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := new.raw_app_meta_data ->> 'role';
begin
  insert into public.profiles (id, full_name, role, language, is_active)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    case when v_role in ('owner', 'admin', 'sales', 'content') then v_role else 'sales' end,
    case when new.raw_user_meta_data ->> 'language' = 'ar' then 'ar' else 'fr' end,
    coalesce(v_role in ('owner', 'admin', 'sales', 'content'), false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Profiles guard: users edit their own name/phone/language/prefs; only owner/admin
-- change role or is_active; only the owner touches the owner row's role/status.
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'profile_id_immutable' using errcode = '42501';
  end if;

  if new.role is distinct from old.role or new.is_active is distinct from old.is_active then
    if not public.has_role(array['owner', 'admin']) then
      raise exception 'forbidden_role_change' using errcode = '42501';
    end if;
    -- Admin can neither modify the owner nor promote anyone to owner
    if (old.role = 'owner' or new.role = 'owner') and not public.has_role(array['owner']) then
      raise exception 'owner_protected' using errcode = '42501';
    end if;
    -- The owner cannot demote or deactivate themself (there must always be an owner)
    if old.role = 'owner' and old.id = auth.uid() then
      raise exception 'owner_cannot_demote_self' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_profile_update on public.profiles;
create trigger guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------------
-- Vehicles: slug, immutable reference, sales column guard, lifecycle dates,
-- publication validation.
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
  -- Columns a sales user may change (plus columns maintained by this trigger)
  v_sales_cols text[] := array['price_dzd', 'price_type', 'status', 'updated_at', 'published_at', 'sold_at', 'archived_at'];
begin
  if tg_op = 'UPDATE' then
    if new.reference is distinct from old.reference then
      raise exception 'vehicle_reference_immutable' using errcode = '42501';
    end if;

    -- Sales: price and status only (permissions matrix)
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

  -- Slug: brand-model-version-year-reference. Frozen once published (shared links).
  if new.slug is null or (new.published_at is null and new.status = 'draft') then
    select b.name into v_brand from public.brands b where b.id = new.brand_id;
    select m.name into v_model from public.models m where m.id = new.model_id;
    new.slug := public.slugify(concat_ws(' ', v_brand, v_model, new.version, new.year::text, new.reference));
  end if;

  -- Lifecycle dates
  if new.status in ('available', 'reserved', 'sold') and new.published_at is null then
    new.published_at := now();
  end if;
  if new.status = 'sold' and (tg_op = 'INSERT' or old.status is distinct from 'sold') then
    new.sold_at := coalesce(new.sold_at, now());
  elsif new.status <> 'sold' then
    new.sold_at := null;
  end if;
  if new.status = 'archived' and (tg_op = 'INSERT' or old.status is distinct from 'archived') then
    new.archived_at := now();
  elsif new.status <> 'archived' then
    new.archived_at := null;
  end if;

  -- Publication rule: entering a public status requires a complete listing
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

drop trigger if exists vehicle_before_write on public.vehicles;
create trigger vehicle_before_write
  before insert or update on public.vehicles
  for each row execute function public.vehicle_before_write();

-- ---------------------------------------------------------------------------
-- Reservations: an active reservation reserves the vehicle
-- ---------------------------------------------------------------------------
create or replace function public.reservation_after_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'active' and (tg_op = 'INSERT' or old.status is distinct from 'active') then
    update public.vehicles
       set status = 'reserved'
     where id = new.vehicle_id
       and status = 'available';
  end if;
  return new;
end;
$$;

drop trigger if exists reservation_after_write on public.reservations;
create trigger reservation_after_write
  after insert or update of status on public.reservations
  for each row execute function public.reservation_after_write();

-- ---------------------------------------------------------------------------
-- Leads: converted_at timestamp
-- ---------------------------------------------------------------------------
create or replace function public.lead_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'converted' and (tg_op = 'INSERT' or old.status is distinct from 'converted') then
    new.converted_at := now();
  elsif new.status <> 'converted' then
    new.converted_at := null;
  end if;
  if new.status <> 'lost' then
    new.lost_reason := null;
  end if;
  return new;
end;
$$;

drop trigger if exists lead_before_write on public.leads;
create trigger lead_before_write
  before insert or update on public.leads
  for each row execute function public.lead_before_write();

-- ---------------------------------------------------------------------------
-- Site settings guard: the content manager may only edit homepage, pages, socials
-- ---------------------------------------------------------------------------
create or replace function public.guard_site_settings_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_content_cols text[] := array['homepage', 'pages', 'socials', 'updated_at'];
begin
  if public.is_privileged() or public.has_role(array['owner', 'admin']) then
    return new;
  end if;
  if public.has_role(array['content'])
     and (to_jsonb(new) - v_content_cols) is not distinct from (to_jsonb(old) - v_content_cols) then
    return new;
  end if;
  raise exception 'forbidden_settings_change' using errcode = '42501';
end;
$$;

drop trigger if exists guard_site_settings_update on public.site_settings;
create trigger guard_site_settings_update
  before update on public.site_settings
  for each row execute function public.guard_site_settings_update();

-- ---------------------------------------------------------------------------
-- Activity log (append-only). Actor = auth.uid(), or app.actor_id set by an
-- Edge Function (e.g. Telegram) with app.actor_channel = 'telegram'.
-- ---------------------------------------------------------------------------
create or replace function public.log_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_after  jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_actor  uuid;
  v_channel text;
begin
  -- Ignore no-op updates
  if tg_op = 'UPDATE' and (v_before - 'updated_at') = (v_after - 'updated_at') then
    return null;
  end if;

  v_actor := coalesce(auth.uid(), nullif(current_setting('app.actor_id', true), '')::uuid);
  v_channel := coalesce(
    nullif(current_setting('app.actor_channel', true), ''),
    case when v_actor is null then 'system' else 'app' end
  );
  if v_channel not in ('app', 'telegram', 'system') then
    v_channel := 'system';
  end if;
  if v_actor is not null and not exists (select 1 from public.profiles p where p.id = v_actor) then
    v_actor := null;
  end if;

  insert into public.activity_logs (actor_id, actor_channel, entity, entity_id, action, before, after)
  values (
    v_actor,
    v_channel,
    tg_table_name,
    coalesce((v_after ->> 'id')::uuid, (v_before ->> 'id')::uuid),
    lower(tg_op),
    v_before,
    v_after
  );
  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['vehicles', 'leads', 'lead_notes', 'reservations'] loop
    execute format('drop trigger if exists log_activity on public.%I', t);
    execute format(
      'create trigger log_activity after insert or update or delete on public.%I for each row execute function public.log_activity()',
      t
    );
  end loop;
end;
$$;

drop trigger if exists log_activity on public.profiles;
create trigger log_activity
  after update of role on public.profiles
  for each row
  when (old.role is distinct from new.role)
  execute function public.log_activity();

-- Append-only: no update/delete, for anyone
create or replace function public.prevent_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception '% is append-only', tg_table_name using errcode = '42501';
end;
$$;

drop trigger if exists activity_logs_append_only on public.activity_logs;
create trigger activity_logs_append_only
  before update or delete on public.activity_logs
  for each row execute function public.prevent_mutation();
