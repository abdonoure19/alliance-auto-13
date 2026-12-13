-- =============================================================================
-- ALLIANCE AUTO 13 — Phase 1 · 05 · Storage buckets & policies
-- Public buckets are served through /storage/v1/object/public/... without a
-- SELECT policy, so listing their content stays impossible for anon.
-- Files are named by UUID by the upload code (EXIF/GPS stripped in the browser).
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('vehicle-media', 'vehicle-media', true, 104857600,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4']),
  ('site-media', 'site-media', true, 20971520,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']),
  ('private-docs', 'private-docs', false, 20971520, null)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "vehicle-media staff read" on storage.objects;
drop policy if exists "vehicle-media staff insert" on storage.objects;
drop policy if exists "vehicle-media staff update" on storage.objects;
drop policy if exists "vehicle-media staff delete" on storage.objects;
drop policy if exists "site-media content read" on storage.objects;
drop policy if exists "site-media content insert" on storage.objects;
drop policy if exists "site-media content update" on storage.objects;
drop policy if exists "site-media content delete" on storage.objects;
drop policy if exists "private-docs staff read" on storage.objects;
drop policy if exists "private-docs staff insert" on storage.objects;
drop policy if exists "private-docs managers update" on storage.objects;
drop policy if exists "private-docs managers delete" on storage.objects;

-- vehicle-media: owner/admin manage vehicle photos and videos
create policy "vehicle-media staff read" on storage.objects for select to authenticated
  using (bucket_id = 'vehicle-media' and public.is_staff());
create policy "vehicle-media staff insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'vehicle-media' and public.has_role(array['owner', 'admin']));
create policy "vehicle-media staff update" on storage.objects for update to authenticated
  using (bucket_id = 'vehicle-media' and public.has_role(array['owner', 'admin']))
  with check (bucket_id = 'vehicle-media' and public.has_role(array['owner', 'admin']));
create policy "vehicle-media staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'vehicle-media' and public.has_role(array['owner', 'admin']));

-- site-media: content / admin / owner (banners, thumbnails, logo, about photos)
create policy "site-media content read" on storage.objects for select to authenticated
  using (bucket_id = 'site-media' and public.has_role(array['owner', 'admin', 'content']));
create policy "site-media content insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and public.has_role(array['owner', 'admin', 'content']));
create policy "site-media content update" on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and public.has_role(array['owner', 'admin', 'content']))
  with check (bucket_id = 'site-media' and public.has_role(array['owner', 'admin', 'content']));
create policy "site-media content delete" on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and public.has_role(array['owner', 'admin', 'content']));

-- private-docs: staff only
create policy "private-docs staff read" on storage.objects for select to authenticated
  using (bucket_id = 'private-docs' and public.is_staff());
create policy "private-docs staff insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'private-docs' and public.is_staff());
create policy "private-docs managers update" on storage.objects for update to authenticated
  using (bucket_id = 'private-docs' and public.has_role(array['owner', 'admin']))
  with check (bucket_id = 'private-docs' and public.has_role(array['owner', 'admin']));
create policy "private-docs managers delete" on storage.objects for delete to authenticated
  using (bucket_id = 'private-docs' and public.has_role(array['owner', 'admin']));
