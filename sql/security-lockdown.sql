-- ==========================================================================
-- QR Menu — Full Security Lockdown & RLS Migration
-- Run this ONCE in the Supabase Dashboard:
--   Project -> SQL Editor -> New query -> paste everything -> Run
-- ==========================================================================

-- 1. APP_SETTINGS: Complete lockdown from direct anon/authenticated access
--    Access is ONLY allowed via SECURITY DEFINER RPCs:
--    super_admin_login_ok, super_admin_login_change, super_admin_login_setup
alter table public.app_settings enable row level security;

do $$
declare
  pol record;
begin
  for pol in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'app_settings'
  loop
    execute format('drop policy %I on %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  end loop;
end
$$;

revoke all on public.app_settings from anon;
revoke all on public.app_settings from authenticated;

-- 2. ORDERS: Strict RLS + Cleanup of leftover test rows (ORD-1025, ORD-1026)
delete from public.orders
 where order_id in ('ORD-1025', 'ORD-1026');

alter table public.orders enable row level security;

do $$
declare
  pol record;
begin
  for pol in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'orders'
  loop
    execute format('drop policy %I on %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  end loop;
end
$$;

-- Public/Customer can read orders for live tracking (filtered by restaurant_id in app)
create policy "orders_select_public"
  on public.orders
  for select
  to anon, authenticated
  using (true);

-- Customer INSERT allowed ONLY with strict validation:
--   * table_no NULL (takeaway) OR integer 1..50
--   * non-empty customer_name (2..50 chars)
--   * positive total_amount
--   * status forced to 'Received' (prevents inserting 'Paid' orders)
create policy "orders_insert_validated"
  on public.orders
  for insert
  to anon, authenticated
  with check (
    (table_no is null or (table_no >= 1 and table_no <= 50))
    and length(trim(coalesce(customer_name, ''))) between 2 and 50
    and total_amount > 0
    and status = 'Received'
  );

-- Block unauthorized DELETE on orders from anon/public
revoke delete on public.orders from anon;

-- Restrict direct UPDATE from anon; allow only authenticated or via RPC
revoke update on public.orders from anon;

create or replace function public.admin_update_order_status(
  p_order_id text,
  p_restaurant_id text,
  p_new_status text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if p_new_status not in ('Received', 'Preparing', 'Ready', 'Served', 'Paid') then
    return false;
  end if;

  update public.orders
     set status = p_new_status
   where order_id = p_order_id
     and restaurant_id = p_restaurant_id;

  return found;
end
$$;

revoke all on function public.admin_update_order_status(text, text, text) from public;
grant execute on function public.admin_update_order_status(text, text, text) to anon, authenticated;

-- 3. RESTAURANTS & FEEDBACK RLS (if tables exist)
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'restaurants'
  ) then
    execute 'alter table public.restaurants enable row level security';
  end if;

  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'feedback'
  ) then
    execute 'alter table public.feedback enable row level security';
  end if;
end
$$;

notify pgrst, 'reload schema';
