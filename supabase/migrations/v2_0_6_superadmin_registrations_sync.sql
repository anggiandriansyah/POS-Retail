-- ============================================================================
-- HOTFIX: Ensure Superadmin Hub can read & manage subscription_registrations
-- ============================================================================

grant select, insert, update on table public.subscription_registrations to authenticated;
grant insert on table public.subscription_registrations to anon;
