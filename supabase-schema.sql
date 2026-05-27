-- Run this in your Supabase SQL editor. Single-user personal use, RLS optional.
-- The app stores each day as a JSON blob keyed by ISO date for simplicity.

create table if not exists days (
  date text primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);

create index if not exists days_updated_at_idx on days (updated_at desc);

-- Optional storage bucket for media uploads (images / videos / PDFs).
-- Create it via Storage > New Bucket, name = "media", make it Public if you
-- want unauthenticated links, or keep private and serve signed URLs.
