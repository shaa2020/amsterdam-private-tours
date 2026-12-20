-- Applied to the live project on 2026-12-20 (automation and scheduling).
alter table public.site_settings
  add column if not exists booking_buffer_minutes integer not null default 60,
  add column if not exists blocked_dates text[] not null default '{}',
  add column if not exists auto_confirm_bookings boolean not null default true,
  add column if not exists tripadvisor_review_url text,
  add column if not exists auto_pretrip_enabled boolean not null default true,
  add column if not exists auto_comeback_enabled boolean not null default true,
  add column if not exists auto_recovery_enabled boolean not null default true,
  add column if not exists owner_daily_brief_enabled boolean not null default true,
  add column if not exists owner_weekly_report_enabled boolean not null default true,
  add column if not exists comeback_discount_percent integer not null default 10,
  add column if not exists referral_discount_percent integer not null default 10,
  add column if not exists calendar_feed_token text not null default encode(gen_random_bytes(18), 'hex'),
  add column if not exists last_daily_brief_on date,
  add column if not exists last_weekly_report_on date;
update public.site_settings set daily_slot_capacity = 1 where id = true;
alter table public.site_settings alter column daily_slot_capacity set default 1;
alter table public.bookings
  add column if not exists pretrip_sent_at timestamptz,
  add column if not exists comeback_sent_at timestamptz,
  add column if not exists referral_code text,
  add column if not exists referred_by_code text,
  add column if not exists auto_confirmed boolean not null default false;
alter table public.leads
  add column if not exists recovery_count integer not null default 0,
  add column if not exists last_recovery_at timestamptz;
alter table public.discount_codes
  add column if not exists referrer_booking_id uuid references public.bookings(id) on delete set null,
  add column if not exists kind text not null default 'promo';
create index if not exists bookings_travel_date_idx on public.bookings (travel_date);
create index if not exists leads_kind_status_idx on public.leads (lead_kind, status);
