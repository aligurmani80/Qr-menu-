-- KhanaScan Feature 5 (EasyPaisa/JazzCash payment) + Feature 8 (feedback & Google review)
-- Applied to Supabase project oyqdbupgbfmjqvbdwxsm on 2026-12-17.
-- Bounded: length checks on new columns; feedback is insert + recent-select only
-- (no update/delete grants), matching the support_requests hardening style.

alter table public.restaurants
  add column if not exists easypaisa_number text,
  add column if not exists jazzcash_number text,
  add column if not exists payment_account_title text,
  add column if not exists google_review_url text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='restaurants_easypaisa_number_len') then
    alter table public.restaurants add constraint restaurants_easypaisa_number_len check (easypaisa_number is null or char_length(easypaisa_number) <= 20);
  end if;
  if not exists (select 1 from pg_constraint where conname='restaurants_jazzcash_number_len') then
    alter table public.restaurants add constraint restaurants_jazzcash_number_len check (jazzcash_number is null or char_length(jazzcash_number) <= 20);
  end if;
  if not exists (select 1 from pg_constraint where conname='restaurants_payment_title_len') then
    alter table public.restaurants add constraint restaurants_payment_title_len check (payment_account_title is null or char_length(payment_account_title) <= 100);
  end if;
  if not exists (select 1 from pg_constraint where conname='restaurants_google_review_url_chk') then
    alter table public.restaurants add constraint restaurants_google_review_url_chk check (google_review_url is null or google_review_url = '' or (char_length(google_review_url) <= 500 and google_review_url like 'https://%'));
  end if;
  if not exists (select 1 from pg_constraint where conname='orders_payment_method_chk') then
    alter table public.orders add constraint orders_payment_method_chk check (payment_method is null or payment_method in ('Cash','EasyPaisa','JazzCash'));
  end if;
end $$;

create table if not exists public.customer_feedback (
  id text primary key check (char_length(id) between 1 and 100),
  restaurant_id text not null check (char_length(restaurant_id) between 1 and 100),
  order_id text check (order_id is null or char_length(order_id) <= 50),
  rating integer not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 500),
  customer_name text not null default '' check (char_length(customer_name) <= 100),
  created_at timestamptz not null default now()
);
alter table public.customer_feedback enable row level security;
revoke all on table public.customer_feedback from public, anon, authenticated;
grant select, insert on table public.customer_feedback to anon, authenticated;
drop policy if exists customer_feedback_insert_bounded on public.customer_feedback;
create policy customer_feedback_insert_bounded on public.customer_feedback
  for insert to anon, authenticated
  with check (
    rating between 1 and 5
    and char_length(id) between 1 and 100
    and char_length(restaurant_id) between 1 and 100
    and (order_id is null or char_length(order_id) <= 50)
    and char_length(comment) <= 500
    and char_length(customer_name) <= 100
    and created_at > now() - interval '1 day'
    and created_at < now() + interval '5 minutes'
  );
drop policy if exists customer_feedback_select_recent on public.customer_feedback;
create policy customer_feedback_select_recent on public.customer_feedback
  for select to anon, authenticated
  using (created_at > now() - interval '90 days');
