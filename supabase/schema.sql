-- Senior-Friendly Monthly Payment Reminder PWA
-- Run this entire script once in your Supabase SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  invite_token text not null unique,
  name text not null default 'Family Bills',
  currency_symbol text not null default '$',
  timezone text not null default 'Asia/Taipei',
  telegram_bot_token text,
  telegram_chat_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  due_day int not null check (due_day >= 1 and due_day <= 31),
  lead_days int not null default 3 check (lead_days >= 0 and lead_days <= 14),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_bills_household on public.bills(household_id);

create table if not exists public.payment_records (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.bills(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  billing_month text not null, -- Format: YYYY-MM
  amount_paid numeric(12, 2) not null check (amount_paid >= 0),
  note text not null default '',
  paid_at timestamptz not null default now(),
  unique (bill_id, billing_month)
);

create index if not exists idx_payments_household_month
  on public.payment_records(household_id, billing_month);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  role text not null default 'family' check (role in ('elderly', 'family')),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  lang text not null default 'en' check (lang in ('en', 'zh-TW')),
  created_at timestamptz not null default now()
);

create index if not exists idx_push_household on public.push_subscriptions(household_id);

create table if not exists public.alert_logs (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.bills(id) on delete cascade,
  billing_month text not null,
  alert_type text not null check (alert_type in ('upcoming', 'due_today', 'overdue')),
  sent_at timestamptz not null default now(),
  unique (bill_id, billing_month, alert_type)
);

-- Enable Realtime so family phones stay in sync automatically
alter publication supabase_realtime add table public.bills;
alter publication supabase_realtime add table public.payment_records;
alter publication supabase_realtime add table public.households;

-- Row Level Security: all browser reads/writes go through validated Next.js API routes
-- or realtime channel subscriptions scoped by household_id.
alter table public.households enable row level security;
alter table public.bills enable row level security;
alter table public.payment_records enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.alert_logs enable row level security;

-- Read policies for Realtime change notifications (server routes use service_role key)
create policy "Allow anon realtime select on bills"
  on public.bills for select using (true);

create policy "Allow anon realtime select on payment_records"
  on public.payment_records for select using (true);

create policy "Allow anon realtime select on households"
  on public.households for select using (true);
