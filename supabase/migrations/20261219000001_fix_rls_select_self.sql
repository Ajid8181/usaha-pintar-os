-- Ensure authenticated users can always read their own membership rows
-- and businesses they created, preventing silent redirect loops back to /onboarding.

DROP POLICY IF EXISTS businesses_select_member ON public.businesses;
CREATE POLICY businesses_select_member ON public.businesses
  FOR SELECT
  USING (created_by = auth.uid() OR public.is_business_member(id));

DROP POLICY IF EXISTS business_members_select_member ON public.business_members;
CREATE POLICY business_members_select_member ON public.business_members
  FOR SELECT
  USING (user_id = auth.uid() OR public.is_business_member(business_id));
