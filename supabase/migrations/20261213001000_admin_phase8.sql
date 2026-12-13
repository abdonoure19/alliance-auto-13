-- =============================================================================
-- ALLIANCE AUTO 13 — Phase 8 · Content, Analytics report, Settings guard &
-- Demo purge.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Track first contact timestamp on leads for average first-response time
-- ---------------------------------------------------------------------------
alter table public.leads
  add column if not exists first_contacted_at timestamptz;

create or replace function public.lead_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status <> 'new' and new.first_contacted_at is null and (tg_op = 'INSERT' or old.status = 'new') then
    new.first_contacted_at := coalesce(new.first_contacted_at, now());
  end if;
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

-- ---------------------------------------------------------------------------
-- 2. Tighten site_settings guard:
--    * owner (or privileged): all columns
--    * admin / content: homepage, pages, socials only (identity/contacts/hours/demo_mode = owner only)
--    * sales: forbidden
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
  if public.is_privileged() or public.has_role(array['owner']) then
    return new;
  end if;
  if public.has_role(array['admin', 'content'])
     and (to_jsonb(new) - v_content_cols) is not distinct from (to_jsonb(old) - v_content_cols) then
    return new;
  end if;
  raise exception 'forbidden_settings_change' using errcode = '42501';
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Purge all demo data (owner only)
-- ---------------------------------------------------------------------------
create or replace function public.admin_purge_demo_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_vehicles int;
  v_social int;
begin
  if not public.is_privileged() and not public.has_role(array['owner']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  delete from public.vehicles where is_demo;
  get diagnostics v_vehicles = row_count;

  delete from public.social_content where is_demo;
  get diagnostics v_social = row_count;

  update public.site_settings set demo_mode = false where id = 1;

  insert into public.activity_logs (actor_id, actor_channel, entity, entity_id, action, after)
  values (
    auth.uid(),
    'app',
    'site_settings',
    null,
    'purge_demo',
    jsonb_build_object('vehicles_deleted', v_vehicles, 'social_deleted', v_social)
  );

  return jsonb_build_object(
    'vehicles_deleted', v_vehicles,
    'social_deleted', v_social,
    'total_deleted', v_vehicles + v_social
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Role-scoped detailed analytics report
--    * owner / admin: full traffic + CRM funnel + declared sales
--    * sales: own leads/conversions/funnel/response time only (no global traffic)
--    * content: traffic & top viewed vehicles + content counts only (no leads/sales)
-- ---------------------------------------------------------------------------
create or replace function public.admin_analytics_report(
  p_start timestamptz default now() - interval '30 days',
  p_end timestamptz default now()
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
    where e.occurred_at >= p_start and e.occurred_at <= p_end;
  end if;

  -- Lead & conversion metrics (owner/admin = all, sales = own assigned leads)
  if v_is_full or v_is_sales then
    select
      count(*)::int,
      count(*) filter (where l.status <> 'new')::int,
      count(*) filter (where l.status = 'converted')::int,
      count(*) filter (where l.type = 'test_drive')::int,
      coalesce(sum(l.final_price_dzd) filter (where l.status = 'converted' and l.final_price_dzd is not null), 0)::bigint,
      round(avg(extract(epoch from (l.first_contacted_at - l.created_at)) / 60.0) filter (where l.first_contacted_at is not null), 1)
    into v_leads_total, v_leads_contacted, v_leads_converted, v_test_drives, v_declared_sales_dzd, v_avg_response_min
    from public.leads l
    where l.created_at >= p_start and l.created_at <= p_end
      and (v_is_full or l.assigned_to = v_uid);

    select coalesce(jsonb_agg(jsonb_build_object('type', s.type, 'value', s.n) order by s.n desc), '[]'::jsonb)
    into v_forms_by_type
    from (
      select l.type, count(*)::int n
      from public.leads l
      where l.created_at >= p_start and l.created_at <= p_end
        and (v_is_full or l.assigned_to = v_uid)
      group by l.type
    ) s;

    select coalesce(jsonb_agg(jsonb_build_object('source', s.source, 'value', s.n, 'converted', s.c) order by s.n desc), '[]'::jsonb)
    into v_leads_by_source
    from (
      select l.source, count(*)::int n, count(*) filter (where l.status = 'converted')::int c
      from public.leads l
      where l.created_at >= p_start and l.created_at <= p_end
        and (v_is_full or l.assigned_to = v_uid)
      group by l.source
    ) s;
  end if;

  -- Top vehicles (views for owner/admin/content; leads for owner/admin/sales)
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  into v_top_vehicles
  from (
    select
      v.id as vehicle_id,
      v.reference,
      b.name as brand_name,
      m.name as model_name,
      v.year,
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
      and (
        ((v_is_full or v_is_content) and coalesce(ev.views, 0) > 0)
        or ((v_is_full or v_is_sales) and coalesce(ld.leads, 0) > 0)
      )
    order by views desc, leads desc
    limit 10
  ) t;

  return jsonb_build_object(
    'role', v_role,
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

revoke execute on function public.admin_purge_demo_data() from public, anon;
revoke execute on function public.admin_analytics_report(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_purge_demo_data() to authenticated, service_role;
grant execute on function public.admin_analytics_report(timestamptz, timestamptz) to authenticated, service_role;
