-- =============================================================================
-- ALLIANCE AUTO 13 — Phase 7 · CRM views, audit trigger on appointments, and
-- atomic lead / appointment workflow RPCs.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Log appointment changes to activity_logs
-- ---------------------------------------------------------------------------
drop trigger if exists log_activity on public.appointments;
create trigger log_activity
  after insert or update or delete on public.appointments
  for each row execute function public.log_activity();

-- ---------------------------------------------------------------------------
-- 2. Summary views (security_invoker = true → caller RLS applies)
-- ---------------------------------------------------------------------------
create or replace view public.admin_leads_summary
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
  l.final_price_dzd,
  l.converted_at,
  l.created_at,
  l.updated_at,
  (select count(*) from public.lead_notes n where n.lead_id = l.id)::int as notes_count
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

grant select on public.admin_leads_summary to authenticated;

create or replace view public.admin_appointments_summary
with (security_invoker = true)
as
select
  a.id,
  a.lead_id,
  l.reference as lead_reference,
  l.status as lead_status,
  l.assigned_to as lead_assigned_to,
  c.full_name as customer_name,
  c.phone as customer_phone,
  a.vehicle_id,
  v.reference as vehicle_reference,
  b.name as vehicle_brand,
  m.name as vehicle_model,
  v.year as vehicle_year,
  a.starts_at,
  a.slot,
  a.status,
  a.staff_id,
  sp.full_name as staff_name,
  a.created_at,
  a.updated_at
from public.appointments a
left join public.leads l on l.id = a.lead_id
left join public.customers c on c.id = l.customer_id
left join public.vehicles v on v.id = coalesce(a.vehicle_id, l.vehicle_id)
left join public.brands b on b.id = v.brand_id
left join public.models m on m.id = v.model_id
left join public.profiles sp on sp.id = coalesce(a.staff_id, l.assigned_to);

grant select on public.admin_appointments_summary to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Atomic lead status transition (lost requires reason, reserved reserves
--    vehicle, converted marks vehicle sold + sets final_price_dzd)
-- ---------------------------------------------------------------------------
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
  v_is_manager boolean;
  v_is_sales boolean;
  v_actor uuid := auth.uid();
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

  update public.leads
     set status = p_status,
         lost_reason = case when p_status = 'lost' then p_lost_reason else null end,
         final_price_dzd = case when p_status = 'converted' then coalesce(p_final_price_dzd, final_price_dzd) else final_price_dzd end,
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
  elsif p_status = 'converted' and v_lead.vehicle_id is not null then
    update public.reservations
       set status = 'converted'
     where vehicle_id = v_lead.vehicle_id and status = 'active';
    update public.vehicles
       set status = 'sold'
     where id = v_lead.vehicle_id and status <> 'sold' and status <> 'archived';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Appointment status transition (confirming advances early leads to
--    test_drive_scheduled)
-- ---------------------------------------------------------------------------
create or replace function public.admin_update_appointment_status(
  p_appointment_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments%rowtype;
  v_is_manager boolean;
begin
  v_is_manager := public.is_privileged() or public.has_role(array['owner', 'admin']);
  if not v_is_manager and not public.has_role(array['sales']) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_status not in ('requested', 'confirmed', 'done', 'no_show', 'cancelled') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;

  select * into v_appt from public.appointments where id = p_appointment_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if not v_is_manager and (v_appt.lead_id is null or not public.can_access_lead(v_appt.lead_id)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.appointments
     set status = p_status,
         staff_id = coalesce(staff_id, auth.uid())
   where id = p_appointment_id;

  if p_status = 'confirmed' and v_appt.lead_id is not null then
    update public.leads
       set status = 'test_drive_scheduled'
     where id = v_appt.lead_id
       and status in ('new', 'contacted', 'negotiating');
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Sanitized timeline for a single lead (accessible to sales on their leads)
-- ---------------------------------------------------------------------------
create or replace function public.admin_lead_timeline(p_lead_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_privileged() and not public.can_access_lead(p_lead_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  return (
    select coalesce(jsonb_agg(item order by created_at desc), '[]'::jsonb)
    from (
      select
        n.id::text as id,
        n.created_at,
        'note'::text as kind,
        pr.full_name as actor_name,
        n.via as channel,
        n.body,
        null::text as status_before,
        null::text as status_after,
        null::text as lost_reason,
        null::bigint as final_price_dzd,
        null::text as appointment_status,
        null::timestamptz as starts_at,
        null::text as slot
      from public.lead_notes n
      left join public.profiles pr on pr.id = n.author_id
      where n.lead_id = p_lead_id

      union all

      select
        al.id::text as id,
        al.created_at,
        'status'::text as kind,
        pr.full_name as actor_name,
        al.actor_channel as channel,
        null::text as body,
        al.before ->> 'status' as status_before,
        al.after ->> 'status' as status_after,
        al.after ->> 'lost_reason' as lost_reason,
        (al.after ->> 'final_price_dzd')::bigint as final_price_dzd,
        null::text as appointment_status,
        null::timestamptz as starts_at,
        null::text as slot
      from public.activity_logs al
      left join public.profiles pr on pr.id = al.actor_id
      where al.entity = 'leads'
        and al.entity_id = p_lead_id
        and (al.action = 'insert' or (al.before ->> 'status') is distinct from (al.after ->> 'status'))

      union all

      select
        a.id::text as id,
        a.created_at,
        'appointment'::text as kind,
        pr.full_name as actor_name,
        'app'::text as channel,
        null::text as body,
        null::text as status_before,
        null::text as status_after,
        null::text as lost_reason,
        null::bigint as final_price_dzd,
        a.status as appointment_status,
        a.starts_at,
        a.slot
      from public.appointments a
      left join public.profiles pr on pr.id = a.staff_id
      where a.lead_id = p_lead_id
    ) item
  );
end;
$$;

revoke execute on function public.admin_update_lead_status(uuid, text, text, bigint, bigint, timestamptz) from public, anon;
revoke execute on function public.admin_update_appointment_status(uuid, text) from public, anon;
revoke execute on function public.admin_lead_timeline(uuid) from public, anon;
grant execute on function public.admin_update_lead_status(uuid, text, text, bigint, bigint, timestamptz) to authenticated, service_role;
grant execute on function public.admin_update_appointment_status(uuid, text) to authenticated, service_role;
grant execute on function public.admin_lead_timeline(uuid) to authenticated, service_role;
