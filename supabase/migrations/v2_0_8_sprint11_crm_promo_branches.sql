-- ============================================================================
-- SPRINT 11: CRM LOYALTY, PROMO BUNDLING, MULTI-BRANCH & AUDIT LOG (v2.0.8)
-- Business Rule: Strictly paid transactions only (NO kasbon/debt columns).
-- ============================================================================

-- 1. Customers & Loyalty Points (Epik 1)
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  email text,
  points integer not null default 0,
  total_spent numeric(14,2) not null default 0,
  visit_count integer not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.customers enable row level security;
drop policy if exists "Authenticated manage customers" on public.customers;
create policy "Authenticated manage customers"
  on public.customers for all to authenticated using (true) with check (true);
grant select, insert, update, delete on table public.customers to authenticated;

-- 2. Promos & Bundling Rules (Epik 2)
create table if not exists public.promos (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text,
  promo_type text not null default 'voucher_percent'
    check (promo_type in ('voucher_percent', 'voucher_nominal', 'buy_x_get_y', 'bundle')),
  discount_value numeric(12,2) not null default 0,
  min_purchase numeric(12,2) not null default 0,
  min_qty integer not null default 1,
  free_qty integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.promos enable row level security;
drop policy if exists "Authenticated manage promos" on public.promos;
create policy "Authenticated manage promos"
  on public.promos for all to authenticated using (true) with check (true);
grant select, insert, update, delete on table public.promos to authenticated;

-- 3. Multi-Outlet / Branches & Stock Transfers (Epik 3)
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null,
  address text,
  phone text,
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.branches enable row level security;
drop policy if exists "Authenticated manage branches" on public.branches;
create policy "Authenticated manage branches"
  on public.branches for all to authenticated using (true) with check (true);
grant select, insert, update, delete on table public.branches to authenticated;

insert into public.branches (name, code, address, is_default, is_active)
select 'Cabang Utama', 'HQ-01', 'Outlet Pusat', true, true
where not exists (select 1 from public.branches where is_default = true);

create table if not exists public.branch_stock_transfers (
  id uuid primary key default gen_random_uuid(),
  from_branch_id uuid references public.branches(id) on delete set null,
  from_branch_name text not null,
  to_branch_id uuid references public.branches(id) on delete set null,
  to_branch_name text not null,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  qty integer not null check (qty > 0),
  note text,
  created_by text,
  created_at timestamptz not null default now()
);

alter table public.branch_stock_transfers enable row level security;
drop policy if exists "Authenticated manage branch_stock_transfers" on public.branch_stock_transfers;
create policy "Authenticated manage branch_stock_transfers"
  on public.branch_stock_transfers for all to authenticated using (true) with check (true);
grant select, insert on table public.branch_stock_transfers to authenticated;

-- 4. Security & Activity Audit Logs (Epik 4)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  branch_name text default 'Cabang Utama',
  actor_name text not null,
  actor_role text not null,
  action text not null,
  entity text not null,
  details text,
  created_at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;
drop policy if exists "Authenticated manage audit_logs" on public.audit_logs;
create policy "Authenticated manage audit_logs"
  on public.audit_logs for all to authenticated using (true) with check (true);
grant select, insert on table public.audit_logs to authenticated;
