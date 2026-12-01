-- ============================================================================
-- SPRINT 9: TERMS & CONDITIONS AUDIT TRAIL, CUSTOM RECEIPT LOGO & FOOTER (v2.0.5)
-- ============================================================================

-- 1. Extend public.profiles with Terms & Conditions legal audit trail
alter table if exists public.profiles
  add column if not exists terms_accepted boolean not null default false,
  add column if not exists terms_version text not null default 'v1.0.0',
  add column if not exists terms_accepted_at timestamptz;

-- 2. Extend public.subscription_registrations with Terms & Conditions audit trail
alter table if exists public.subscription_registrations
  add column if not exists terms_accepted boolean not null default false,
  add column if not exists terms_version text not null default 'v1.0.0',
  add column if not exists terms_accepted_at timestamptz;

-- 3. Extend public.store_settings with custom receipt logo (paid tiers only)
alter table if exists public.store_settings
  add column if not exists receipt_logo_url text;

-- 4. Harden submit_subscription_registration RPC to enforce mandatory Terms acceptance
create or replace function public.submit_subscription_registration(
  p_full_name text,
  p_store_name text,
  p_email text,
  p_phone text,
  p_username text,
  p_package_tier text,
  p_payment_proof text default null,
  p_terms_accepted boolean default false,
  p_terms_version text default 'v1.0.0'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tier text := pg_catalog.lower(trim(coalesce(p_package_tier, 'gen_alpha')));
  v_amount numeric(12,2) := 0;
  v_status text := 'PENDING_APPROVAL';
  v_token text;
  v_reg_id uuid;
  v_terms_version text := coalesce(nullif(trim(p_terms_version), ''), 'v1.0.0');
begin
  if not coalesce(p_terms_accepted, false) then
    raise exception 'Persetujuan Syarat & Ketentuan serta Kebijakan Privasi wajib dicentang sebelum mendaftar.';
  end if;

  if v_tier = 'gen_beta' then
    v_amount := 20000;
  elsif v_tier = 'gen_gamma' then
    v_amount := 30000;
  else
    v_tier := 'gen_alpha';
    v_amount := 0;
    v_status := 'APPROVED';
  end if;

  v_token := md5(random()::text || clock_timestamp()::text || coalesce(p_email, ''));

  insert into public.subscription_registrations (
    full_name,
    store_name,
    email,
    phone,
    username,
    package_tier,
    amount,
    payment_method,
    payment_proof_url,
    status,
    verification_token,
    is_verified,
    verified_at,
    approved_at,
    terms_accepted,
    terms_version,
    terms_accepted_at
  ) values (
    trim(p_full_name),
    trim(p_store_name),
    pg_catalog.lower(trim(p_email)),
    trim(p_phone),
    pg_catalog.lower(trim(p_username)),
    v_tier,
    v_amount,
    case when v_tier = 'gen_alpha' then 'free' else 'midtrans_snap' end,
    p_payment_proof,
    v_status,
    v_token,
    case when v_tier = 'gen_alpha' then true else false end,
    case when v_tier = 'gen_alpha' then now() else null end,
    case when v_tier = 'gen_alpha' then now() else null end,
    true,
    v_terms_version,
    now()
  )
  returning id into v_reg_id;

  return jsonb_build_object(
    'id', v_reg_id,
    'status', v_status,
    'package_tier', v_tier,
    'amount', v_amount,
    'verification_token', v_token,
    'terms_accepted', true,
    'terms_version', v_terms_version
  );
end;
$$;
