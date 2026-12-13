-- ===========================================================================
-- ALLIANCE AUTO 13 — Phase 4 · Leads & analytics backend
-- Called ONLY by the Edge Functions submit-lead / track-event with the service role,
-- after zod validation. anon / authenticated can execute none of these.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Rate limiting: sliding window on hashed keys (salted SHA-256 of IP / phone).
-- Never stores a raw IP or phone number.
-- ---------------------------------------------------------------------------
create table if not exists public.rate_limit_hits (
  id        bigint generated always as identity primary key,
  bucket    text not null check (char_length(bucket) <= 32),
  key_hash  text not null check (char_length(key_hash) <= 128),
  hit_at    timestamptz not null default now()
);
create index if not exists rate_limit_hits_key_idx on public.rate_limit_hits (bucket, key_hash, hit_at desc);
alter table public.rate_limit_hits enable row level security;
revoke all on public.rate_limit_hits from anon, authenticated;

-- Returns true and records the hit when under the limit, false otherwise.
create or replace function public.check_rate_limit(p_bucket text, p_key_hash text, p_max int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  -- Serialise concurrent requests for the same key
  perform pg_advisory_xact_lock(hashtext(p_bucket || ':' || p_key_hash));
  -- Housekeeping: nothing needs to be kept longer than a day
  delete from public.rate_limit_hits where hit_at < now() - interval '1 day' and bucket = p_bucket and key_hash = p_key_hash;
  if random() < 0.01 then
    delete from public.rate_limit_hits where hit_at < now() - interval '1 day';
  end if;

  select count(*) into v_count
  from public.rate_limit_hits
  where bucket = p_bucket and key_hash = p_key_hash
    and hit_at > now() - make_interval(secs => p_window_seconds);
  if v_count >= p_max then
    return false;
  end if;
  insert into public.rate_limit_hits (bucket, key_hash) values (p_bucket, p_key_hash);
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- submit_lead: one transaction — customer upsert (dedup by normalised phone),
-- lead, test-drive appointment, in-app notifications for the staff.
-- Input is already validated by the Edge Function (zod); constraints still apply.
-- ---------------------------------------------------------------------------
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
begin
  -- Only vehicles the public can actually see may be attached to a lead
  if nullif(p ->> 'vehicle_id', '') is not null then
    select v.id, v.reference
      into v_vehicle_id, v_vehicle_ref
      from public.vehicles v
     where v.id = (p ->> 'vehicle_id')::uuid
       and public.is_vehicle_public(v.status, v.sold_at, v.is_demo);
  end if;

  -- Customer: deduplicated by normalised phone (+213…). A second request from the
  -- same number creates a new lead attached to the same customer.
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

  insert into public.leads (customer_id, vehicle_id, type, source, utm, message, language, session_id)
  values (
    v_customer_id,
    v_vehicle_id,
    v_type,
    coalesce(p ->> 'source', 'direct'),
    coalesce(p -> 'utm', '{}'::jsonb),
    nullif(p ->> 'message', ''),
    coalesce(p ->> 'language', 'fr'),
    nullif(p ->> 'session_id', '')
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

  -- In-app notification for active owner / admin / sales who keep "new_lead" in-app.
  -- Light click leads (whatsapp_click / phone_click) do not notify: the conversation
  -- happens on WhatsApp / phone and they are visible in the CRM.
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

-- ---------------------------------------------------------------------------
-- record_events: batch insert of analytics events. Unknown / non-public vehicle ids
-- are dropped (set to null) instead of failing the whole batch.
-- ---------------------------------------------------------------------------
create or replace function public.record_events(p_events jsonb)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 50 then
    raise exception 'invalid_events_batch';
  end if;
  insert into public.analytics_events (occurred_at, session_id, event, vehicle_id, path, referrer, source, language, device, props)
  select
    coalesce(least(e.occurred_at, now()), now()),
    e.session_id,
    e.event,
    v.id,
    left(e.path, 300),
    left(e.referrer, 300),
    e.source,
    e.language,
    e.device,
    coalesce(e.props, '{}'::jsonb)
  from jsonb_to_recordset(p_events) as e(
    occurred_at timestamptz, session_id text, event text, vehicle_id uuid, path text,
    referrer text, source text, language text, device text, props jsonb
  )
  left join public.vehicles v on v.id = e.vehicle_id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Service role only
revoke execute on function public.check_rate_limit(text, text, int, int) from public, anon, authenticated;
revoke execute on function public.submit_lead(jsonb) from public, anon, authenticated;
revoke execute on function public.record_events(jsonb) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, text, int, int) to service_role;
grant execute on function public.submit_lead(jsonb) to service_role;
grant execute on function public.record_events(jsonb) to service_role;
