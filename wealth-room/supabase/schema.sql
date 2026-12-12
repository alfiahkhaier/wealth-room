-- WEALTH ROOM — skema Supabase (PostgreSQL) untuk sinkronisasi lintas perangkat (fase berikutnya).
-- Jalankan di Supabase SQL Editor. Semua tabel memakai UUID, relasi user_id, dan Row Level Security.
create extension if not exists "pgcrypto";

create table profiles (id uuid primary key references auth.users on delete cascade, name text, email text, gold_product text default 'antam', created_at timestamptz default now());
create table asset_categories (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, name text not null, illustration text not null default 'other', sub_types text[] default '{}', created_at timestamptz default now());
create table additional_assets (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
  category_id uuid references asset_categories on delete restrict, default_category text, sub_type text, name text not null, brand text,
  purchase_date date not null, purchase_price numeric(18,2) not null check (purchase_price >= 0), quantity numeric(12,3) not null check (quantity > 0),
  valuation_mode text not null check (valuation_mode in ('depreciation','market')), method text not null check (method in ('straight','declining')),
  rate_pct numeric(6,3) not null default 0, useful_life_years numeric(6,2), salvage_value numeric(18,2) default 0, notes text,
  created_at timestamptz default now(), updated_at timestamptz default now());
create table asset_valuation_history (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, asset_id uuid not null references additional_assets on delete cascade, value_per_unit numeric(18,2) not null, valued_on date not null, note text, created_at timestamptz default now());
create table gold_transactions (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, product text not null, form text not null, brand text, purchase_date date not null, weight_gram numeric(12,4) not null check (weight_gram > 0), karat numeric(4,1) not null default 24, price_per_gram numeric(18,2) not null, notes text, created_at timestamptz default now(), updated_at timestamptz default now());
create table gold_price_history (id uuid primary key default gen_random_uuid(), product text not null, sell numeric(18,2) not null, buyback numeric(18,2) not null, source text not null, fetched_at timestamptz not null, unique (product, fetched_at));
create table price_alert_settings (user_id uuid primary key references auth.users on delete cascade, enabled boolean default true, threshold_pct numeric(5,2) default 5, product text default 'antam');
create table price_alert_history (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, product text not null, change_pct numeric(7,3), ref_price numeric(18,2), new_price numeric(18,2), dedupe_key text not null, created_at timestamptz default now(), unique (user_id, dedupe_key));
create table saving_goals (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, name text not null, description text, target_amount numeric(18,2) not null, target_gold_gram numeric(12,3), target_month int check (target_month between 1 and 12), target_year int, allocated_amount numeric(18,2) default 0, notes text, created_at timestamptz default now());
create table zakat_settings (user_id uuid primary key references auth.users on delete cascade, include_jewelry boolean default false, method text default 'pure', haul_start date, monthly_reminder boolean default true, last_reminder text);
create table notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, kind text not null, message text not null, read boolean default false, created_at timestamptz default now());

-- RLS: pengguna hanya bisa membaca/mengubah datanya sendiri.
do $$ declare t text; begin
  foreach t in array array['asset_categories','additional_assets','asset_valuation_history','gold_transactions','price_alert_history','saving_goals','notifications'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "own rows" on %I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
  foreach t in array array['price_alert_settings','zakat_settings'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "own row" on %I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;
alter table profiles enable row level security;
create policy "own profile" on profiles for all using (auth.uid() = id) with check (auth.uid() = id);
alter table gold_price_history enable row level security;
create policy "read prices" on gold_price_history for select using (true); -- ditulis hanya oleh service role (Netlify Function)
