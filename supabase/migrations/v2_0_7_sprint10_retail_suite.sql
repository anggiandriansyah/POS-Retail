-- ============================================================================
-- SPRINT 10: 8-EPIK RETAIL SUITE SCHEMA (v2.0.7)
-- ============================================================================

-- 1. Extend store_settings with Owner PIN & BYO Midtrans Core API credentials
alter table if exists public.store_settings
  add column if not exists owner_pin text default '123456',
  add column if not exists midtrans_server_key text,
  add column if not exists midtrans_client_key text,
  add column if not exists midtrans_is_production boolean not null default false;

-- 2. Extend products with variants, multi-unit conversions, and wholesale tiers
alter table if exists public.products
  add column if not exists variants jsonb not null default '[]'::jsonb,
  add column if not exists units jsonb not null default '[]'::jsonb,
  add column if not exists wholesale_tiers jsonb not null default '[]'::jsonb;

-- 3. Held / Open Bills table (Epik 2)
create table if not exists public.held_bills (
  id uuid primary key default gen_random_uuid(),
  bill_name text not null,
  cashier_id uuid,
  cashier_name text,
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.held_bills enable row level security;
drop policy if exists "Authenticated manage held_bills" on public.held_bills;
create policy "Authenticated manage held_bills"
  on public.held_bills for all to authenticated using (true) with check (true);
grant select, insert, update, delete on table public.held_bills to authenticated;

-- 4. Transaction Returns / Void Log table (Epik 3)
create table if not exists public.transaction_returns (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid,
  invoice_number text not null,
  reason text not null,
  refund_amount numeric(12,2) not null default 0,
  refund_method text not null default 'cash',
  authorized_by text,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.transaction_returns enable row level security;
drop policy if exists "Authenticated manage transaction_returns" on public.transaction_returns;
create policy "Authenticated manage transaction_returns"
  on public.transaction_returns for all to authenticated using (true) with check (true);
grant select, insert on table public.transaction_returns to authenticated;

-- 5. Suppliers & Purchase Orders (Epik 5)
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  address text,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.suppliers enable row level security;
drop policy if exists "Authenticated manage suppliers" on public.suppliers;
create policy "Authenticated manage suppliers"
  on public.suppliers for all to authenticated using (true) with check (true);
grant select, insert, update, delete on table public.suppliers to authenticated;

create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_number text not null,
  supplier_id uuid references public.suppliers(id) on delete set null,
  supplier_name text not null,
  items jsonb not null default '[]'::jsonb,
  total_cost numeric(12,2) not null default 0,
  status text not null default 'RECEIVED' check (status in ('DRAFT', 'ORDERED', 'RECEIVED')),
  notes text,
  created_by uuid,
  received_at timestamptz default now(),
  created_at timestamptz not null default now()
);

alter table public.purchase_orders enable row level security;
drop policy if exists "Authenticated manage purchase_orders" on public.purchase_orders;
create policy "Authenticated manage purchase_orders"
  on public.purchase_orders for all to authenticated using (true) with check (true);
grant select, insert, update on table public.purchase_orders to authenticated;

-- 6. Operational Expenses (Epik 8)
create table if not exists public.operational_expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text,
  amount numeric(12,2) not null default 0,
  expense_date date not null default current_date,
  created_by uuid,
  created_at timestamptz not null default now()
);

alter table public.operational_expenses enable row level security;
drop policy if exists "Authenticated manage operational_expenses" on public.operational_expenses;
create policy "Authenticated manage operational_expenses"
  on public.operational_expenses for all to authenticated using (true) with check (true);
grant select, insert, delete on table public.operational_expenses to authenticated;
