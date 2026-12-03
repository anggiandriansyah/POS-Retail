-- ============================================================================
-- SPRINT 13: SUBSCRIPTION ENGINE, REVERSE TRIAL, SUPERADMIN OWNER CREATOR,
-- E-RECEIPT REFERRAL, POCKETSCANNER & PRICESHIELD (v2.1.0)
-- Business Rule: 100% paid transactions only (NO kasbon/hutang/piutang).
-- Security Rule: Epik 2/4/6 mutations strictly enforced for role = 'superadmin'.
-- ============================================================================

-- 1. Global Platform Pricing & 100-Store Lifetime Promo Quota Config (Epik 2)
create table if not exists public.platform_pricing_config (
  id integer primary key check (id = 1),
  lifetime_promo_active boolean not null default true,
  lifetime_promo_quota integer not null default 100 check (lifetime_promo_quota >= 1),
  lifetime_promo_claimed integer not null default 0 check (lifetime_promo_claimed >= 0),
  beta_monthly_price integer not null default 20000,
  beta_yearly_price integer not null default 150000,
  beta_lifetime_price integer not null default 399000,
  beta_lifetime_promo_price integer not null default 249000,
  gamma_monthly_price integer not null default 30000,
  gamma_yearly_price integer not null default 249000,
  gamma_lifetime_price integer not null default 599000,
  gamma_lifetime_promo_price integer not null default 399000,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

insert into public.platform_pricing_config (id)
values (1)
on conflict (id) do nothing;

alter table public.platform_pricing_config enable row level security;

drop policy if exists "Anyone can read platform_pricing_config" on public.platform_pricing_config;
create policy "Anyone can read platform_pricing_config"
  on public.platform_pricing_config for select
  to anon, authenticated
  using (true);

drop policy if exists "Only superadmin can update platform_pricing_config" on public.platform_pricing_config;
create policy "Only superadmin can update platform_pricing_config"
  on public.platform_pricing_config for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'superadmin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'superadmin'
    )
  );

grant select on table public.platform_pricing_config to anon, authenticated;
grant update on table public.platform_pricing_config to authenticated;

-- 2. Extend profiles with Subscription Lifecycle, Phone, Store Name & Referral (Epik 3, 4, 5, 6, 8)
alter table if exists public.profiles
  add column if not exists phone text,
  add column if not exists store_name text,
  add column if not exists subscription_status text not null default 'active',
  add column if not exists billing_cycle text not null default 'free',
  add column if not exists trial_ends_at timestamptz,
  add column if not exists subscription_expires_at timestamptz,
  add column if not exists referral_code text,
  add column if not exists referred_by_code text;

create unique index if not exists idx_profiles_referral_code_unique
  on public.profiles (referral_code)
  where referral_code is not null;

-- Backfill unique referral codes for existing owners without one (md5 avoids 00000000 UUID prefix collisions)
update public.profiles
set referral_code = 'REF-' || upper(substr(md5(id::text), 1, 8))
where referral_code is null and role in ('owner', 'superadmin');

-- Allow superadmin to read all profiles for real tenant sync (Epik 6)
drop policy if exists "Superadmin can view all profiles" on public.profiles;
create policy "Superadmin can view all profiles"
  on public.profiles for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'superadmin'
    )
  );

-- 3. Extend subscription_registrations with billing_cycle & referral_code
alter table if exists public.subscription_registrations
  add column if not exists billing_cycle text not null default 'monthly',
  add column if not exists referral_code text;

-- 4. Subscription Invoices table for official paid receipts & real MRR (Epik 7)
create table if not exists public.subscription_invoices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id),
  invoice_no text not null unique,
  store_name text not null,
  owner_email text,
  package_tier text not null,
  billing_cycle text not null,
  amount integer not null default 0,
  is_promo_price boolean not null default false,
  midtrans_order_id text,
  period_start timestamptz not null default now(),
  period_end timestamptz,
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.subscription_invoices enable row level security;

drop policy if exists "Owners read own subscription_invoices" on public.subscription_invoices;
create policy "Owners read own subscription_invoices"
  on public.subscription_invoices for select
  to authenticated
  using (
    owner_id = auth.uid()
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'superadmin'
    )
  );

drop policy if exists "Authenticated insert own or superadmin subscription_invoices" on public.subscription_invoices;
create policy "Authenticated insert own or superadmin subscription_invoices"
  on public.subscription_invoices for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'superadmin'
    )
  );

grant select, insert on table public.subscription_invoices to authenticated;

-- 5. Referral Rewards ledger (+30 days active bonus on referred paid upgrade) (Epik 8)
create table if not exists public.referral_rewards (
  id uuid primary key default gen_random_uuid(),
  referrer_owner_id uuid not null references auth.users(id),
  referred_owner_id uuid not null references auth.users(id),
  referral_code text not null,
  bonus_days integer not null default 30,
  status text not null default 'awarded',
  awarded_at timestamptz not null default now(),
  unique (referred_owner_id)
);

alter table public.referral_rewards enable row level security;

drop policy if exists "Referrers and superadmin read referral_rewards" on public.referral_rewards;
create policy "Referrers and superadmin read referral_rewards"
  on public.referral_rewards for select
  to authenticated
  using (
    referrer_owner_id = auth.uid()
    or referred_owner_id = auth.uid()
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'superadmin'
    )
  );

grant select on table public.referral_rewards to authenticated;

-- 6. Extend store_settings for ALPHOS PriceShield (Epik 10)
alter table if exists public.store_settings
  add column if not exists min_margin_percent numeric(5,2) not null default 15,
  add column if not exists price_rounding_step integer not null default 500;

-- 7. Superadmin-only RPCs (Defense-in-Depth for Epik 2, 4, 6)
create or replace function public.superadmin_update_pricing_config(
  p_lifetime_promo_active boolean,
  p_lifetime_promo_quota integer default 100
)
returns public.platform_pricing_config
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_row public.platform_pricing_config;
begin
  select role into v_role from public.profiles where id = auth.uid();
  if v_role is distinct from 'superadmin' then
    raise exception 'Forbidden: hanya superadmin yang dapat mengubah konfigurasi harga.' using errcode = '42501';
  end if;

  update public.platform_pricing_config
  set
    lifetime_promo_active = p_lifetime_promo_active,
    lifetime_promo_quota = greatest(1, coalesce(p_lifetime_promo_quota, 100)),
    updated_by = auth.uid(),
    updated_at = now()
  where id = 1
  returning * into v_row;

  return v_row;
end;
$$;

grant execute on function public.superadmin_update_pricing_config(boolean, integer) to authenticated;

create or replace function public.superadmin_update_tenant_subscription(
  p_target_owner_id uuid,
  p_tier text,
  p_status text,
  p_billing_cycle text,
  p_expires_at timestamptz,
  p_is_active boolean default true
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_row public.profiles;
begin
  select role into v_role from public.profiles where id = auth.uid();
  if v_role is distinct from 'superadmin' then
    raise exception 'Forbidden: hanya superadmin yang dapat mengubah paket tenant.' using errcode = '42501';
  end if;

  update public.profiles
  set
    subscription_tier = coalesce(p_tier, subscription_tier),
    subscription_status = coalesce(p_status, subscription_status),
    billing_cycle = coalesce(p_billing_cycle, billing_cycle),
    trial_ends_at = case when p_status = 'trial' then p_expires_at else trial_ends_at end,
    subscription_expires_at = case when p_billing_cycle = 'lifetime' then null else p_expires_at end,
    is_active = coalesce(p_is_active, is_active),
    updated_at = now()
  where id = p_target_owner_id
  returning * into v_row;

  return v_row;
end;
$$;

grant execute on function public.superadmin_update_tenant_subscription(uuid, text, text, text, timestamptz, boolean) to authenticated;

create or replace function public.claim_lifetime_promo_slot()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated integer;
begin
  update public.platform_pricing_config
  set
    lifetime_promo_claimed = lifetime_promo_claimed + 1,
    updated_at = now()
  where id = 1
    and lifetime_promo_active = true
    and lifetime_promo_claimed < lifetime_promo_quota;

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

grant execute on function public.claim_lifetime_promo_slot() to authenticated;

create or replace function public.award_referral_bonus(
  p_referred_owner_id uuid,
  p_referral_code text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_referrer_id uuid;
  v_existing integer;
begin
  if p_referral_code is null or trim(p_referral_code) = '' then
    return false;
  end if;

  select id into v_referrer_id
  from public.profiles
  where upper(referral_code) = upper(trim(p_referral_code))
    and id <> p_referred_owner_id
  limit 1;

  if v_referrer_id is null then
    return false;
  end if;

  select count(*) into v_existing
  from public.referral_rewards
  where referred_owner_id = p_referred_owner_id;

  if v_existing > 0 then
    return false;
  end if;

  insert into public.referral_rewards (referrer_owner_id, referred_owner_id, referral_code, bonus_days, status)
  values (v_referrer_id, p_referred_owner_id, upper(trim(p_referral_code)), 30, 'awarded');

  update public.profiles
  set
    subscription_expires_at = case
      when billing_cycle = 'lifetime' then null
      else greatest(coalesce(subscription_expires_at, now()), now()) + interval '30 days'
    end,
    updated_at = now()
  where id = v_referrer_id;

  return true;
end;
$$;

grant execute on function public.award_referral_bonus(uuid, text) to authenticated;
