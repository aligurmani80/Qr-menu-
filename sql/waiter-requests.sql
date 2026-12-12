-- KhanaScan: waiter call requests (customer menu -> admin panel)
-- Supabase SQL Editor mein run karein (project oyqdbupgbfmjqvbdwxsm)

create table if not exists public.waiter_requests (
  id bigint generated always as identity primary key,
  restaurant_id text not null,
  table_no integer,
  status text not null default 'Pending',
  created_at timestamptz not null default now()
);

alter table public.waiter_requests enable row level security;

drop policy if exists waiter_requests_anon_select on public.waiter_requests;
create policy waiter_requests_anon_select on public.waiter_requests
  for select to anon, authenticated using (true);

drop policy if exists waiter_requests_anon_insert on public.waiter_requests;
create policy waiter_requests_anon_insert on public.waiter_requests
  for insert to anon, authenticated with check (true);

drop policy if exists waiter_requests_anon_update on public.waiter_requests;
create policy waiter_requests_anon_update on public.waiter_requests
  for update to anon, authenticated using (true) with check (true);

-- Payment method (sirf Cash) order ke saath save ho
alter table public.orders
  add column if not exists payment_method text not null default 'Cash';
