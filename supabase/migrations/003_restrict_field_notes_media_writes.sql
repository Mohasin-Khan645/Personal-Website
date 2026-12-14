begin;

-- Remove the existing permissive admin delete policy for this bucket.
drop policy if exists "Admin can delete field notes media"
  on storage.objects;

-- Restrictive policies are ANDed with permissive policies, so a separate broad
-- permissive policy cannot grant non-admin writes to this bucket.
drop policy if exists "Restrict field notes media inserts to CMS admin"
  on storage.objects;
create policy "Restrict field notes media inserts to CMS admin"
  on storage.objects
  as restrictive
  for insert
  to public
  with check (
    bucket_id <> 'field-notes-media'
    or public.is_cms_admin()
  );

drop policy if exists "Restrict field notes media updates to CMS admin"
  on storage.objects;
create policy "Restrict field notes media updates to CMS admin"
  on storage.objects
  as restrictive
  for update
  to public
  using (
    bucket_id <> 'field-notes-media'
    or public.is_cms_admin()
  )
  with check (
    bucket_id <> 'field-notes-media'
    or public.is_cms_admin()
  );

-- Deny deletion from this bucket even if another permissive policy allows it.
drop policy if exists "Deny field notes media deletes"
  on storage.objects;
create policy "Deny field notes media deletes"
  on storage.objects
  as restrictive
  for delete
  to public
  using (
    bucket_id <> 'field-notes-media'
  );

commit;
