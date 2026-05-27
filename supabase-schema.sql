-- =============================================================================
-- Life OS — Supabase schema (multi-device safe, RLS-protected)
-- Run this in: Supabase Dashboard → SQL Editor → New Query → paste → Run
-- Idempotent: safe to re-run.
-- =============================================================================

-- 1. DAYS — one row per (user, date). Whole DayData is stored as JSONB so we
--    don't have to migrate the schema when we add small fields.
create table if not exists days (
  user_id    uuid        not null references auth.users(id) on delete cascade,
  date       text        not null,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);
create index if not exists days_user_updated_at_idx on days (user_id, updated_at desc);

-- 2. HABITS — one row per habit, scoped to a user.
create table if not exists habits (
  user_id    uuid    not null references auth.users(id) on delete cascade,
  id         text    not null,
  name       text    not null,
  emoji      text    not null,
  color      text    not null,
  created_at bigint  not null,
  archived   boolean default false,
  primary key (user_id, id)
);

-- 3. HABIT_LOGS — one row per (user, habit, date). Row existing = "done".
create table if not exists habit_logs (
  user_id  uuid not null references auth.users(id) on delete cascade,
  habit_id text not null,
  date     text not null,
  primary key (user_id, habit_id, date)
);
create index if not exists habit_logs_user_date_idx on habit_logs (user_id, date);

-- 4. USER_PREFS — one row per user with their settings blob (accent, view, etc.)
create table if not exists user_prefs (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- ROW LEVEL SECURITY — every table is locked to the authenticated user. Even
-- if someone steals the anon key from the deployed bundle, they can't read or
-- write rows belonging to anyone else.
-- =============================================================================
alter table days       enable row level security;
alter table habits     enable row level security;
alter table habit_logs enable row level security;
alter table user_prefs enable row level security;

drop policy if exists "own days"       on days;
drop policy if exists "own habits"     on habits;
drop policy if exists "own habit_logs" on habit_logs;
drop policy if exists "own prefs"      on user_prefs;

create policy "own days"       on days       for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own habits"     on habits     for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own habit_logs" on habit_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own prefs"      on user_prefs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =============================================================================
-- STORAGE — media bucket policies.
-- After running this SQL, also create the bucket in Dashboard → Storage:
--   • Name: media
--   • Public bucket: YES (files get public URLs; names are random + scoped
--     to per-user folders so they're unguessable)
-- =============================================================================

-- Users can upload only into their own user_id/ folder.
drop policy if exists "users insert own media" on storage.objects;
create policy "users insert own media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'media'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Users can delete only their own files.
drop policy if exists "users delete own media" on storage.objects;
create policy "users delete own media"
on storage.objects for delete to authenticated
using (
  bucket_id = 'media'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Users can update only their own files (e.g., re-upload).
drop policy if exists "users update own media" on storage.objects;
create policy "users update own media"
on storage.objects for update to authenticated
using (
  bucket_id = 'media'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Public read so the app can render images via a plain <img src>. Filenames
-- are randomised on upload, so URLs are not enumerable.
drop policy if exists "public read media" on storage.objects;
create policy "public read media"
on storage.objects for select
using (bucket_id = 'media');

-- =============================================================================
-- REALTIME — broadcast row changes so other devices update live.
-- Safe to re-run: skips tables already in the publication.
-- =============================================================================
do $$
declare
  t text;
begin
  for t in select unnest(array['days','habits','habit_logs','user_prefs']) loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table %I', t);
    end if;
  end loop;
end $$;
