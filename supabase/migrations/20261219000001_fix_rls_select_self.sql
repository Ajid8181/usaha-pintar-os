-- Fix "permission denied for table ..." for authenticated users on Supabase
-- RLS policies remain enabled on every table to enforce multi-tenant isolation & RBAC.

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Ensure future tables/sequences/functions created by postgres also grant access to authenticated
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO authenticated;

-- Ensure authenticated users can always read their own membership rows
-- and businesses they created, preventing redirect loops back to /onboarding.
DROP POLICY IF EXISTS businesses_select_member ON public.businesses;
CREATE POLICY businesses_select_member ON public.businesses
  FOR SELECT
  USING (created_by = auth.uid() OR public.is_business_member(id));

DROP POLICY IF EXISTS business_members_select_member ON public.business_members;
CREATE POLICY business_members_select_member ON public.business_members
  FOR SELECT
  USING (user_id = auth.uid() OR public.is_business_member(business_id));
