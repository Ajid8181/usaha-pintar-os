-- Usaha Pintar OS: Initial Multi-Tenant UMKM SaaS Schema
-- Includes: tables, indexes, RLS policies, role-based access control,
-- and atomic RPCs for business creation, member invitation, sales, and stock movements.

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. PROFILES (Synced with auth.users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 2. BUSINESSES & MEMBERSHIPS (Multi-business & Multi-user RBAC)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  category TEXT NOT NULL DEFAULT 'Retail / Toko',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'IDR',
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.business_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'manager', 'cashier', 'viewer')),
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (business_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_business_members_user_id ON public.business_members(user_id);
CREATE INDEX IF NOT EXISTS idx_business_members_business_id ON public.business_members(business_id);

ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. PRODUCTS & STOCK MOVEMENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  sku TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  category TEXT NOT NULL DEFAULT 'Umum',
  unit TEXT NOT NULL DEFAULT 'pcs',
  cost_price NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  sell_price NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (sell_price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stock INTEGER NOT NULL DEFAULT 5 CHECK (min_stock >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_business_id ON public.products(business_id);
CREATE INDEX IF NOT EXISTS idx_products_business_active ON public.products(business_id, is_active);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('in', 'out', 'adjustment', 'sale')),
  quantity INTEGER NOT NULL,
  previous_stock INTEGER NOT NULL,
  new_stock INTEGER NOT NULL CHECK (new_stock >= 0),
  reference_id UUID,
  note TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_business_created ON public.stock_movements(business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product_id ON public.stock_movements(product_id);

ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 4. CUSTOMERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_business_id ON public.customers(business_id);

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 5. SALES & SALE ITEMS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  cashier_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'qris', 'transfer', 'debit', 'credit')),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'voided')),
  subtotal NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  total_cost NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (total_cost >= 0),
  profit NUMERIC(14, 2) NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  sold_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (business_id, invoice_number)
);

CREATE INDEX IF NOT EXISTS idx_sales_business_sold_at ON public.sales(business_id, sold_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON public.sales(customer_id);

ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(14, 2) NOT NULL CHECK (unit_price >= 0),
  unit_cost NUMERIC(14, 2) NOT NULL CHECK (unit_cost >= 0),
  subtotal NUMERIC(14, 2) NOT NULL CHECK (subtotal >= 0),
  profit NUMERIC(14, 2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON public.sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_business_id ON public.sale_items(business_id);

ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 6. EXPENSES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (char_length(trim(category)) >= 1),
  description TEXT NOT NULL DEFAULT '',
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'transfer', 'qris', 'debit', 'credit')),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expenses_business_date ON public.expenses(business_id, expense_date DESC);

ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 7. UPDATED_AT TRIGGER HELPER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_businesses_updated_at ON public.businesses;
CREATE TRIGGER trg_businesses_updated_at
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_customers_updated_at ON public.customers;
CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_expenses_updated_at ON public.expenses;
CREATE TRIGGER trg_expenses_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 8. AUTH USER -> PROFILE SYNC TRIGGER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', '')
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = CASE WHEN public.profiles.full_name = '' THEN EXCLUDED.full_name ELSE public.profiles.full_name END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 9. SECURITY DEFINER RBAC HELPERS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_business_member(p_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.business_members bm
    WHERE bm.business_id = p_business_id
      AND bm.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.has_business_role(p_business_id UUID, p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.business_members bm
    WHERE bm.business_id = p_business_id
      AND bm.user_id = auth.uid()
      AND bm.role = ANY(p_roles)
  );
$$;

-- ============================================================================
-- 10. ROW LEVEL SECURITY POLICIES
-- ============================================================================

-- PROFILES: user can read own profile + profiles of co-members in shared businesses
CREATE POLICY profiles_select_self_or_comember ON public.profiles
  FOR SELECT
  USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.business_members bm1
      JOIN public.business_members bm2 ON bm1.business_id = bm2.business_id
      WHERE bm1.user_id = auth.uid()
        AND bm2.user_id = profiles.id
    )
  );

CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- BUSINESSES: members can read; owner/admin can update; owner can delete
CREATE POLICY businesses_select_member ON public.businesses
  FOR SELECT
  USING (public.is_business_member(id));

CREATE POLICY businesses_insert_authenticated ON public.businesses
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

CREATE POLICY businesses_update_owner_admin ON public.businesses
  FOR UPDATE
  USING (public.has_business_role(id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_business_role(id, ARRAY['owner', 'admin']));

CREATE POLICY businesses_delete_owner ON public.businesses
  FOR DELETE
  USING (public.has_business_role(id, ARRAY['owner']));

-- BUSINESS MEMBERS: members can read; owner/admin can manage non-owner roles
CREATE POLICY business_members_select_member ON public.business_members
  FOR SELECT
  USING (public.is_business_member(business_id));

CREATE POLICY business_members_insert_owner_admin ON public.business_members
  FOR INSERT
  WITH CHECK (
    public.has_business_role(business_id, ARRAY['owner', 'admin'])
    AND role <> 'owner'
  );

CREATE POLICY business_members_update_owner_admin ON public.business_members
  FOR UPDATE
  USING (
    public.has_business_role(business_id, ARRAY['owner', 'admin'])
    AND role <> 'owner'
  )
  WITH CHECK (
    public.has_business_role(business_id, ARRAY['owner', 'admin'])
    AND role <> 'owner'
  );

CREATE POLICY business_members_delete_owner_admin ON public.business_members
  FOR DELETE
  USING (
    (public.has_business_role(business_id, ARRAY['owner', 'admin']) AND role <> 'owner')
    OR (user_id = auth.uid() AND role <> 'owner')
  );

-- PRODUCTS: all members can read; owner/admin/manager can insert/update/delete
CREATE POLICY products_select_member ON public.products
  FOR SELECT
  USING (public.is_business_member(business_id));

CREATE POLICY products_insert_manager ON public.products
  FOR INSERT
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']));

CREATE POLICY products_update_manager ON public.products
  FOR UPDATE
  USING (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']));

CREATE POLICY products_delete_manager ON public.products
  FOR DELETE
  USING (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']));

-- STOCK MOVEMENTS: all members can read; owner/admin/manager/cashier (via RPC) can insert
CREATE POLICY stock_movements_select_member ON public.stock_movements
  FOR SELECT
  USING (public.is_business_member(business_id));

CREATE POLICY stock_movements_insert_manager ON public.stock_movements
  FOR INSERT
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']));

-- CUSTOMERS: all members can read; owner/admin/manager/cashier can insert/update; owner/admin/manager can delete
CREATE POLICY customers_select_member ON public.customers
  FOR SELECT
  USING (public.is_business_member(business_id));

CREATE POLICY customers_insert_staff ON public.customers
  FOR INSERT
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager', 'cashier']));

CREATE POLICY customers_update_staff ON public.customers
  FOR UPDATE
  USING (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager', 'cashier']))
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager', 'cashier']));

CREATE POLICY customers_delete_manager ON public.customers
  FOR DELETE
  USING (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']));

-- SALES & SALE ITEMS: all members can read; staff can insert; manager+ can update (void)
CREATE POLICY sales_select_member ON public.sales
  FOR SELECT
  USING (public.is_business_member(business_id));

CREATE POLICY sales_insert_staff ON public.sales
  FOR INSERT
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager', 'cashier']));

CREATE POLICY sales_update_manager ON public.sales
  FOR UPDATE
  USING (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']));

CREATE POLICY sale_items_select_member ON public.sale_items
  FOR SELECT
  USING (public.is_business_member(business_id));

CREATE POLICY sale_items_insert_staff ON public.sale_items
  FOR INSERT
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager', 'cashier']));

-- EXPENSES: all members can read; owner/admin/manager can insert/update/delete
CREATE POLICY expenses_select_member ON public.expenses
  FOR SELECT
  USING (public.is_business_member(business_id));

CREATE POLICY expenses_insert_manager ON public.expenses
  FOR INSERT
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']));

CREATE POLICY expenses_update_manager ON public.expenses
  FOR UPDATE
  USING (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']))
  WITH CHECK (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']));

CREATE POLICY expenses_delete_manager ON public.expenses
  FOR DELETE
  USING (public.has_business_role(business_id, ARRAY['owner', 'admin', 'manager']));

-- ============================================================================
-- 11. ATOMIC RPC FUNCTIONS
-- ============================================================================

-- A. Create business and assign caller as owner atomically
CREATE OR REPLACE FUNCTION public.create_business_with_owner(
  p_name TEXT,
  p_category TEXT DEFAULT 'Retail / Toko',
  p_address TEXT DEFAULT '',
  p_phone TEXT DEFAULT ''
)
RETURNS public.businesses
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_business public.businesses;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: user must be authenticated';
  END IF;

  IF char_length(trim(COALESCE(p_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Nama bisnis minimal 2 karakter';
  END IF;

  INSERT INTO public.businesses (name, category, address, phone, created_by)
  VALUES (
    trim(p_name),
    COALESCE(NULLIF(trim(p_category), ''), 'Retail / Toko'),
    COALESCE(trim(p_address), ''),
    COALESCE(trim(p_phone), ''),
    v_user_id
  )
  RETURNING * INTO v_business;

  INSERT INTO public.business_members (business_id, user_id, role, invited_by)
  VALUES (v_business.id, v_user_id, 'owner', v_user_id);

  RETURN v_business;
END;
$$;

-- B. Invite existing registered user to business by email
CREATE OR REPLACE FUNCTION public.invite_business_member(
  p_business_id UUID,
  p_email TEXT,
  p_role TEXT
)
RETURNS public.business_members
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_target_user_id UUID;
  v_member public.business_members;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.has_business_role(p_business_id, ARRAY['owner', 'admin']) THEN
    RAISE EXCEPTION 'Forbidden: hanya owner atau admin yang dapat mengundang anggota';
  END IF;

  IF p_role NOT IN ('admin', 'manager', 'cashier', 'viewer') THEN
    RAISE EXCEPTION 'Role tidak valid. Pilih admin, manager, cashier, atau viewer';
  END IF;

  SELECT id INTO v_target_user_id
  FROM auth.users
  WHERE lower(email) = lower(trim(p_email))
  LIMIT 1;

  IF v_target_user_id IS NULL THEN
    RAISE EXCEPTION 'Pengguna dengan email tersebut belum terdaftar di Usaha Pintar OS';
  END IF;

  INSERT INTO public.business_members (business_id, user_id, role, invited_by)
  VALUES (p_business_id, v_target_user_id, p_role, v_caller_id)
  ON CONFLICT (business_id, user_id) DO UPDATE
    SET role = CASE
      WHEN public.business_members.role = 'owner' THEN 'owner'
      ELSE EXCLUDED.role
    END
  RETURNING * INTO v_member;

  RETURN v_member;
END;
$$;

-- C. Atomic Stock Adjustment
CREATE OR REPLACE FUNCTION public.adjust_stock_atomic(
  p_business_id UUID,
  p_product_id UUID,
  p_type TEXT,
  p_quantity INTEGER,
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
  v_new_stock INTEGER;
  v_delta INTEGER;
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
    -- adjustment sets exact target stock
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

-- D. Atomic Sale Creation (locks products, verifies stock & tenant, calculates totals server-side)
CREATE OR REPLACE FUNCTION public.create_sale_atomic(
  p_business_id UUID,
  p_customer_id UUID DEFAULT NULL,
  p_payment_method TEXT DEFAULT 'cash',
  p_discount NUMERIC DEFAULT 0,
  p_notes TEXT DEFAULT '',
  p_items JSONB DEFAULT '[]'::JSONB
)
RETURNS public.sales
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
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
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.has_business_role(p_business_id, ARRAY['owner', 'admin', 'manager', 'cashier']) THEN
    RAISE EXCEPTION 'Forbidden: Anda tidak memiliki izin mencatat penjualan';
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

  -- Generate unique invoice number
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
    payment_method, status, subtotal, discount, total, total_cost, profit, notes
  )
  VALUES (
    p_business_id, v_invoice, p_customer_id, v_caller_id,
    p_payment_method, 'completed', v_subtotal, v_discount, v_total, v_total_cost, v_profit, COALESCE(trim(p_notes), '')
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

-- E. Atomic Void Sale (restores stock)
CREATE OR REPLACE FUNCTION public.void_sale_atomic(
  p_business_id UUID,
  p_sale_id UUID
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
  v_product public.products;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF NOT public.has_business_role(p_business_id, ARRAY['owner', 'admin', 'manager']) THEN
    RAISE EXCEPTION 'Forbidden: hanya owner, admin, atau manager yang dapat membatalkan transaksi';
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

  FOR v_item IN
    SELECT * FROM public.sale_items WHERE sale_id = v_sale.id AND product_id IS NOT NULL
  LOOP
    SELECT * INTO v_product
    FROM public.products
    WHERE id = v_item.product_id AND business_id = p_business_id
    FOR UPDATE;

    IF FOUND THEN
      UPDATE public.products
      SET stock = stock + v_item.quantity,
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

  UPDATE public.sales
  SET status = 'voided'
  WHERE id = v_sale.id
  RETURNING * INTO v_sale;

  RETURN v_sale;
END;
$$;
