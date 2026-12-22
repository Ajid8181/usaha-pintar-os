-- Session 3: Team Invitations, Ownership Transfer, Last-Owner Safeguard & UU PDP Account Deletion
-- Safe to run multiple times (idempotent). Always backup database before running in production.

-- 1. TEAM INVITATIONS (for unregistered & registered emails, 7-day expiry)
CREATE TABLE IF NOT EXISTS public.business_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'cashier', 'viewer')),
  token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_business_invitations_business_status
  ON public.business_invitations(business_id, status, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_business_invitations_unique_pending
  ON public.business_invitations(business_id, lower(email))
  WHERE status = 'pending';

ALTER TABLE public.business_invitations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS business_invitations_select_owner_admin ON public.business_invitations;
CREATE POLICY business_invitations_select_owner_admin ON public.business_invitations
  FOR SELECT
  USING (public.has_business_role(business_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS business_invitations_insert_owner_admin ON public.business_invitations;
CREATE POLICY business_invitations_insert_owner_admin ON public.business_invitations
  FOR INSERT
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS business_invitations_update_owner_admin ON public.business_invitations;
CREATE POLICY business_invitations_update_owner_admin ON public.business_invitations
  FOR UPDATE
  USING (public.has_business_role(business_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS business_invitations_delete_owner_admin ON public.business_invitations;
CREATE POLICY business_invitations_delete_owner_admin ON public.business_invitations
  FOR DELETE
  USING (public.has_business_role(business_id, ARRAY['owner', 'admin']));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_invitations TO authenticated;

-- 2. RPC: Accept invitation by token
CREATE OR REPLACE FUNCTION public.accept_business_invitation(p_token TEXT)
RETURNS public.business_members
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_inv public.business_invitations;
  v_member public.business_members;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: silakan masuk terlebih dahulu';
  END IF;

  SELECT * INTO v_inv
  FROM public.business_invitations
  WHERE token = trim(COALESCE(p_token, ''))
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tautan undangan tidak ditemukan atau tidak valid';
  END IF;

  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'Tautan undangan ini sudah digunakan atau dibatalkan';
  END IF;

  IF v_inv.expires_at <= NOW() THEN
    UPDATE public.business_invitations SET status = 'expired' WHERE id = v_inv.id;
    RAISE EXCEPTION 'Tautan undangan sudah kedaluwarsa (lebih dari 7 hari)';
  END IF;

  INSERT INTO public.business_members (business_id, user_id, role, invited_by)
  VALUES (v_inv.business_id, v_user_id, v_inv.role, v_inv.invited_by)
  ON CONFLICT (business_id, user_id) DO UPDATE
    SET role = CASE
      WHEN public.business_members.role = 'owner' THEN 'owner'
      ELSE EXCLUDED.role
    END
  RETURNING * INTO v_member;

  UPDATE public.business_invitations
  SET status = 'accepted', accepted_at = NOW()
  WHERE id = v_inv.id;

  INSERT INTO public.audit_logs (business_id, actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_inv.business_id,
    v_user_id,
    'member.invite_accept',
    'business_members',
    v_member.id::TEXT,
    jsonb_build_object('email', v_inv.email, 'role', v_inv.role)
  );

  RETURN v_member;
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_business_invitation(TEXT) TO authenticated;

-- 3. RPC: Transfer ownership atomically (caller demoted to admin, target promoted to owner)
CREATE OR REPLACE FUNCTION public.transfer_business_ownership(
  p_business_id UUID,
  p_target_member_id UUID,
  p_confirm_name TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_business public.businesses;
  v_caller_member public.business_members;
  v_target_member public.business_members;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_business FROM public.businesses WHERE id = p_business_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usaha tidak ditemukan';
  END IF;

  IF lower(trim(COALESCE(p_confirm_name, ''))) <> lower(trim(v_business.name)) THEN
    RAISE EXCEPTION 'Konfirmasi nama usaha tidak sesuai';
  END IF;

  SELECT * INTO v_caller_member
  FROM public.business_members
  WHERE business_id = p_business_id AND user_id = v_caller_id
  FOR UPDATE;

  IF NOT FOUND OR v_caller_member.role <> 'owner' THEN
    RAISE EXCEPTION 'Forbidden: hanya Pemilik saat ini yang dapat mentransfer kepemilikan';
  END IF;

  SELECT * INTO v_target_member
  FROM public.business_members
  WHERE id = p_target_member_id AND business_id = p_business_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Anggota tujuan tidak ditemukan di usaha ini';
  END IF;

  IF v_target_member.user_id = v_caller_id THEN
    RAISE EXCEPTION 'Tidak dapat mentransfer kepemilikan ke diri sendiri';
  END IF;

  UPDATE public.business_members SET role = 'admin' WHERE id = v_caller_member.id;
  UPDATE public.business_members SET role = 'owner' WHERE id = v_target_member.id;

  INSERT INTO public.audit_logs (business_id, actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_business_id,
    v_caller_id,
    'business.ownership_transfer',
    'business_members',
    v_target_member.id::TEXT,
    jsonb_build_object('previous_owner_id', v_caller_id, 'new_owner_id', v_target_member.user_id)
  );

  RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.transfer_business_ownership(UUID, UUID, TEXT) TO authenticated;

-- 4. ACCOUNT DELETION REQUESTS (UU PDP 14-day grace period)
CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'cancelled', 'completed')),
  scheduled_for TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '14 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS account_deletion_self ON public.account_deletion_requests;
CREATE POLICY account_deletion_self ON public.account_deletion_requests
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.account_deletion_requests TO authenticated;
