-- =============================================================================
-- ALLIANCE AUTO 13 — Phase 5 · Staff management (invite-user / set-role) and
-- the admin overview dashboard.
--
--   staff_actor_role()       service role only: active role of the caller (Edge Functions)
--   admin_set_role()         service role only: role / is_active change with every rule
--   admin_register_invite()  service role only: profile of an invited user
--   admin_dashboard()        authenticated, SECURITY INVOKER: KPIs + chart series, the
--                            caller's RLS applies (sales aggregate their own leads only,
--                            content sees no CRM data, analytics = owner/admin)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Audit: role AND activation changes are logged; callers may name the action
--    (app.activity_action, transaction-local) e.g. 'invite', 'set_role'.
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
  v_action text;
  v_entity_id uuid;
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
  v_action := coalesce(nullif(current_setting('app.activity_action', true), ''), lower(tg_op));
  v_entity_id := coalesce((v_after ->> 'id')::uuid, (v_before ->> 'id')::uuid);

  -- Profiles: only what the audit needs (no phone / preferences in the log)
  if tg_table_name = 'profiles' then
    v_before := case when v_before is null then null else jsonb_build_object('role', v_before -> 'role', 'is_active', v_before -> 'is_active') end;
    v_after := case when v_after is null then null else jsonb_build_object('role', v_after -> 'role', 'is_active', v_after -> 'is_active', 'full_name', v_after -> 'full_name') end;
  end if;

  insert into public.activity_logs (actor_id, actor_channel, entity, entity_id, action, before, after)
  values (
    v_actor,
    v_channel,
    tg_table_name,
    v_entity_id,
    v_action,
    v_before,
    v_after
  );
  return null;
end;
$$;

drop trigger if exists log_activity on public.profiles;
create trigger log_activity
  after update of role, is_active on public.profiles
  for each row
  when (old.role is distinct from new.role or old.is_active is distinct from new.is_active)
  execute function public.log_activity();

-- ---------------------------------------------------------------------------
-- 2. Staff helpers for the Edge Functions (service role only)
-- ---------------------------------------------------------------------------
create or replace function public.staff_actor_role(p_actor uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = p_actor and p.is_active;
$$;

-- Role / activation change. Rules (CLAUDE.md §6):
--   * actor = active owner or admin
--   * an admin never modifies the owner nor promotes anyone to owner
--   * the last active owner can neither be demoted nor deactivated
--   * a single owner at most (profiles_single_owner_idx)
--   * nobody changes their own role or status here
create or replace function public.admin_set_role(
  p_actor uuid,
  p_target uuid,
  p_role text default null,
  p_is_active boolean default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_role text;
  v_target public.profiles%rowtype;
  v_role text;
  v_active boolean;
begin
  select p.role into v_actor_role from public.profiles p where p.id = p_actor and p.is_active;
  if v_actor_role is null or v_actor_role not in ('owner', 'admin') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_role is null and p_is_active is null then
    raise exception 'invalid' using errcode = '22023';
  end if;
  if p_role is not null and p_role not in ('owner', 'admin', 'sales', 'content') then
    raise exception 'invalid' using errcode = '22023';
  end if;

  select * into v_target from public.profiles p where p.id = p_target for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  v_role := coalesce(p_role, v_target.role);
  v_active := coalesce(p_is_active, v_target.is_active);

  if v_actor_role <> 'owner' and (v_target.role = 'owner' or v_role = 'owner') then
    raise exception 'owner_protected' using errcode = '42501';
  end if;
  if v_target.role = 'owner' and (v_role <> 'owner' or not v_active)
     and not exists (select 1 from public.profiles p where p.role = 'owner' and p.is_active and p.id <> p_target) then
    raise exception 'last_owner' using errcode = '42501';
  end if;
  if v_role = 'owner' and v_target.role <> 'owner' then
    raise exception 'single_owner' using errcode = '42501';
  end if;
  if p_target = p_actor then
    raise exception 'cannot_modify_self' using errcode = '42501';
  end if;

  if v_role = v_target.role and v_active = v_target.is_active then
    return jsonb_build_object('id', p_target, 'role', v_role, 'is_active', v_active, 'changed', false);
  end if;

  perform set_config('app.actor_id', p_actor::text, true);
  perform set_config('app.actor_channel', 'app', true);
  perform set_config('app.activity_action', 'set_role', true);
  update public.profiles set role = v_role, is_active = v_active where id = p_target;
  perform set_config('app.activity_action', '', true);

  return jsonb_build_object('id', p_target, 'role', v_role, 'is_active', v_active, 'changed', true);
end;
$$;

-- Profile of a user just invited through Supabase Auth (auth.users row already exists).
create or replace function public.admin_register_invite(
  p_actor uuid,
  p_user uuid,
  p_full_name text,
  p_phone text,
  p_role text,
  p_language text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_role text;
  v_existing public.profiles%rowtype;
  v_found boolean;
begin
  select p.role into v_actor_role from public.profiles p where p.id = p_actor and p.is_active;
  if v_actor_role is null or v_actor_role not in ('owner', 'admin') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_role not in ('owner', 'admin', 'sales', 'content') or p_language not in ('fr', 'ar') then
    raise exception 'invalid' using errcode = '22023';
  end if;
  if p_role = 'owner' then
    raise exception '%', case when v_actor_role = 'owner' then 'single_owner' else 'owner_protected' end using errcode = '42501';
  end if;
  if not exists (select 1 from auth.users u where u.id = p_user) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  select * into v_existing from public.profiles p where p.id = p_user for update;
  v_found := found;
  if v_found and v_existing.role = 'owner' then
    raise exception 'owner_protected' using errcode = '42501';
  end if;

  perform set_config('app.actor_id', p_actor::text, true);
  perform set_config('app.actor_channel', 'app', true);
  perform set_config('app.activity_action', 'invite', true);

  if v_found then
    -- Created by handle_new_user (inactive, no role yet): the update is logged as 'invite'
    update public.profiles
       set full_name = nullif(trim(p_full_name), ''),
           phone = nullif(trim(coalesce(p_phone, '')), ''),
           role = p_role,
           language = p_language,
           is_active = true
     where id = p_user;
    if v_existing.role = p_role and v_existing.is_active then
      -- Re-invite with the same role: the trigger saw no role change, keep a trace anyway
      insert into public.activity_logs (actor_id, actor_channel, entity, entity_id, action, after)
      values (p_actor, 'app', 'profiles', p_user, 'invite', jsonb_build_object('role', p_role, 'is_active', true, 'full_name', p_full_name));
    end if;
  else
    insert into public.profiles (id, full_name, phone, role, language, is_active)
    values (p_user, nullif(trim(p_full_name), ''), nullif(trim(coalesce(p_phone, '')), ''), p_role, p_language, true);
    insert into public.activity_logs (actor_id, actor_channel, entity, entity_id, action, after)
    values (p_actor, 'app', 'profiles', p_user, 'invite', jsonb_build_object('role', p_role, 'is_active', true, 'full_name', p_full_name));
  end if;
  perform set_config('app.activity_action', '', true);

  return jsonb_build_object('id', p_user, 'role', p_role, 'is_active', true);
end;
$$;

revoke execute on function public.staff_actor_role(uuid) from public, anon, authenticated;
revoke execute on function public.admin_set_role(uuid, uuid, text, boolean) from public, anon, authenticated;
revoke execute on function public.admin_register_invite(uuid, uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.staff_actor_role(uuid) to service_role;
grant execute on function public.admin_set_role(uuid, uuid, text, boolean) to service_role;
grant execute on function public.admin_register_invite(uuid, uuid, text, text, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- 3. KPI view: "à relancer aujourd'hui" includes overdue follow-ups; declared
--    sales count. "Ventes déclarées" = converted leads WITH a final price only.
-- ---------------------------------------------------------------------------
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
     where l.follow_up_at < bounds.today_start + interval '1 day'
       and l.status not in ('converted', 'lost'))::int as leads_follow_up_today,
  (select count(*) from public.leads l, bounds where l.status = 'converted' and l.converted_at >= bounds.month_start)::int as leads_converted_month,
  (select coalesce(sum(l.final_price_dzd), 0) from public.leads l, bounds
     where l.status = 'converted' and l.final_price_dzd is not null and l.converted_at >= bounds.month_start)::bigint as declared_sales_dzd_month,
  (select count(*) from public.analytics_events e
     where e.event = 'vehicle_view' and e.occurred_at >= now() - interval '7 days')::int as vehicle_views_7d;

grant select on public.kpi_overview to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Overview dashboard in one round trip (PostgREST max_rows cannot truncate it)
-- ---------------------------------------------------------------------------
create or replace function public.admin_dashboard()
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
      date_trunc('month', now() at time zone 'Africa/Algiers')::date as month0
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
    select (l.created_at at time zone 'Africa/Algiers')::date as d, l.source, l.status, l.vehicle_id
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
    select v.id, v.reference, v.year, v.status, br.name as brand_name, mo.name as model_name
    from public.vehicles v
    join public.brands br on br.id = v.brand_id
    left join public.models mo on mo.id = v.model_id
  )
  select jsonb_build_object(
    'generated_at', now(),
    'kpi', (
      select to_jsonb(k) || jsonb_build_object(
        'declared_sales_count_month', (
          select count(*)::int from public.leads l
          where l.status = 'converted'
            and l.final_price_dzd is not null
            and l.converted_at >= (date_trunc('month', now() at time zone 'Africa/Algiers') at time zone 'Africa/Algiers')
        )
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
        select d, count(*)::int n, count(*) filter (where status = 'converted')::int c from leads_all group by d
      ) x on x.d = days.d
    ),
    'leads_monthly', (
      select coalesce(jsonb_agg(jsonb_build_object('period', months.m, 'value', coalesce(x.n, 0), 'converted', coalesce(x.c, 0)) order by months.m), '[]'::jsonb)
      from months left join (
        select date_trunc('month', d)::date m, count(*)::int n, count(*) filter (where status = 'converted')::int c from leads_all group by 1
      ) x on x.m = months.m
    ),
    'leads_by_source', (
      select coalesce(jsonb_agg(jsonb_build_object('source', s.source, 'value', s.n) order by s.n desc), '[]'::jsonb)
      from (select l.source, count(*)::int n from leads_all l, b where l.d > b.today - 30 group by l.source) s
    ),
    'stock_by_status', (
      select coalesce(jsonb_agg(jsonb_build_object('key', s.status, 'value', s.n)), '[]'::jsonb)
      from (
        select v.status, count(*)::int n from public.vehicles v
        where v.status in ('draft', 'available', 'reserved')
           or (v.status = 'sold' and v.sold_at > now() - interval '30 days')
        group by v.status
      ) s
    ),
    'stock_by_body', (
      select coalesce(jsonb_agg(jsonb_build_object('key', s.body, 'value', s.n) order by s.n desc), '[]'::jsonb)
      from (
        select coalesce(v.body_type, 'other') as body, count(*)::int n from public.vehicles v
        where v.status in ('available', 'reserved')
        group by 1
      ) s
    ),
    'top_by_views', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'vehicle_id', t.vehicle_id, 'reference', vl.reference, 'brand_name', vl.brand_name, 'model_name', vl.model_name,
        'year', vl.year, 'status', vl.status, 'views', t.views, 'leads', coalesce(tl.leads, 0)
      ) order by t.views desc, vl.reference), '[]'::jsonb)
      from (select * from top_views order by views desc limit 10) t
      join vehicle_label vl on vl.id = t.vehicle_id
      left join top_leads tl on tl.vehicle_id = t.vehicle_id
    ),
    'top_by_leads', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'vehicle_id', t.vehicle_id, 'reference', vl.reference, 'brand_name', vl.brand_name, 'model_name', vl.model_name,
        'year', vl.year, 'status', vl.status, 'views', coalesce(tv.views, 0), 'leads', t.leads
      ) order by t.leads desc, vl.reference), '[]'::jsonb)
      from (select * from top_leads order by leads desc limit 10) t
      join vehicle_label vl on vl.id = t.vehicle_id
      left join top_views tv on tv.vehicle_id = t.vehicle_id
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
          'reference', coalesce(al.after ->> 'reference', al.before ->> 'reference', ld.reference, vl.reference),
          'label', case when vl.id is not null then concat_ws(' ', vl.brand_name, vl.model_name, vl.year::text) end,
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
        left join vehicle_label vl on al.entity = 'vehicles' and vl.id = al.entity_id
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

revoke execute on function public.admin_dashboard() from public, anon;
grant execute on function public.admin_dashboard() to authenticated, service_role;
