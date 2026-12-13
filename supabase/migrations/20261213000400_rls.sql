-- =============================================================================
-- ALLIANCE AUTO 13 — Phase 1 · 04 · Grants + Row Level Security
--
-- Permissions matrix (CLAUDE.md §6):
--   owner   everything
--   admin   everything except changing / removing the owner
--   sales   read vehicles, edit price + status only; leads assigned to them or
--           unassigned; own notes; no delete; no settings
--   content content section (testimonials, social, banners, homepage texts)
--   anon    SELECT on public data only — never INSERT/UPDATE/DELETE
--   service role: telegram_*, INSERT into leads / customers / analytics_events
--                 (bypasses RLS; used only by Edge Functions)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Table privileges (defence in depth; RLS below is the real filter)
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- anon: read-only on public tables (rows filtered by RLS)
grant select on public.wilayas, public.brands, public.models, public.features,
  public.vehicle_images, public.vehicle_videos, public.vehicle_features,
  public.testimonials, public.social_content, public.banners
  to anon;

-- anon: vehicles without internal columns (created_by)
grant select (
  id, reference, slug, brand_id, model_id, version, year, condition, mileage_km, fuel,
  transmission, body_type, power_hp, engine, color_ext, color_int, doors, seats, origin,
  first_hand, wilaya_code, price_dzd, price_type, status, is_featured, description_fr,
  description_ar, inspection_points, published_at, sold_at, archived_at, is_demo,
  created_at, updated_at
) on public.vehicles to anon;

-- anon: public columns of site_settings only
grant select (
  id, business_name, logo_path, phone, whatsapp, email, address_fr, address_ar, wilaya_code,
  map_url, hours, socials, default_language, demo_mode, homepage, pages, financing_note_enabled
) on public.site_settings to anon;

grant select on public.public_vehicles, public.public_site_settings to anon, authenticated;

-- authenticated: no direct access to Telegram tables or to inserting leads/events
revoke all on public.telegram_links, public.telegram_link_codes, public.telegram_pending_actions from authenticated;
revoke insert on public.leads, public.customers, public.analytics_events from authenticated;
-- Logs are written by triggers only
revoke insert, update, delete on public.activity_logs from authenticated;
revoke update, delete on public.analytics_events from authenticated;

-- Functions: no RPC abuse of sequences or trigger functions by anon
revoke execute on function public.next_vehicle_reference(), public.next_lead_reference() from public, anon;
grant execute on function public.next_vehicle_reference(), public.next_lead_reference() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Enable RLS on every table
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'wilayas', 'brands', 'models', 'features', 'profiles', 'vehicles', 'vehicle_images',
    'vehicle_videos', 'vehicle_features', 'customers', 'leads', 'lead_notes', 'appointments',
    'reservations', 'testimonials', 'social_content', 'banners', 'site_settings',
    'notifications', 'push_subscriptions', 'activity_logs', 'analytics_events',
    'telegram_links', 'telegram_link_codes', 'telegram_pending_actions'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    -- No FORCE: the table owner (postgres) must bypass RLS so SECURITY DEFINER helpers
    -- (has_role, vehicle_is_public…) and the seed can read/write.
  end loop;
end;
$$;

-- Drop every existing policy on our tables so this file stays re-runnable
do $$
declare
  r record;
begin
  for r in
    select policyname, tablename from pg_policies where schemaname = 'public'
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Reference data: public read, owner/admin write
-- ---------------------------------------------------------------------------
create policy wilayas_read on public.wilayas for select to anon, authenticated using (true);
create policy wilayas_write on public.wilayas for all to authenticated
  using (public.has_role(array['owner', 'admin'])) with check (public.has_role(array['owner', 'admin']));

create policy brands_read on public.brands for select to anon, authenticated
  using (is_active or public.is_staff());
create policy brands_write on public.brands for all to authenticated
  using (public.has_role(array['owner', 'admin'])) with check (public.has_role(array['owner', 'admin']));

create policy models_read on public.models for select to anon, authenticated
  using (is_active or public.is_staff());
create policy models_write on public.models for all to authenticated
  using (public.has_role(array['owner', 'admin'])) with check (public.has_role(array['owner', 'admin']));

create policy features_read on public.features for select to anon, authenticated using (true);
create policy features_write on public.features for all to authenticated
  using (public.has_role(array['owner', 'admin'])) with check (public.has_role(array['owner', 'admin']));

-- ---------------------------------------------------------------------------
-- 4. Profiles
-- ---------------------------------------------------------------------------
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff());
-- Self-edit (role / is_active changes are blocked by guard_profile_update)
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_update_managers on public.profiles for update to authenticated
  using (public.has_role(array['owner', 'admin'])) with check (public.has_role(array['owner', 'admin']));
-- No insert (trigger on auth.users) and no delete (deactivate instead)

-- ---------------------------------------------------------------------------
-- 5. Vehicles & media
-- ---------------------------------------------------------------------------
create policy vehicles_read_public on public.vehicles for select to anon, authenticated
  using (public.is_vehicle_public(status, sold_at, is_demo));
create policy vehicles_read_staff on public.vehicles for select to authenticated
  using (public.is_staff());
create policy vehicles_insert on public.vehicles for insert to authenticated
  with check (public.has_role(array['owner', 'admin']));
-- Sales may update, but vehicle_before_write limits them to price + status
create policy vehicles_update on public.vehicles for update to authenticated
  using (public.has_role(array['owner', 'admin', 'sales']))
  with check (public.has_role(array['owner', 'admin', 'sales']));
-- "Delete" = archive. Hard delete (purge) only by the owner, 30 days after archiving.
create policy vehicles_delete on public.vehicles for delete to authenticated
  using (public.has_role(array['owner']) and status = 'archived' and archived_at < now() - interval '30 days');

create policy vehicle_images_read on public.vehicle_images for select to anon, authenticated
  using (public.vehicle_is_public(vehicle_id) or public.is_staff());
create policy vehicle_images_write on public.vehicle_images for all to authenticated
  using (public.has_role(array['owner', 'admin'])) with check (public.has_role(array['owner', 'admin']));

create policy vehicle_videos_read on public.vehicle_videos for select to anon, authenticated
  using (public.vehicle_is_public(vehicle_id) or public.is_staff());
create policy vehicle_videos_write on public.vehicle_videos for all to authenticated
  using (public.has_role(array['owner', 'admin'])) with check (public.has_role(array['owner', 'admin']));

create policy vehicle_features_read on public.vehicle_features for select to anon, authenticated
  using (public.vehicle_is_public(vehicle_id) or public.is_staff());
create policy vehicle_features_write on public.vehicle_features for all to authenticated
  using (public.has_role(array['owner', 'admin'])) with check (public.has_role(array['owner', 'admin']));

-- ---------------------------------------------------------------------------
-- 6. CRM (staff only; inserts of leads/customers come from submit-lead)
-- ---------------------------------------------------------------------------
create policy customers_read on public.customers for select to authenticated
  using (public.can_access_customer(id));
create policy customers_update on public.customers for update to authenticated
  using (public.can_access_customer(id)) with check (public.can_access_customer(id));
create policy customers_delete on public.customers for delete to authenticated
  using (public.has_role(array['owner', 'admin']));

create policy leads_read on public.leads for select to authenticated
  using (
    public.has_role(array['owner', 'admin'])
    or (public.has_role(array['sales']) and (assigned_to = auth.uid() or assigned_to is null))
  );
-- Sales may take an unassigned lead (assign it to themself) and update their own leads,
-- never hand them to someone else.
create policy leads_update on public.leads for update to authenticated
  using (
    public.has_role(array['owner', 'admin'])
    or (public.has_role(array['sales']) and (assigned_to = auth.uid() or assigned_to is null))
  )
  with check (
    public.has_role(array['owner', 'admin'])
    or (public.has_role(array['sales']) and assigned_to = auth.uid())
  );
create policy leads_delete on public.leads for delete to authenticated
  using (public.has_role(array['owner', 'admin']));

create policy lead_notes_read on public.lead_notes for select to authenticated
  using (public.can_access_lead(lead_id));
create policy lead_notes_insert on public.lead_notes for insert to authenticated
  with check (public.can_access_lead(lead_id) and author_id = auth.uid());
create policy lead_notes_update on public.lead_notes for update to authenticated
  using (author_id = auth.uid() or public.has_role(array['owner', 'admin']))
  with check (author_id = auth.uid() or public.has_role(array['owner', 'admin']));
create policy lead_notes_delete on public.lead_notes for delete to authenticated
  using (author_id = auth.uid() or public.has_role(array['owner', 'admin']));

create policy appointments_read on public.appointments for select to authenticated
  using (public.has_role(array['owner', 'admin']) or (lead_id is not null and public.can_access_lead(lead_id)));
create policy appointments_insert on public.appointments for insert to authenticated
  with check (public.has_role(array['owner', 'admin']) or (lead_id is not null and public.can_access_lead(lead_id)));
create policy appointments_update on public.appointments for update to authenticated
  using (public.has_role(array['owner', 'admin']) or (lead_id is not null and public.can_access_lead(lead_id)))
  with check (public.has_role(array['owner', 'admin']) or (lead_id is not null and public.can_access_lead(lead_id)));
create policy appointments_delete on public.appointments for delete to authenticated
  using (public.has_role(array['owner', 'admin']));

create policy reservations_read on public.reservations for select to authenticated
  using (public.has_role(array['owner', 'admin', 'sales']));
create policy reservations_insert on public.reservations for insert to authenticated
  with check (
    public.has_role(array['owner', 'admin'])
    or (public.has_role(array['sales']) and (lead_id is null or public.can_access_lead(lead_id)))
  );
create policy reservations_update on public.reservations for update to authenticated
  using (public.has_role(array['owner', 'admin']) or (public.has_role(array['sales']) and created_by = auth.uid()))
  with check (public.has_role(array['owner', 'admin']) or (public.has_role(array['sales']) and created_by = auth.uid()));
create policy reservations_delete on public.reservations for delete to authenticated
  using (public.has_role(array['owner', 'admin']));

-- ---------------------------------------------------------------------------
-- 7. Content: public read of published rows; content/admin/owner write
-- ---------------------------------------------------------------------------
create policy testimonials_read on public.testimonials for select to anon, authenticated
  using (is_published or public.has_role(array['owner', 'admin', 'content']));
create policy testimonials_write on public.testimonials for all to authenticated
  using (public.has_role(array['owner', 'admin', 'content']))
  with check (public.has_role(array['owner', 'admin', 'content']));

create policy social_content_read on public.social_content for select to anon, authenticated
  using (
    (is_published and (not is_demo or public.demo_mode()))
    or public.has_role(array['owner', 'admin', 'content'])
  );
create policy social_content_write on public.social_content for all to authenticated
  using (public.has_role(array['owner', 'admin', 'content']))
  with check (public.has_role(array['owner', 'admin', 'content']));

create policy banners_read on public.banners for select to anon, authenticated
  using (
    (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))
    or public.has_role(array['owner', 'admin', 'content'])
  );
create policy banners_write on public.banners for all to authenticated
  using (public.has_role(array['owner', 'admin', 'content']))
  with check (public.has_role(array['owner', 'admin', 'content']));

-- Single settings row: readable by everyone (anon limited to public columns by grant);
-- owner/admin edit everything, content only homepage/pages/socials (trigger guard).
create policy site_settings_read on public.site_settings for select to anon, authenticated using (true);
create policy site_settings_update on public.site_settings for update to authenticated
  using (public.has_role(array['owner', 'admin', 'content']))
  with check (public.has_role(array['owner', 'admin', 'content']));

-- ---------------------------------------------------------------------------
-- 8. Notifications: own rows (created by Edge Functions)
-- ---------------------------------------------------------------------------
create policy notifications_read_own on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_update_own on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete_own on public.notifications for delete to authenticated
  using (user_id = auth.uid());

create policy push_subscriptions_own on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_staff());

-- ---------------------------------------------------------------------------
-- 9. Logs & analytics: read by owner/admin only (writes: triggers / track-event)
-- ---------------------------------------------------------------------------
create policy activity_logs_read on public.activity_logs for select to authenticated
  using (public.has_role(array['owner', 'admin']));

create policy analytics_events_read on public.analytics_events for select to authenticated
  using (public.has_role(array['owner', 'admin']));

-- ---------------------------------------------------------------------------
-- 10. Telegram tables: RLS on, no policy → service role only
-- ---------------------------------------------------------------------------
