-- =============================================================================
-- ALLIANCE AUTO 13 — Phase 10 · Telegram Assistant RPCs, Reminder dedup &
-- pg_cron schedules (Africa/Algiers).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Track last follow-up / stale-lead reminder timestamp (deduplication)
-- ---------------------------------------------------------------------------
alter table public.leads
  add column if not exists last_reminder_at timestamptz;

create index if not exists leads_reminder_idx
  on public.leads (status, follow_up_at, created_at)
  where status not in ('converted', 'lost');

-- ---------------------------------------------------------------------------
-- 2. Admin UI RPCs for Telegram account linking & revocation
--    Never grant SELECT on telegram_links / telegram_link_codes directly.
-- ---------------------------------------------------------------------------
create or replace function public.admin_generate_telegram_code()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_num int;
  v_code text;
  v_hash text;
  v_expires timestamptz := now() + interval '10 minutes';
begin
  select p.role into v_role
    from public.profiles p
   where p.id = v_uid and p.is_active;

  if v_role is null or v_role not in ('owner', 'admin', 'sales') then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- Invalidate previous unused codes for this user
  update public.telegram_link_codes
     set used_at = now()
   where user_id = v_uid
     and used_at is null;

  -- Random 6-digit numeric code (000000..999999) hashed as lowercase SHA-256 hex
  v_num := abs((('x' || substr(md5(gen_random_uuid()::text || clock_timestamp()::text), 1, 8))::bit(32)::int)) % 1000000;
  v_code := lpad(v_num::text, 6, '0');
  v_hash := encode(sha256(convert_to(v_code, 'UTF8')), 'hex');

  insert into public.telegram_link_codes (code_hash, user_id, expires_at)
  values (v_hash, v_uid, v_expires);

  return jsonb_build_object(
    'code', v_code,
    'expires_at', v_expires
  );
end;
$$;

create or replace function public.admin_list_telegram_links()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_rows jsonb;
begin
  select p.role into v_role
    from public.profiles p
   where p.id = v_uid and p.is_active;

  if v_role is null or v_role not in ('owner', 'admin', 'sales') then
    return '[]'::jsonb;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', l.id,
        'user_id', l.user_id,
        'full_name', p.full_name,
        'role', p.role,
        'telegram_user_id', l.telegram_user_id,
        'linked_at', l.linked_at
      )
      order by l.linked_at desc
    ),
    '[]'::jsonb
  )
  into v_rows
  from public.telegram_links l
  join public.profiles p on p.id = l.user_id
  where l.revoked_at is null
    and (v_role = 'owner' or l.user_id = v_uid);

  return v_rows;
end;
$$;

create or replace function public.admin_revoke_telegram_link(p_link_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_link public.telegram_links%rowtype;
begin
  select p.role into v_role
    from public.profiles p
   where p.id = v_uid and p.is_active;

  if v_role is null or v_role not in ('owner', 'admin', 'sales') then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_link from public.telegram_links where id = p_link_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if v_role <> 'owner' and v_link.user_id <> v_uid then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if v_link.revoked_at is null then
    update public.telegram_links
       set revoked_at = now()
     where id = p_link_id;

    insert into public.activity_logs (actor_id, actor_channel, entity, entity_id, action, before, after)
    values (
      v_uid,
      'app',
      'telegram_links',
      p_link_id,
      'revoke',
      jsonb_build_object('user_id', v_link.user_id, 'revoked_at', null),
      jsonb_build_object('user_id', v_link.user_id, 'revoked_at', now())
    );
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Service-role RPCs for telegram-webhook (/lier & pending action execution)
-- ---------------------------------------------------------------------------
create or replace function public.telegram_link_by_code(
  p_code_hash text,
  p_telegram_user_id bigint,
  p_chat_id bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code public.telegram_link_codes%rowtype;
  v_profile public.profiles%rowtype;
  v_link_id uuid;
begin
  if not public.is_privileged() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_code
    from public.telegram_link_codes
   where code_hash = p_code_hash
     and used_at is null
     and expires_at > now()
   for update;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'invalid_or_expired');
  end if;

  select * into v_profile
    from public.profiles
   where id = v_code.user_id
     and is_active;

  if not found or v_profile.role not in ('owner', 'admin', 'sales') then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;

  update public.telegram_link_codes
     set used_at = now()
   where id = v_code.id;

  -- Revoke any prior active link for the same Telegram user id to uphold unique index
  update public.telegram_links
     set revoked_at = now()
   where telegram_user_id = p_telegram_user_id
     and revoked_at is null;

  insert into public.telegram_links (user_id, telegram_user_id, chat_id)
  values (v_profile.id, p_telegram_user_id, p_chat_id)
  returning id into v_link_id;

  insert into public.activity_logs (actor_id, actor_channel, entity, entity_id, action, after)
  values (
    v_profile.id,
    'telegram',
    'telegram_links',
    v_link_id,
    'link',
    jsonb_build_object('user_id', v_profile.id, 'telegram_user_id', p_telegram_user_id)
  );

  return jsonb_build_object(
    'ok', true,
    'user_id', v_profile.id,
    'role', v_profile.role,
    'language', v_profile.language,
    'full_name', v_profile.full_name
  );
end;
$$;

create or replace function public.telegram_execute_pending_action(
  p_action_id uuid,
  p_telegram_user_id bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pending public.telegram_pending_actions%rowtype;
  v_link public.telegram_links%rowtype;
  v_profile public.profiles%rowtype;
  v_lead public.leads%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_note_id uuid;
  v_ref text := null;
  v_body text;
  v_status text;
  v_reason text;
  v_followup timestamptz;
begin
  if not public.is_privileged() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_link
    from public.telegram_links
   where telegram_user_id = p_telegram_user_id
     and revoked_at is null
   limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'unlinked');
  end if;

  select * into v_profile
    from public.profiles
   where id = v_link.user_id
     and is_active;

  if not found or v_profile.role not in ('owner', 'admin') then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;

  select * into v_pending
    from public.telegram_pending_actions
   where id = p_action_id
   for update;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  if v_pending.user_id <> v_profile.id then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;

  if v_pending.consumed_at is not null then
    return jsonb_build_object('ok', false, 'reason', 'already_consumed');
  end if;

  if v_pending.expires_at <= now() then
    return jsonb_build_object('ok', false, 'reason', 'expired');
  end if;

  -- Tag every trigger log inside this transaction with actor_channel = 'telegram'
  perform set_config('app.actor_id', v_profile.id::text, true);
  perform set_config('app.actor_channel', 'telegram', true);

  if v_pending.action = 'add_lead_note' then
    v_body := trim(coalesce(v_pending.params ->> 'body', ''));
    select * into v_lead from public.leads where id = (v_pending.params ->> 'lead_id')::uuid;
    if not found or v_body = '' then
      return jsonb_build_object('ok', false, 'reason', 'invalid');
    end if;
    insert into public.lead_notes (lead_id, author_id, body, via)
    values (v_lead.id, v_profile.id, v_body, 'telegram')
    returning id into v_note_id;
    v_ref := v_lead.reference;

  elsif v_pending.action = 'update_lead_status' then
    v_status := v_pending.params ->> 'status';
    v_reason := v_pending.params ->> 'reason';
    select * into v_lead from public.leads where id = (v_pending.params ->> 'lead_id')::uuid;
    if not found then
      return jsonb_build_object('ok', false, 'reason', 'not_found');
    end if;
    perform public.admin_update_lead_status(
      v_lead.id,
      v_status,
      v_reason,
      (v_pending.params ->> 'final_price_dzd')::bigint,
      null,
      null
    );
    v_ref := v_lead.reference;

  elsif v_pending.action = 'set_follow_up' then
    v_followup := (v_pending.params ->> 'follow_up_at')::timestamptz;
    select * into v_lead from public.leads where id = (v_pending.params ->> 'lead_id')::uuid for update;
    if not found then
      return jsonb_build_object('ok', false, 'reason', 'not_found');
    end if;
    update public.leads
       set follow_up_at = v_followup
     where id = v_lead.id;
    v_ref := v_lead.reference;

  elsif v_pending.action = 'update_vehicle_status' then
    v_status := v_pending.params ->> 'status';
    if v_status not in ('draft', 'available', 'reserved', 'sold', 'archived') then
      return jsonb_build_object('ok', false, 'reason', 'invalid');
    end if;
    select * into v_vehicle from public.vehicles where id = (v_pending.params ->> 'vehicle_id')::uuid for update;
    if not found then
      return jsonb_build_object('ok', false, 'reason', 'not_found');
    end if;
    update public.vehicles
       set status = v_status
     where id = v_vehicle.id;
    v_ref := v_vehicle.reference;

  else
    return jsonb_build_object('ok', false, 'reason', 'unknown_action');
  end if;

  update public.telegram_pending_actions
     set consumed_at = now()
   where id = v_pending.id;

  return jsonb_build_object(
    'ok', true,
    'action', v_pending.action,
    'reference', v_ref,
    'language', v_profile.language
  );
end;
$$;

-- Grants: UI RPCs for authenticated staff only; internal RPCs for service_role only.
revoke execute on function public.admin_generate_telegram_code() from public, anon;
revoke execute on function public.admin_list_telegram_links() from public, anon;
revoke execute on function public.admin_revoke_telegram_link(uuid) from public, anon;
revoke execute on function public.telegram_link_by_code(text, bigint, bigint) from public, anon, authenticated;
revoke execute on function public.telegram_execute_pending_action(uuid, bigint) from public, anon, authenticated;

grant execute on function public.admin_generate_telegram_code() to authenticated, service_role;
grant execute on function public.admin_list_telegram_links() to authenticated, service_role;
grant execute on function public.admin_revoke_telegram_link(uuid) to authenticated, service_role;
grant execute on function public.telegram_link_by_code(text, bigint, bigint) to service_role;
grant execute on function public.telegram_execute_pending_action(uuid, bigint) to service_role;

-- ---------------------------------------------------------------------------
-- 4. pg_cron + pg_net schedules (Africa/Algiers is UTC+1 year-round, no DST)
--    19:00 UTC = 20:00 Africa/Algiers. Gracefully skipped on PGlite / local SQL.
-- ---------------------------------------------------------------------------
do $$
declare
  v_edge_url text;
  v_secret text;
begin
  -- Read Vault secrets on hosted Supabase if configured
  begin
    select decrypted_secret into v_edge_url from vault.decrypted_secrets where name = 'aa13_supabase_url' limit 1;
    select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'aa13_cron_secret' limit 1;
  exception when undefined_table or invalid_schema_name or insufficient_privilege then
    v_edge_url := null;
    v_secret := null;
  end;

  if coalesce(v_edge_url, '') <> '' and coalesce(v_secret, '') <> '' then
    perform cron.unschedule(jobname) from cron.job
     where jobname in ('aa13-daily-summary', 'aa13-weekly-summary', 'aa13-follow-up-reminders');

    perform cron.schedule(
      'aa13-daily-summary',
      '0 19 * * *',
      format(
        $cmd$select net.http_post(url := %L || '/functions/v1/daily-summary', headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || %L), body := '{}'::jsonb);$cmd$,
        v_edge_url, v_secret
      )
    );

    perform cron.schedule(
      'aa13-weekly-summary',
      '0 19 * * 0',
      format(
        $cmd$select net.http_post(url := %L || '/functions/v1/weekly-summary', headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || %L), body := '{}'::jsonb);$cmd$,
        v_edge_url, v_secret
      )
    );

    perform cron.schedule(
      'aa13-follow-up-reminders',
      '*/30 * * * *',
      format(
        $cmd$select net.http_post(url := %L || '/functions/v1/follow-up-reminders', headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || %L), body := '{}'::jsonb);$cmd$,
        v_edge_url, v_secret
      )
    );
  end if;
exception when undefined_function or invalid_schema_name or insufficient_privilege then
  null;
end;
$$;
