-- KhanaScan: per-restaurant menu cloud sync (mobile <-> laptop <-> customer QR menu)
create table if not exists public.restaurant_menus (
  restaurant_id text primary key,
  menu jsonb not null default '[]'::jsonb,
  categories jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.restaurant_menus enable row level security;

drop policy if exists restaurant_menus_anon_select on public.restaurant_menus;
drop policy if exists restaurant_menus_anon_insert on public.restaurant_menus;
drop policy if exists restaurant_menus_anon_update on public.restaurant_menus;

create policy restaurant_menus_anon_select on public.restaurant_menus
  for select to anon using (true);
create policy restaurant_menus_anon_insert on public.restaurant_menus
  for insert to anon with check (true);
create policy restaurant_menus_anon_update on public.restaurant_menus
  for update to anon using (true) with check (true);
