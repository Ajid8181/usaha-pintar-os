-- Usaha Pintar OS: Security hardening, Audit Logs, POS Idempotency & Performance Indexes
-- Note: Safe to run multiple times (uses IF NOT EXISTS / CREATE OR REPLACE).

-- 1. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_business_created
  ON public.audit_logs(business_id, created_at DESC);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS audit_logs_select_owner_admin ON public.audit_logs;
CREATE POLICY audit_logs_select_owner_admin ON public.audit_logs
  FOR SELECT
  USING (public.has_business_role(business_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS audit_logs_insert_member ON public.audit_logs;
CREATE POLICY audit_logs_insert_member ON public.audit_logs
  FOR INSERT
  WITH CHECK (public.is_business_member(business_id) AND actor_id = auth.uid());

GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

-- 2. PERFORMANCE INDEXES FOR REPORTS & PRODUCT SEARCH
CREATE INDEX IF NOT EXISTS idx_products_business_name
  ON public.products(business_id, name);

CREATE INDEX IF NOT EXISTS idx_sales_business_status_sold_at
  ON public.sales(business_id, status, sold_at DESC);

CREATE INDEX IF NOT EXISTS idx_customers_business_name
  ON public.customers(business_id, name);

-- 3. POS IDEMPOTENCY KEY (prevents double-charge & duplicate stock deduction on retry/double-tap)
ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_sales_business_idempotency
  ON public.sales(business_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE OR REPLACE FUNCTION public.create_sale_atomic(
  p_business_id UUID,
  p_customer_id UUID DEFAULT NULL,
  p_payment_method TEXT DEFAULT 'cash',
  p_discount NUMERIC DEFAULT 0,
  p_notes TEXT DEFAULT '',
  p_items JSONB DEFAULT '[]'::JSONB,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS public.sales
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_existing public.sales;
  v_item JSONB;
  v_product public.products;
  v_qty INTEGER;
  v_subtotal NUMERIC(14, 2) := 0;
  v_total_cost NUMERIC(14, 2) := 0;
  v_discount NUMERIC(14, 2) := GREATEST(COALESCE(p_discount, 0), 0);
  v_total NUMERIC(14, 2);
  v_profit NUMERIC(14, 2);
  v_sale public.sales;
  v_invoice TEXT;
  v_item_subtotal NUMERIC(14, 2);
  v_item_cost NUMERIC(14, 2);
  v_clean_key TEXT := NULLIF(trim(COALESCE(p_idempotency_key, '')), '');
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.has_business_role(p_business_id, ARRAY['owner', 'admin', 'manager', 'cashier']) THEN
    RAISE EXCEPTION 'Forbidden: Anda tidak memiliki izin mencatat penjualan';
  END IF;

  -- Idempotency check: return existing sale if the same key was already processed
  IF v_clean_key IS NOT NULL THEN
    SELECT * INTO v_existing
    FROM public.sales
    WHERE business_id = p_business_id AND idempotency_key = v_clean_key
    LIMIT 1;

    IF FOUND THEN
      RETURN v_existing;
    END IF;
  END IF;

  IF p_payment_method NOT IN ('cash', 'qris', 'transfer', 'debit', 'credit') THEN
    RAISE EXCEPTION 'Metode pembayaran tidak valid';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Minimal 1 produk harus dipilih untuk transaksi';
  END IF;

  IF p_customer_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.customers WHERE id = p_customer_id AND business_id = p_business_id
    ) THEN
      RAISE EXCEPTION 'Pelanggan tidak ditemukan di bisnis ini';
    END IF;
  END IF;

  v_invoice := 'INV-' || to_char(NOW(), 'YYYYMMDD-HH24MISS') || '-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 4));

  -- First pass: lock products in deterministic order & validate stock
  FOR v_item IN
    SELECT value FROM jsonb_array_elements(p_items)
    ORDER BY (value ->> 'product_id')
  LOOP
    v_qty := COALESCE((v_item ->> 'quantity')::INTEGER, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Kuantitas produk harus lebih dari 0';
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item ->> 'product_id')::UUID
      AND business_id = p_business_id
      AND is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk tidak ditemukan atau tidak aktif di bisnis ini';
    END IF;

    IF v_product.stock < v_qty THEN
      RAISE EXCEPTION 'Stok produk "%" tidak mencukupi (tersedia: %, diminta: %)', v_product.name, v_product.stock, v_qty;
    END IF;

    v_subtotal := v_subtotal + (v_product.sell_price * v_qty);
    v_total_cost := v_total_cost + (v_product.cost_price * v_qty);
  END LOOP;

  IF v_discount > v_subtotal THEN
    RAISE EXCEPTION 'Diskon tidak boleh melebihi subtotal transaksi';
  END IF;

  v_total := v_subtotal - v_discount;
  v_profit := v_total - v_total_cost;

  INSERT INTO public.sales (
    business_id, invoice_number, customer_id, cashier_id,
    payment_method, status, subtotal, discount, total, total_cost, profit, notes, idempotency_key
  )
  VALUES (
    p_business_id, v_invoice, p_customer_id, v_caller_id,
    p_payment_method, 'completed', v_subtotal, v_discount, v_total, v_total_cost, v_profit, COALESCE(trim(p_notes), ''), v_clean_key
  )
  RETURNING * INTO v_sale;

  -- Second pass: insert sale_items, deduct stock, log movements
  FOR v_item IN
    SELECT value FROM jsonb_array_elements(p_items)
    ORDER BY (value ->> 'product_id')
  LOOP
    v_qty := (v_item ->> 'quantity')::INTEGER;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item ->> 'product_id')::UUID
      AND business_id = p_business_id;

    v_item_subtotal := v_product.sell_price * v_qty;
    v_item_cost := v_product.cost_price * v_qty;

    INSERT INTO public.sale_items (
      business_id, sale_id, product_id, product_name, quantity, unit_price, unit_cost, subtotal, profit
    )
    VALUES (
      p_business_id, v_sale.id, v_product.id, v_product.name, v_qty,
      v_product.sell_price, v_product.cost_price, v_item_subtotal, v_item_subtotal - v_item_cost
    );

    UPDATE public.products
    SET stock = stock - v_qty,
        updated_at = NOW()
    WHERE id = v_product.id;

    INSERT INTO public.stock_movements (
      business_id, product_id, type, quantity, previous_stock, new_stock, reference_id, note, created_by
    )
    VALUES (
      p_business_id, v_product.id, 'sale', -v_qty, v_product.stock, v_product.stock - v_qty,
      v_sale.id, 'Penjualan ' || v_invoice, v_caller_id
    );
  END LOOP;

  RETURN v_sale;
END;
$$;
