-- Audit Security & Integrity Fixes Migration (2026-12-31)
-- Fixes: SEC-01, SEC-02, SEC-03, SEC-04, SEC-05, SEC-07, SEC-08, SEC-09, SEC-10
-- Safe to run multiple times (idempotent). Always backup database before running in production.

-- ============================================================================
-- 1. COLUMN UPGRADES: Numeric stock for fractional BOM recipes + Sale tax/points
-- ============================================================================
ALTER TABLE public.products
  ALTER COLUMN stock TYPE NUMERIC(14, 4) USING stock::NUMERIC(14, 4),
  ALTER COLUMN min_stock TYPE NUMERIC(14, 4) USING min_stock::NUMERIC(14, 4);

ALTER TABLE public.stock_movements
  ALTER COLUMN quantity TYPE NUMERIC(14, 4) USING quantity::NUMERIC(14, 4),
  ALTER COLUMN previous_stock TYPE NUMERIC(14, 4) USING previous_stock::NUMERIC(14, 4),
  ALTER COLUMN new_stock TYPE NUMERIC(14, 4) USING new_stock::NUMERIC(14, 4);

ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_label TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS points_redeemed INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS points_discount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS points_earned INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.sale_items
  ADD COLUMN IF NOT EXISTS variant_id TEXT,
  ADD COLUMN IF NOT EXISTS variant_name TEXT;

-- Snapshot of exact BOM ingredient deductions per sale (safe void restore even if recipe later changes)
CREATE TABLE IF NOT EXISTS public.sale_ingredient_usages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  ingredient_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  quantity NUMERIC(14, 4) NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sale_ingredient_usages_sale
  ON public.sale_ingredient_usages(business_id, sale_id);

ALTER TABLE public.sale_ingredient_usages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS sale_ingredient_usages_select_member ON public.sale_ingredient_usages;
CREATE POLICY sale_ingredient_usages_select_member ON public.sale_ingredient_usages
  FOR SELECT
  USING (public.is_business_member(business_id));

-- No direct INSERT/UPDATE/DELETE policies: only SECURITY DEFINER RPCs may write.
REVOKE INSERT, UPDATE, DELETE ON public.sale_ingredient_usages FROM authenticated, anon;
GRANT SELECT ON public.sale_ingredient_usages TO authenticated;

-- Ensure composite uniqueness on products so product_recipes can enforce same-tenant FKs (SEC-09)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.products'::regclass
      AND conname = 'products_business_id_id_key'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_business_id_id_key UNIQUE (business_id, id);
  END IF;
END $$;

-- Add same-tenant composite foreign keys on product_recipes (validated if no cross-tenant orphans)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.product_recipes'::regclass
      AND conname = 'product_recipes_business_product_fk'
  ) THEN
    ALTER TABLE public.product_recipes
      ADD CONSTRAINT product_recipes_business_product_fk
      FOREIGN KEY (business_id, product_id)
      REFERENCES public.products(business_id, id) ON DELETE CASCADE NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.product_recipes'::regclass
      AND conname = 'product_recipes_business_ingredient_fk'
  ) THEN
    ALTER TABLE public.product_recipes
      ADD CONSTRAINT product_recipes_business_ingredient_fk
      FOREIGN KEY (business_id, ingredient_id)
      REFERENCES public.products(business_id, id) ON DELETE CASCADE NOT VALID;
  END IF;
END $$;

-- ============================================================================
-- 2. PRIVATE STORAGE BUCKET FOR RECEIPT PHOTOS (SEC-08)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'receipts',
  'receipts',
  FALSE,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS receipts_select_manager ON storage.objects;
CREATE POLICY receipts_select_manager ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
    AND public.has_business_role(
      (storage.foldername(name))[1]::UUID,
      ARRAY['owner', 'admin', 'manager']
    )
  );

DROP POLICY IF EXISTS receipts_insert_manager ON storage.objects;
CREATE POLICY receipts_insert_manager ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
    AND public.has_business_role(
      (storage.foldername(name))[1]::UUID,
      ARRAY['owner', 'admin', 'manager']
    )
  );

DROP POLICY IF EXISTS receipts_delete_manager ON storage.objects;
CREATE POLICY receipts_delete_manager ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
    AND public.has_business_role(
      (storage.foldername(name))[1]::UUID,
      ARRAY['owner', 'admin', 'manager']
    )
  );

-- Media bucket: allow product photos & delete policies scoped by role and business folder
DROP POLICY IF EXISTS media_avatar_delete ON storage.objects;
CREATE POLICY media_avatar_delete ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'avatars'
    AND (storage.foldername(name))[2] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS media_logo_delete ON storage.objects;
CREATE POLICY media_logo_delete ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'logos'
    AND (storage.foldername(name))[2] ~* '^[0-9a-f-]{36}$'
    AND public.has_business_role(
      (storage.foldername(name))[2]::UUID,
      ARRAY['owner', 'admin']
    )
  );

DROP POLICY IF EXISTS media_product_upload ON storage.objects;
CREATE POLICY media_product_upload ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'products'
    AND (storage.foldername(name))[2] ~* '^[0-9a-f-]{36}$'
    AND public.has_business_role(
      (storage.foldername(name))[2]::UUID,
      ARRAY['owner', 'admin', 'manager']
    )
  );

DROP POLICY IF EXISTS media_product_delete ON storage.objects;
CREATE POLICY media_product_delete ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'products'
    AND (storage.foldername(name))[2] ~* '^[0-9a-f-]{36}$'
    AND public.has_business_role(
      (storage.foldername(name))[2]::UUID,
      ARRAY['owner', 'admin', 'manager']
    )
  );

-- ============================================================================
-- 3. SEC-04: TIGHTEN RLS & PROTECT FINANCIAL / AUDIT TABLES FROM DIRECT WRITES
-- ============================================================================
DROP POLICY IF EXISTS sales_insert_staff ON public.sales;
DROP POLICY IF EXISTS sales_update_manager ON public.sales;
DROP POLICY IF EXISTS sale_items_insert_staff ON public.sale_items;
DROP POLICY IF EXISTS debt_logs_insert_staff ON public.customer_debt_logs;
DROP POLICY IF EXISTS audit_logs_insert_member ON public.audit_logs;

REVOKE INSERT, UPDATE, DELETE ON public.sales FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.sale_items FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.customer_debt_logs FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM authenticated, anon;

-- Protect customers.debt_balance and customers.loyalty_points from direct PostgREST UPDATE
CREATE OR REPLACE FUNCTION public.protect_customer_balances()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (NEW.debt_balance IS DISTINCT FROM OLD.debt_balance
      OR NEW.loyalty_points IS DISTINCT FROM OLD.loyalty_points)
     AND COALESCE(current_setting('app.allow_customer_balance_update', TRUE), '') <> 'true'
  THEN
    RAISE EXCEPTION 'Forbidden: saldo piutang dan poin loyalitas hanya dapat diubah melalui sistem transaksi resmi';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_customer_balances ON public.customers;
CREATE TRIGGER trg_protect_customer_balances
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.protect_customer_balances();

-- Trusted audit log writer RPC (replaces direct INSERT policy)
CREATE OR REPLACE FUNCTION public.record_audit_log(
  p_business_id UUID,
  p_action TEXT,
  p_entity_type TEXT,
  p_entity_id TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.is_business_member(p_business_id) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  INSERT INTO public.audit_logs (
    business_id, actor_id, action, entity_type, entity_id, metadata
  )
  VALUES (
    p_business_id,
    v_caller_id,
    p_action,
    p_entity_type,
    p_entity_id,
    COALESCE(p_metadata, '{}'::JSONB)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_audit_log(UUID, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_audit_log(UUID, TEXT, TEXT, TEXT, JSONB) TO authenticated;

-- ============================================================================
-- 4. SEC-01: INVITATION ACCEPTANCE MUST VERIFY CALLER EMAIL
-- ============================================================================
CREATE OR REPLACE FUNCTION public.accept_business_invitation(p_token TEXT)
RETURNS public.business_members
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_caller_email TEXT;
  v_inv public.business_invitations;
  v_member public.business_members;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: silakan masuk terlebih dahulu';
  END IF;

  SELECT email INTO v_caller_email
  FROM auth.users
  WHERE id = v_user_id;

  IF v_caller_email IS NULL OR trim(v_caller_email) = '' THEN
    RAISE EXCEPTION 'Akun Anda belum memiliki alamat email terverifikasi';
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

  -- Strictly verify invitation recipient matches signed-in account email
  IF lower(trim(v_caller_email)) <> lower(trim(v_inv.email)) THEN
    RAISE EXCEPTION 'Tautan undangan ini ditujukan untuk email berbeda. Silakan masuk dengan akun yang diundang.';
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

REVOKE EXECUTE ON FUNCTION public.accept_business_invitation(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_business_invitation(TEXT) TO authenticated;

-- ============================================================================
-- 5. SEC-05: ATOMIC CUSTOMER DEBT / PAYMENT LEDGER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.record_customer_debt_atomic(
  p_business_id UUID,
  p_customer_id UUID,
  p_type TEXT,
  p_amount NUMERIC,
  p_note TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_customer public.customers;
  v_updated public.customers;
  v_log public.customer_debt_logs;
  v_amount NUMERIC(14, 2) := ROUND(COALESCE(p_amount, 0), 2);
  v_next_debt NUMERIC(14, 2);
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.has_business_role(p_business_id, ARRAY['owner', 'admin', 'manager', 'cashier']) THEN
    RAISE EXCEPTION 'Forbidden: Anda tidak memiliki izin mengelola piutang pelanggan';
  END IF;

  IF p_type NOT IN ('debt', 'payment') THEN
    RAISE EXCEPTION 'Jenis catatan piutang tidak valid';
  END IF;

  IF v_amount <= 0 THEN
    RAISE EXCEPTION 'Nominal harus lebih dari 0';
  END IF;

  SELECT * INTO v_customer
  FROM public.customers
  WHERE id = p_customer_id AND business_id = p_business_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pelanggan tidak ditemukan';
  END IF;

  IF p_type = 'payment' AND v_amount > COALESCE(v_customer.debt_balance, 0) THEN
    RAISE EXCEPTION 'Nominal pembayaran melebihi sisa hutang pelanggan';
  END IF;

  v_next_debt := CASE
    WHEN p_type = 'debt' THEN COALESCE(v_customer.debt_balance, 0) + v_amount
    ELSE GREATEST(0, COALESCE(v_customer.debt_balance, 0) - v_amount)
  END;

  PERFORM set_config('app.allow_customer_balance_update', 'true', TRUE);

  UPDATE public.customers
  SET debt_balance = v_next_debt,
      updated_at = NOW()
  WHERE id = v_customer.id
  RETURNING * INTO v_updated;

  INSERT INTO public.customer_debt_logs (
    business_id, customer_id, type, amount, note, created_by
  )
  VALUES (
    p_business_id, p_customer_id, p_type, v_amount, COALESCE(trim(p_note), ''), v_caller_id
  )
  RETURNING * INTO v_log;

  INSERT INTO public.audit_logs (business_id, actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_business_id,
    v_caller_id,
    CASE WHEN p_type = 'debt' THEN 'customer.debt_add' ELSE 'customer.debt_payment' END,
    'customers',
    p_customer_id::TEXT,
    jsonb_build_object(
      'amount', v_amount,
      'previous_debt', COALESCE(v_customer.debt_balance, 0),
      'new_debt', v_next_debt,
      'note', COALESCE(trim(p_note), '')
    )
  );

  RETURN jsonb_build_object('customer', to_jsonb(v_updated), 'log', to_jsonb(v_log));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_customer_debt_atomic(UUID, UUID, TEXT, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_customer_debt_atomic(UUID, UUID, TEXT, NUMERIC, TEXT) TO authenticated;

-- ============================================================================
-- 6. UPGRADE adjust_stock_atomic FOR NUMERIC STOCK
-- ============================================================================
DROP FUNCTION IF EXISTS public.adjust_stock_atomic(UUID, UUID, TEXT, INTEGER, TEXT);
DROP FUNCTION IF EXISTS public.adjust_stock_atomic(UUID, UUID, TEXT, NUMERIC, TEXT);

CREATE OR REPLACE FUNCTION public.adjust_stock_atomic(
  p_business_id UUID,
  p_product_id UUID,
  p_type TEXT,
  p_quantity NUMERIC,
  p_note TEXT DEFAULT ''
)
RETURNS public.products
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_product public.products;
  v_new_stock NUMERIC(14, 4);
  v_delta NUMERIC(14, 4);
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.has_business_role(p_business_id, ARRAY['owner', 'admin', 'manager']) THEN
    RAISE EXCEPTION 'Forbidden: Anda tidak memiliki izin mengubah stok';
  END IF;

  IF p_type NOT IN ('in', 'out', 'adjustment') THEN
    RAISE EXCEPTION 'Tipe pergerakan stok tidak valid';
  END IF;

  IF p_quantity IS NULL OR p_quantity < 0 THEN
    RAISE EXCEPTION 'Jumlah stok harus >= 0';
  END IF;

  SELECT * INTO v_product
  FROM public.products
  WHERE id = p_product_id AND business_id = p_business_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produk tidak ditemukan di bisnis ini';
  END IF;

  IF p_type = 'in' THEN
    IF p_quantity = 0 THEN RAISE EXCEPTION 'Jumlah stok masuk harus > 0'; END IF;
    v_new_stock := v_product.stock + p_quantity;
    v_delta := p_quantity;
  ELSIF p_type = 'out' THEN
    IF p_quantity = 0 THEN RAISE EXCEPTION 'Jumlah stok keluar harus > 0'; END IF;
    v_new_stock := v_product.stock - p_quantity;
    v_delta := -p_quantity;
  ELSE
    v_new_stock := p_quantity;
    v_delta := p_quantity - v_product.stock;
  END IF;

  IF v_new_stock < 0 THEN
    RAISE EXCEPTION 'Stok tidak mencukupi (stok saat ini: %)', v_product.stock;
  END IF;

  UPDATE public.products
  SET stock = v_new_stock,
      updated_at = NOW()
  WHERE id = v_product.id
  RETURNING * INTO v_product;

  INSERT INTO public.stock_movements (
    business_id, product_id, type, quantity, previous_stock, new_stock, note, created_by
  )
  VALUES (
    p_business_id, v_product.id, p_type, v_delta, v_product.stock - v_delta, v_new_stock, COALESCE(trim(p_note), ''), v_caller_id
  );

  RETURN v_product;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.adjust_stock_atomic(UUID, UUID, TEXT, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.adjust_stock_atomic(UUID, UUID, TEXT, NUMERIC, TEXT) TO authenticated;

-- ============================================================================
-- 7. SEC-09: ATOMIC PRODUCT RECIPE (BOM) SAVE WITH SAME-TENANT VALIDATION
-- ============================================================================
CREATE OR REPLACE FUNCTION public.save_product_recipe_atomic(
  p_business_id UUID,
  p_product_id UUID,
  p_items JSONB DEFAULT '[]'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_product public.products;
  v_item JSONB;
  v_ing_id UUID;
  v_qty NUMERIC(14, 4);
  v_ing_cost NUMERIC(14, 2);
  v_estimated_cost NUMERIC(14, 2) := 0;
  v_row_count INTEGER := 0;
  v_dedup JSONB := '{}'::JSONB;
  v_key TEXT;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.has_business_role(p_business_id, ARRAY['owner', 'admin', 'manager']) THEN
    RAISE EXCEPTION 'Forbidden: Anda tidak memiliki izin mengatur resep produk';
  END IF;

  SELECT * INTO v_product
  FROM public.products
  WHERE id = p_product_id AND business_id = p_business_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produk tidak ditemukan di bisnis ini';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'Format komposisi resep tidak valid';
  END IF;

  -- Validate & deduplicate all ingredients BEFORE deleting existing recipe rows
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    v_ing_id := (v_item ->> 'ingredient_id')::UUID;
    v_qty := (v_item ->> 'quantity')::NUMERIC(14, 4);

    IF v_ing_id = p_product_id THEN
      RAISE EXCEPTION 'Produk tidak dapat menjadi bahan baku untuk dirinya sendiri';
    END IF;

    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Takaran bahan harus lebih dari 0';
    END IF;

    SELECT cost_price INTO v_ing_cost
    FROM public.products
    WHERE id = v_ing_id AND business_id = p_business_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Bahan baku tidak ditemukan di usaha ini';
    END IF;

    v_key := v_ing_id::TEXT;
    IF v_dedup ? v_key THEN
      v_dedup := jsonb_set(v_dedup, ARRAY[v_key], to_jsonb((v_dedup ->> v_key)::NUMERIC(14, 4) + v_qty));
    ELSE
      v_dedup := jsonb_set(v_dedup, ARRAY[v_key], to_jsonb(v_qty));
    END IF;
  END LOOP;

  -- Replace atomically
  DELETE FROM public.product_recipes
  WHERE business_id = p_business_id AND product_id = p_product_id;

  FOR v_key IN SELECT jsonb_object_keys(v_dedup)
  LOOP
    v_ing_id := v_key::UUID;
    v_qty := (v_dedup ->> v_key)::NUMERIC(14, 4);

    SELECT cost_price INTO v_ing_cost
    FROM public.products
    WHERE id = v_ing_id AND business_id = p_business_id;

    INSERT INTO public.product_recipes (business_id, product_id, ingredient_id, quantity)
    VALUES (p_business_id, p_product_id, v_ing_id, v_qty);

    v_estimated_cost := v_estimated_cost + (COALESCE(v_ing_cost, 0) * v_qty);
    v_row_count := v_row_count + 1;
  END LOOP;

  IF v_row_count > 0 THEN
    UPDATE public.products
    SET cost_price = ROUND(v_estimated_cost, 2),
        updated_at = NOW()
    WHERE id = p_product_id AND business_id = p_business_id;
  END IF;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'estimated_cost', ROUND(v_estimated_cost, 2),
    'item_count', v_row_count
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.save_product_recipe_atomic(UUID, UUID, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_product_recipe_atomic(UUID, UUID, JSONB) TO authenticated;

-- ============================================================================
-- 8. SEC-02, SEC-03, SEC-10: ATOMIC SALE CREATION
--    Single transaction: advisory lock idempotency + variants + wholesale
--    + BOM recipe lock/deduct + loyalty points + server-side tax calculation
-- ============================================================================
DROP FUNCTION IF EXISTS public.create_sale_atomic(UUID, UUID, TEXT, NUMERIC, TEXT, JSONB);
DROP FUNCTION IF EXISTS public.create_sale_atomic(UUID, UUID, TEXT, NUMERIC, TEXT, JSONB, TEXT);
DROP FUNCTION IF EXISTS public.create_sale_atomic(UUID, UUID, TEXT, NUMERIC, INTEGER, TEXT, JSONB, TEXT);

CREATE OR REPLACE FUNCTION public.create_sale_atomic(
  p_business_id UUID,
  p_customer_id UUID DEFAULT NULL,
  p_payment_method TEXT DEFAULT 'cash',
  p_discount NUMERIC DEFAULT 0,
  p_points_redeemed INTEGER DEFAULT 0,
  p_notes TEXT DEFAULT '',
  p_items JSONB DEFAULT '[]'::JSONB,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_caller_role TEXT;
  v_biz RECORD;
  v_existing public.sales;
  v_clean_key TEXT := NULLIF(trim(COALESCE(p_idempotency_key, '')), '');
  v_item JSONB;
  v_product public.products;
  v_ing public.products;
  v_recipe RECORD;
  v_qty INTEGER;
  v_product_id UUID;
  v_variant_id TEXT;
  v_variant_obj JSONB;
  v_variant_name TEXT;
  v_unit_price NUMERIC(14, 2);
  v_subtotal NUMERIC(14, 2) := 0;
  v_total_cost NUMERIC(14, 2) := 0;
  v_discount NUMERIC(14, 2) := GREATEST(ROUND(COALESCE(p_discount, 0), 0), 0);
  v_points_redeemed INTEGER := GREATEST(COALESCE(p_points_redeemed, 0), 0);
  v_points_discount NUMERIC(14, 2) := 0;
  v_points_earned INTEGER := 0;
  v_point_value NUMERIC(14, 2) := 0;
  v_amount_per_point NUMERIC(14, 2) := 10000;
  v_loyalty_enabled BOOLEAN := FALSE;
  v_after_discount NUMERIC(14, 2);
  v_tax_enabled BOOLEAN := FALSE;
  v_tax_label TEXT := '';
  v_tax_percent NUMERIC(5, 2) := 0;
  v_tax_amount NUMERIC(14, 2) := 0;
  v_total NUMERIC(14, 2);
  v_profit NUMERIC(14, 2);
  v_sale public.sales;
  v_invoice TEXT;
  v_customer public.customers;
  v_prod_totals JSONB := '{}'::JSONB;
  v_ing_totals JSONB := '{}'::JSONB;
  v_key TEXT;
  v_needed NUMERIC(14, 4);
  v_prev_stock NUMERIC(14, 4);
  v_next_stock NUMERIC(14, 4);
  v_updated_variants JSONB;
  v_variant_stock NUMERIC(14, 4);
  v_item_subtotal NUMERIC(14, 2);
  v_item_cost NUMERIC(14, 2);
  v_line_discount_share NUMERIC(14, 2);
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT role INTO v_caller_role
  FROM public.business_members
  WHERE business_id = p_business_id AND user_id = v_caller_id;

  IF v_caller_role IS NULL OR v_caller_role NOT IN ('owner', 'admin', 'manager', 'cashier') THEN
    RAISE EXCEPTION 'Forbidden: Anda tidak memiliki izin mencatat penjualan';
  END IF;

  IF p_payment_method NOT IN ('cash', 'qris', 'transfer', 'debit', 'credit') THEN
    RAISE EXCEPTION 'Metode pembayaran tidak valid';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Minimal 1 produk harus dipilih untuk transaksi';
  END IF;

  -- Serialize concurrent retries carrying the same idempotency key for this business
  IF v_clean_key IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext(p_business_id::TEXT || ':' || v_clean_key));

    SELECT * INTO v_existing
    FROM public.sales
    WHERE business_id = p_business_id AND idempotency_key = v_clean_key
    LIMIT 1;

    IF FOUND THEN
      RETURN jsonb_build_object('sale', to_jsonb(v_existing), 'was_replayed', TRUE);
    END IF;
  END IF;

  -- Read authoritative business tax & loyalty settings
  SELECT
    COALESCE(tax_enabled, FALSE) AS tax_enabled,
    COALESCE(tax_label, 'Pajak') AS tax_label,
    COALESCE(tax_percent, 0) AS tax_percent,
    COALESCE(loyalty_settings, '{}'::JSONB) AS loyalty_settings
  INTO v_biz
  FROM public.businesses
  WHERE id = p_business_id;

  v_tax_enabled := v_biz.tax_enabled AND v_biz.tax_percent > 0;
  v_tax_percent := v_biz.tax_percent;
  v_tax_label := CASE WHEN v_tax_enabled THEN v_biz.tax_label ELSE '' END;

  v_loyalty_enabled := COALESCE((v_biz.loyalty_settings ->> 'enabled')::BOOLEAN, FALSE);
  v_amount_per_point := GREATEST(100, COALESCE((v_biz.loyalty_settings ->> 'amount_per_point')::NUMERIC, 10000));
  v_point_value := GREATEST(0, COALESCE((v_biz.loyalty_settings ->> 'point_value')::NUMERIC, 0));

  IF p_customer_id IS NOT NULL THEN
    SELECT * INTO v_customer
    FROM public.customers
    WHERE id = p_customer_id AND business_id = p_business_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Pelanggan tidak ditemukan di bisnis ini';
    END IF;
  ELSIF v_points_redeemed > 0 THEN
    RAISE EXCEPTION 'Pilih pelanggan terlebih dahulu untuk menukar poin loyalitas';
  END IF;

  -- Aggregate requested quantities per product for deterministic locking & wholesale check
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item ->> 'product_id')::UUID;
    v_qty := COALESCE((v_item ->> 'quantity')::INTEGER, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Kuantitas produk harus lebih dari 0';
    END IF;
    v_key := v_product_id::TEXT;
    IF v_prod_totals ? v_key THEN
      v_prod_totals := jsonb_set(v_prod_totals, ARRAY[v_key], to_jsonb((v_prod_totals ->> v_key)::NUMERIC + v_qty));
    ELSE
      v_prod_totals := jsonb_set(v_prod_totals, ARRAY[v_key], to_jsonb(v_qty));
    END IF;
  END LOOP;

  -- Lock all sold products in deterministic UUID order & validate stock + type
  FOR v_key IN SELECT k FROM jsonb_object_keys(v_prod_totals) AS k ORDER BY k
  LOOP
    v_product_id := v_key::UUID;
    v_needed := (v_prod_totals ->> v_key)::NUMERIC(14, 4);

    SELECT * INTO v_product
    FROM public.products
    WHERE id = v_product_id
      AND business_id = p_business_id
      AND is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk tidak ditemukan atau tidak aktif di bisnis ini';
    END IF;

    IF COALESCE(v_product.product_type, 'sellable') = 'ingredient' THEN
      RAISE EXCEPTION 'Bahan baku "%" tidak dapat dijual langsung di kasir', v_product.name;
    END IF;

    IF v_product.stock < v_needed THEN
      RAISE EXCEPTION 'Stok produk "%" tidak mencukupi (tersedia: %, diminta: %)', v_product.name, v_product.stock, v_needed;
    END IF;

    -- Accumulate BOM recipe ingredient requirements
    FOR v_recipe IN
      SELECT ingredient_id, quantity
      FROM public.product_recipes
      WHERE business_id = p_business_id AND product_id = v_product_id
    LOOP
      IF v_ing_totals ? (v_recipe.ingredient_id::TEXT) THEN
        v_ing_totals := jsonb_set(
          v_ing_totals,
          ARRAY[v_recipe.ingredient_id::TEXT],
          to_jsonb((v_ing_totals ->> (v_recipe.ingredient_id::TEXT))::NUMERIC(14, 4) + (v_recipe.quantity * v_needed))
        );
      ELSE
        v_ing_totals := jsonb_set(
          v_ing_totals,
          ARRAY[v_recipe.ingredient_id::TEXT],
          to_jsonb(v_recipe.quantity * v_needed)
        );
      END IF;
    END LOOP;
  END LOOP;

  -- Lock & validate all BOM ingredients in deterministic UUID order
  FOR v_key IN SELECT k FROM jsonb_object_keys(v_ing_totals) AS k ORDER BY k
  LOOP
    v_needed := (v_ing_totals ->> v_key)::NUMERIC(14, 4);

    SELECT * INTO v_ing
    FROM public.products
    WHERE id = v_key::UUID AND business_id = p_business_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Salah satu bahan baku resep tidak ditemukan';
    END IF;

    IF v_ing.stock < v_needed THEN
      RAISE EXCEPTION 'Stok bahan baku "%" tidak cukup (butuh % %, tersedia % %)',
        v_ing.name, v_needed, v_ing.unit, v_ing.stock, v_ing.unit;
    END IF;
  END LOOP;

  -- Calculate authoritative subtotal & cost (supporting variants + wholesale)
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item ->> 'product_id')::UUID;
    v_qty := (v_item ->> 'quantity')::INTEGER;
    v_variant_id := NULLIF(trim(COALESCE(v_item ->> 'variant_id', '')), '');
    v_variant_obj := NULL;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = v_product_id AND business_id = p_business_id;

    IF v_variant_id IS NOT NULL THEN
      SELECT elem INTO v_variant_obj
      FROM jsonb_array_elements(COALESCE(v_product.variants, '[]'::JSONB)) AS elem
      WHERE elem ->> 'id' = v_variant_id
      LIMIT 1;

      IF v_variant_obj IS NULL THEN
        RAISE EXCEPTION 'Varian tidak ditemukan untuk produk "%"', v_product.name;
      END IF;

      -- Check variant-specific stock if defined (non-null)
      IF (v_variant_obj -> 'stock') IS NOT NULL AND jsonb_typeof(v_variant_obj -> 'stock') = 'number' THEN
        v_variant_stock := (v_variant_obj ->> 'stock')::NUMERIC(14, 4);
        IF v_variant_stock < v_qty THEN
          RAISE EXCEPTION 'Stok varian "%" untuk "%" tidak cukup (tersedia: %)',
            v_variant_obj ->> 'name', v_product.name, v_variant_stock;
        END IF;
      END IF;

      v_unit_price := GREATEST(0, v_product.sell_price + COALESCE((v_variant_obj ->> 'price_diff')::NUMERIC, 0));
    ELSIF v_product.wholesale_price IS NOT NULL
      AND v_product.wholesale_price > 0
      AND v_qty >= COALESCE(v_product.wholesale_min_qty, 1)
    THEN
      v_unit_price := v_product.wholesale_price;
    ELSE
      v_unit_price := v_product.sell_price;
    END IF;

    v_subtotal := v_subtotal + (v_unit_price * v_qty);
    v_total_cost := v_total_cost + (v_product.cost_price * v_qty);
  END LOOP;

  IF v_discount > v_subtotal THEN
    RAISE EXCEPTION 'Diskon tidak boleh melebihi subtotal transaksi';
  END IF;

  -- Validate & compute loyalty points redemption server-side
  IF v_points_redeemed > 0 THEN
    IF NOT v_loyalty_enabled THEN
      RAISE EXCEPTION 'Fitur poin loyalitas sedang tidak aktif';
    END IF;
    IF v_points_redeemed > COALESCE(v_customer.loyalty_points, 0) THEN
      RAISE EXCEPTION 'Poin pelanggan tidak mencukupi (tersedia: % poin)', COALESCE(v_customer.loyalty_points, 0);
    END IF;
    v_points_discount := LEAST(v_subtotal - v_discount, ROUND(v_points_redeemed * v_point_value, 0));
  END IF;

  v_after_discount := GREATEST(0, v_subtotal - v_discount - v_points_discount);
  v_tax_amount := CASE
    WHEN v_tax_enabled THEN ROUND((v_after_discount * v_tax_percent) / 100, 0)
    ELSE 0
  END;
  v_total := v_after_discount + v_tax_amount;
  -- Net profit excludes pass-through tax
  v_profit := v_after_discount - v_total_cost;

  IF p_customer_id IS NOT NULL AND v_loyalty_enabled THEN
    v_points_earned := FLOOR(v_total / v_amount_per_point)::INTEGER;
  END IF;

  v_invoice := 'INV-' || to_char(NOW(), 'YYYYMMDD-HH24MISS') || '-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 4));

  INSERT INTO public.sales (
    business_id, invoice_number, customer_id, cashier_id,
    payment_method, status, subtotal, discount, tax_amount, tax_label,
    points_redeemed, points_discount, points_earned,
    total, total_cost, profit, notes, idempotency_key
  )
  VALUES (
    p_business_id, v_invoice, p_customer_id, v_caller_id,
    p_payment_method, 'completed', v_subtotal, v_discount + v_points_discount, v_tax_amount, v_tax_label,
    v_points_redeemed, v_points_discount, v_points_earned,
    v_total, v_total_cost, v_profit, COALESCE(trim(p_notes), ''), v_clean_key
  )
  RETURNING * INTO v_sale;

  -- Insert sale_items, deduct main/variant product stocks & record movements
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) ORDER BY (value ->> 'product_id')
  LOOP
    v_product_id := (v_item ->> 'product_id')::UUID;
    v_qty := (v_item ->> 'quantity')::INTEGER;
    v_variant_id := NULLIF(trim(COALESCE(v_item ->> 'variant_id', '')), '');
    v_variant_obj := NULL;
    v_variant_name := NULL;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = v_product_id AND business_id = p_business_id;

    IF v_variant_id IS NOT NULL THEN
      SELECT elem INTO v_variant_obj
      FROM jsonb_array_elements(COALESCE(v_product.variants, '[]'::JSONB)) AS elem
      WHERE elem ->> 'id' = v_variant_id
      LIMIT 1;
      v_variant_name := v_variant_obj ->> 'name';
      v_unit_price := GREATEST(0, v_product.sell_price + COALESCE((v_variant_obj ->> 'price_diff')::NUMERIC, 0));

      -- Check variant-specific stock if defined (non-null)
      IF (v_variant_obj -> 'stock') IS NOT NULL AND jsonb_typeof(v_variant_obj -> 'stock') = 'number' THEN
        SELECT jsonb_agg(
          CASE
            WHEN elem ->> 'id' = v_variant_id THEN
              CASE
                WHEN (elem ->> 'stock')::NUMERIC < v_qty
                  THEN jsonb_set(elem, '{stock}', to_jsonb(-1))
                ELSE jsonb_set(elem, '{stock}', to_jsonb((elem ->> 'stock')::NUMERIC - v_qty))
              END
            ELSE elem
          END
        ) INTO v_updated_variants
        FROM jsonb_array_elements(COALESCE(v_product.variants, '[]'::JSONB)) AS elem;

        IF EXISTS (
          SELECT 1 FROM jsonb_array_elements(COALESCE(v_updated_variants, '[]'::JSONB)) AS elem
          WHERE elem ->> 'id' = v_variant_id AND (elem ->> 'stock')::NUMERIC < 0
        ) THEN
          RAISE EXCEPTION 'Stok varian "%" untuk "%" tidak mencukupi',
            v_variant_name, v_product.name;
        END IF;

        UPDATE public.products
        SET variants = COALESCE(v_updated_variants, v_product.variants)
        WHERE id = v_product.id;
      END IF;
    ELSIF v_product.wholesale_price IS NOT NULL
      AND v_product.wholesale_price > 0
      AND v_qty >= COALESCE(v_product.wholesale_min_qty, 1)
    THEN
      v_unit_price := v_product.wholesale_price;
    ELSE
      v_unit_price := v_product.sell_price;
    END IF;

    v_item_subtotal := v_unit_price * v_qty;
    v_item_cost := v_product.cost_price * v_qty;
    v_line_discount_share := 0;

    INSERT INTO public.sale_items (
      business_id, sale_id, product_id, product_name, variant_id, variant_name,
      quantity, unit_price, unit_cost, subtotal, profit
    )
    VALUES (
      p_business_id,
      v_sale.id,
      v_product.id,
      CASE WHEN v_variant_name IS NOT NULL THEN v_product.name || ' (' || v_variant_name || ')' ELSE v_product.name END,
      v_variant_id,
      v_variant_name,
      v_qty,
      v_unit_price,
      v_product.cost_price,
      v_item_subtotal,
      v_item_subtotal - v_line_discount_share - v_item_cost
    );

    v_prev_stock := v_product.stock;
    v_next_stock := v_prev_stock - v_qty;

    UPDATE public.products
    SET stock = v_next_stock,
        updated_at = NOW()
    WHERE id = v_product.id;

    INSERT INTO public.stock_movements (
      business_id, product_id, type, quantity, previous_stock, new_stock, reference_id, note, created_by
    )
    VALUES (
      p_business_id, v_product.id, 'sale', -v_qty, v_prev_stock, v_next_stock,
      v_sale.id, 'Penjualan ' || v_invoice, v_caller_id
    );
  END LOOP;

  -- Deduct BOM ingredient stocks atomically & record snapshot for void restore
  FOR v_key IN SELECT k FROM jsonb_object_keys(v_ing_totals) AS k ORDER BY k
  LOOP
    v_needed := (v_ing_totals ->> v_key)::NUMERIC(14, 4);

    SELECT * INTO v_ing
    FROM public.products
    WHERE id = v_key::UUID AND business_id = p_business_id;

    v_prev_stock := v_ing.stock;
    v_next_stock := GREATEST(0, v_prev_stock - v_needed);

    UPDATE public.products
    SET stock = v_next_stock,
        updated_at = NOW()
    WHERE id = v_ing.id;

    INSERT INTO public.stock_movements (
      business_id, product_id, type, quantity, previous_stock, new_stock, reference_id, note, created_by
    )
    VALUES (
      p_business_id, v_ing.id, 'sale', -v_needed, v_prev_stock, v_next_stock,
      v_sale.id, 'Pemakaian resep ' || v_invoice, v_caller_id
    );

    INSERT INTO public.sale_ingredient_usages (
      business_id, sale_id, ingredient_id, quantity
    )
    VALUES (
      p_business_id, v_sale.id, v_ing.id, v_needed
    );
  END LOOP;

  -- Update customer loyalty points atomically
  IF p_customer_id IS NOT NULL AND (v_points_earned > 0 OR v_points_redeemed > 0) THEN
    PERFORM set_config('app.allow_customer_balance_update', 'true', TRUE);

    UPDATE public.customers
    SET loyalty_points = GREATEST(0, COALESCE(loyalty_points, 0) - v_points_redeemed + v_points_earned),
        updated_at = NOW()
    WHERE id = p_customer_id AND business_id = p_business_id;
  END IF;

  -- Audit flag if cashier grants >= 50% manual discount
  IF v_caller_role = 'cashier' AND v_subtotal > 0 AND v_discount >= (v_subtotal * 0.5) THEN
    INSERT INTO public.audit_logs (business_id, actor_id, action, entity_type, entity_id, metadata)
    VALUES (
      p_business_id,
      v_caller_id,
      'sale.large_discount',
      'sales',
      v_sale.id::TEXT,
      jsonb_build_object(
        'invoice_number', v_invoice,
        'subtotal', v_subtotal,
        'discount', v_discount,
        'cashier_role', v_caller_role
      )
    );
  END IF;

  RETURN jsonb_build_object('sale', to_jsonb(v_sale), 'was_replayed', FALSE);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_sale_atomic(UUID, UUID, TEXT, NUMERIC, INTEGER, TEXT, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_sale_atomic(UUID, UUID, TEXT, NUMERIC, INTEGER, TEXT, JSONB, TEXT) TO authenticated;

-- ============================================================================
-- 9. SEC-07: ATOMIC VOID SALE (restores product, variant, BOM & loyalty points)
-- ============================================================================
DROP FUNCTION IF EXISTS public.void_sale_atomic(UUID, UUID);
DROP FUNCTION IF EXISTS public.void_sale_atomic(UUID, UUID, TEXT);

CREATE OR REPLACE FUNCTION public.void_sale_atomic(
  p_business_id UUID,
  p_sale_id UUID,
  p_reason TEXT DEFAULT ''
)
RETURNS public.sales
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_sale public.sales;
  v_item RECORD;
  v_usage RECORD;
  v_product public.products;
  v_ing public.products;
  v_updated_variants JSONB;
  v_clean_reason TEXT := trim(COALESCE(p_reason, ''));
  v_voided_at TIMESTAMPTZ := NOW();
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.has_business_role(p_business_id, ARRAY['owner', 'admin', 'manager']) THEN
    RAISE EXCEPTION 'Forbidden: hanya owner, admin, atau manager yang dapat membatalkan transaksi';
  END IF;

  IF char_length(v_clean_reason) < 3 THEN
    RAISE EXCEPTION 'Alasan pembatalan wajib diisi minimal 3 karakter';
  END IF;

  SELECT * INTO v_sale
  FROM public.sales
  WHERE id = p_sale_id AND business_id = p_business_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan';
  END IF;

  IF v_sale.status = 'voided' THEN
    RAISE EXCEPTION 'Transaksi sudah dibatalkan sebelumnya';
  END IF;

  -- Restore main & variant product stocks
  FOR v_item IN
    SELECT * FROM public.sale_items WHERE sale_id = v_sale.id AND product_id IS NOT NULL
  LOOP
    SELECT * INTO v_product
    FROM public.products
    WHERE id = v_item.product_id AND business_id = p_business_id
    FOR UPDATE;

    IF FOUND THEN
      IF v_item.variant_id IS NOT NULL THEN
        SELECT jsonb_agg(
          CASE
            WHEN elem ->> 'id' = v_item.variant_id
              AND (elem -> 'stock') IS NOT NULL
              AND jsonb_typeof(elem -> 'stock') = 'number'
              THEN jsonb_set(elem, '{stock}', to_jsonb((elem ->> 'stock')::NUMERIC + v_item.quantity))
            ELSE elem
          END
        ) INTO v_updated_variants
        FROM jsonb_array_elements(COALESCE(v_product.variants, '[]'::JSONB)) AS elem;
      ELSE
        v_updated_variants := v_product.variants;
      END IF;

      UPDATE public.products
      SET stock = stock + v_item.quantity,
          variants = COALESCE(v_updated_variants, v_product.variants),
          updated_at = NOW()
      WHERE id = v_product.id;

      INSERT INTO public.stock_movements (
        business_id, product_id, type, quantity, previous_stock, new_stock, reference_id, note, created_by
      )
      VALUES (
        p_business_id, v_product.id, 'adjustment', v_item.quantity,
        v_product.stock, v_product.stock + v_item.quantity,
        v_sale.id, 'Pembatalan ' || v_sale.invoice_number, v_caller_id
      );
    END IF;
  END LOOP;

  -- Restore BOM ingredient stocks recorded at sale time
  FOR v_usage IN
    SELECT * FROM public.sale_ingredient_usages
    WHERE sale_id = v_sale.id AND business_id = p_business_id AND ingredient_id IS NOT NULL
  LOOP
    SELECT * INTO v_ing
    FROM public.products
    WHERE id = v_usage.ingredient_id AND business_id = p_business_id
    FOR UPDATE;

    IF FOUND THEN
      UPDATE public.products
      SET stock = stock + v_usage.quantity,
          updated_at = NOW()
      WHERE id = v_ing.id;

      INSERT INTO public.stock_movements (
        business_id, product_id, type, quantity, previous_stock, new_stock, reference_id, note, created_by
      )
      VALUES (
        p_business_id, v_ing.id, 'adjustment', v_usage.quantity,
        v_ing.stock, v_ing.stock + v_usage.quantity,
        v_sale.id, 'Pengembalian bahan batal ' || v_sale.invoice_number, v_caller_id
      );
    END IF;
  END LOOP;

  -- Reverse loyalty points earned and restore points redeemed
  IF v_sale.customer_id IS NOT NULL
     AND (COALESCE(v_sale.points_earned, 0) > 0 OR COALESCE(v_sale.points_redeemed, 0) > 0)
  THEN
    PERFORM set_config('app.allow_customer_balance_update', 'true', TRUE);

    UPDATE public.customers
    SET loyalty_points = GREATEST(0, COALESCE(loyalty_points, 0) - COALESCE(v_sale.points_earned, 0) + COALESCE(v_sale.points_redeemed, 0)),
        updated_at = NOW()
    WHERE id = v_sale.customer_id AND business_id = p_business_id;
  END IF;

  UPDATE public.sales
  SET status = 'voided',
      void_reason = v_clean_reason,
      voided_by = v_caller_id,
      voided_at = v_voided_at
  WHERE id = v_sale.id
  RETURNING * INTO v_sale;

  INSERT INTO public.audit_logs (business_id, actor_id, action, entity_type, entity_id, metadata)
  VALUES (
    p_business_id,
    v_caller_id,
    'sale.void',
    'sales',
    v_sale.id::TEXT,
    jsonb_build_object(
      'invoice_number', v_sale.invoice_number,
      'reason', v_clean_reason,
      'voided_at', v_voided_at
    )
  );

  RETURN v_sale;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.void_sale_atomic(UUID, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.void_sale_atomic(UUID, UUID, TEXT) TO authenticated;
