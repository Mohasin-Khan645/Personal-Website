create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Main table: posts
-- ----------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  excerpt text not null default '',
  content jsonb not null default '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb,
  category text not null default 'Engineering Thoughts',
  tags text[] not null default '{}',
  cover_image text,
  reading_time integer not null default 1 check (reading_time >= 1),
  status text not null default 'DRAFT' check (status in ('DRAFT', 'PUBLISHED')),
  seo_title text,
  seo_description text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Planned hook for future revision history (lightweight, optional in v1)
comment on table public.posts is 'Field Notes articles; JSONB content stores Tiptap document tree.';

-- ----------------------------------------------------------------------------
-- 2. Indexes for fast public & admin queries
-- ----------------------------------------------------------------------------
create index if not exists idx_posts_status_published_at
  on public.posts (status, published_at desc nulls last);

create index if not exists idx_posts_category
  on public.posts (category);

create index if not exists idx_posts_updated_at
  on public.posts (updated_at desc);

create index if not exists idx_posts_tags_gin
  on public.posts using gin (tags);

-- ----------------------------------------------------------------------------
-- 3. Automatic timestamps & published_at handling
-- ----------------------------------------------------------------------------
create or replace function public.handle_post_timestamps()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  if new.status = 'PUBLISHED' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_posts_timestamps on public.posts;
create trigger trg_posts_timestamps
  before insert or update on public.posts
  for each row
  execute function public.handle_post_timestamps();

-- ----------------------------------------------------------------------------
-- 4. Single-Administrator Authorization Helper
--    Replace the UUID below with your verified Supabase Auth admin user UUID.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_cms_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT auth.uid() =
  'd92c0689-f1fa-47ad-9a9e-0400d3e177e2'::uuid;
$$;


-- ----------------------------------------------------------------------------
-- 5. Row Level Security (RLS) on public.posts
-- ----------------------------------------------------------------------------
alter table public.posts enable row level security;

-- Public visitors: read PUBLISHED articles only
drop policy if exists "Public can read published posts" on public.posts;
create policy "Public can read published posts"
  on public.posts
  for select
  to anon, authenticated
  using (status = 'PUBLISHED');

-- Admin: full read access (including DRAFTs)
drop policy if exists "Admin can read all posts" on public.posts;
create policy "Admin can read all posts"
  on public.posts
  for select
  to authenticated
  using (public.is_cms_admin());

-- Admin: insert
drop policy if exists "Admin can insert posts" on public.posts;
create policy "Admin can insert posts"
  on public.posts
  for insert
  to authenticated
  with check (public.is_cms_admin());

-- Admin: update
drop policy if exists "Admin can update posts" on public.posts;
create policy "Admin can update posts"
  on public.posts
  for update
  to authenticated
  using (public.is_cms_admin())
  with check (public.is_cms_admin());

-- Admin: delete
drop policy if exists "Admin can delete posts" on public.posts;
create policy "Admin can delete posts"
  on public.posts
  for delete
  to authenticated
  using (public.is_cms_admin());

-- ----------------------------------------------------------------------------
-- 6. Supabase Storage bucket & RLS for Media Library
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'field-notes-media',
  'field-notes-media',
  true,
  5242880, -- 5 MB
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access to published media assets
drop policy if exists "Public can view field notes media" on storage.objects;
create policy "Public can view field notes media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'field-notes-media');

-- Admin-only upload
drop policy if exists "Admin can upload field notes media" on storage.objects;
create policy "Admin can upload field notes media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'field-notes-media'
    and public.is_cms_admin()
  );

-- Admin-only update
drop policy if exists "Admin can update field notes media" on storage.objects;
create policy "Admin can update field notes media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'field-notes-media'
    and public.is_cms_admin()
  )
  with check (
    bucket_id = 'field-notes-media'
    and public.is_cms_admin()
  );

-- Admin-only delete
drop policy if exists "Admin can delete field notes media" on storage.objects;
create policy "Admin can delete field notes media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'field-notes-media'
    and public.is_cms_admin()
  );
