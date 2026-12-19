-- KhanaScan restaurant email OTP verification (2026-12-20)
-- Already applied to the live Supabase project; kept here as the record.
-- OTP emails are sent by Supabase Auth using the custom SMTP configured in
-- the Supabase dashboard (hello@khanascan.com). No password lives in code.
alter table public.restaurants
  add column if not exists email text,
  add column if not exists email_verified_at timestamptz;
