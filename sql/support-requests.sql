-- KhanaScan support_requests
create table if not exists public.support_requests (
  id bigint generated always as identity primary key,
  restaurant_name text not null check (char_length(restaurant_name) between 1 and 120),
  contact_whatsapp text not null check (char_length(contact_whatsapp) between 7 and 20),
  category text not null check (category in ('Order nahi aa raha','Menu / QR masla','Login masla','Payment / billing','Website slow / error','Kuch aur')),
  message text not null check (char_length(message) between 3 and 2000),
  source text not null default 'website' check (source in ('website','admin')),
  status text not null default 'New' check (status in ('New','In Progress','Resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists support_requests_status_created_idx on public.support_requests (status, created_at desc);
alter table public.support_requests enable row level security;
revoke select, update, delete on public.support_requests from anon, authenticated;
grant insert on public.support_requests to anon, authenticated;
drop policy if exists support_requests_anon_insert on public.support_requests;
create policy support_requests_anon_insert on public.support_requests for insert to anon, authenticated with check (status = 'New');

create table if not exists public.support_pings (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now()
);
alter table public.support_pings enable row level security;
revoke update, delete on public.support_pings from anon, authenticated;
grant insert, select on public.support_pings to anon, authenticated;
drop policy if exists support_pings_anon_insert on public.support_pings;
create policy support_pings_anon_insert on public.support_pings for insert to anon, authenticated with check (true);
drop policy if exists support_pings_anon_select on public.support_pings;
create policy support_pings_anon_select on public.support_pings for select to anon, authenticated using (true);
