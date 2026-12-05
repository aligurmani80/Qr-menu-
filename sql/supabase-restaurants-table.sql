-- ==========================================================================
-- QR Menu — Supabase Restaurants Table for Super Admin Cloud Sync
-- Run this ONCE in the Supabase Dashboard:
--   Project -> SQL Editor -> New query -> paste everything -> Run
-- ==========================================================================

create table if not exists public.restaurants (
  id text primary key,
  restaurant_name text not null,
  owner_name text not null default '',
  phone text not null default '',
  whatsapp text not null default '',
  city text not null default '',
  address text not null default '',
  table_count integer not null default 12,
  plan text not null default 'Standard',
  monthly_fee integer not null default 3500,
  fee_status text not null default 'Unpaid',
  start_date text not null default '',
  expiry_date text not null default '',
  status text not null default 'Active',
  disabled boolean not null default false,
  admin_username text not null default '',
  admin_password_hash text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.restaurants enable row level security;

drop policy if exists "restaurants_anon_all" on public.restaurants;
create policy "restaurants_anon_all"
  on public.restaurants
  for all
  to anon, authenticated
  using (true)
  with check (true);

notify pgrst, 'reload schema';
