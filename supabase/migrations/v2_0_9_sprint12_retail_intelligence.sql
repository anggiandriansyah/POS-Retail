-- ============================================================================
-- SPRINT 12: RETAIL INTELLIGENCE, RECEIPT THEMES, OPNAME & EXPIRY (v2.0.9)
-- Business Rule: Strictly paid transactions only (NO kasbon/debt columns).
-- ============================================================================

-- 1. Extend store_settings with Receipt Theme & Salinan Kasir preference
alter table if exists public.store_settings
  add column if not exists receipt_theme text not null default 'thermal_classic',
  add column if not exists print_cashier_copy boolean not null default false;

-- 2. Extend products with optional expiry_date (Epik 3: FEFO Alert)
alter table if exists public.products
  add column if not exists expiry_date date;

-- 3. Stock Opname audit sessions table (Epik 2: PIN-protected physical count)
create table if not exists public.stock_opnames (
  id uuid primary key default gen_random_uuid(),
  opname_code text not null,
  counted_by text not null,
  authorized_by text not null,
  total_items integer not null default 0,
  total_diff_qty integer not null default 0,
  total_diff_value numeric(14,2) not null default 0,
  items jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.stock_opnames enable row level security;
drop policy if exists "Authenticated manage stock_opnames" on public.stock_opnames;
create policy "Authenticated manage stock_opnames"
  on public.stock_opnames for all to authenticated using (true) with check (true);
grant select, insert on table public.stock_opnames to authenticated;
