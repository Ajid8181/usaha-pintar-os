-- Sprint 3 & Sprint 4 Migration: Sales void reason, Expenses receipt/recurring,
-- Customers loyalty & debt ledger, Products variants/wholesale/barcode/BOM recipes.
-- Aman dijalankan ulang (idempoten).

-- 1. SALES: void reason & audit metadata
alter table public.sales
  add column if not exists void_reason text,
  add column if not exists voided_by uuid references auth.users(id),
  add column if not exists voided_at timestamptz;

-- 2. EXPENSES: receipt photo & monthly recurring
alter table public.expenses
  add column if not exists receipt_url text,
  add column if not exists is_recurring boolean not null default false,
  add column if not exists recurring_day smallint,
  add column if not exists recurring_last_generated text;

-- 3. CUSTOMERS: loyalty points & debt balance
alter table public.customers
  add column if not exists loyalty_points integer not null default 0,
  add column if not exists debt_balance numeric(14,2) not null default 0;

create table if not exists public.customer_debt_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  type text not null check (type in ('debt', 'payment')),
  amount numeric(14,2) not null check (amount > 0),
  note text not null default '',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_customer_debt_logs_customer
  on public.customer_debt_logs (business_id, customer_id, created_at desc);

alter table public.customer_debt_logs enable row level security;

drop policy if exists "debt_logs_select_member" on public.customer_debt_logs;
create policy "debt_logs_select_member" on public.customer_debt_logs
  for select using (
    exists (
      select 1 from public.business_members bm
      where bm.business_id = customer_debt_logs.business_id
        and bm.user_id = auth.uid()
    )
  );

drop policy if exists "debt_logs_insert_staff" on public.customer_debt_logs;
create policy "debt_logs_insert_staff" on public.customer_debt_logs
  for insert with check (
    exists (
      select 1 from public.business_members bm
      where bm.business_id = customer_debt_logs.business_id
        and bm.user_id = auth.uid()
        and bm.role in ('owner', 'admin', 'manager', 'cashier')
    )
  );

-- 4. PRODUCTS: type (sellable vs ingredient), wholesale, barcode, variants, image_url
alter table public.products
  add column if not exists product_type text not null default 'sellable',
  add column if not exists wholesale_price numeric(14,2),
  add column if not exists wholesale_min_qty integer not null default 1,
  add column if not exists barcode text not null default '',
  add column if not exists variants jsonb not null default '[]'::jsonb,
  add column if not exists image_url text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'products_product_type_check'
  ) then
    alter table public.products
      add constraint products_product_type_check
      check (product_type in ('sellable', 'ingredient'));
  end if;
end $$;

create index if not exists idx_products_barcode
  on public.products (business_id, barcode)
  where barcode <> '';

-- 5. PRODUCT RECIPES (BOM for F&B)
create table if not exists public.product_recipes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  ingredient_id uuid not null references public.products(id) on delete cascade,
  quantity numeric(14,4) not null check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (product_id, ingredient_id)
);

create index if not exists idx_product_recipes_product
  on public.product_recipes (business_id, product_id);

alter table public.product_recipes enable row level security;

drop policy if exists "recipes_select_member" on public.product_recipes;
create policy "recipes_select_member" on public.product_recipes
  for select using (
    exists (
      select 1 from public.business_members bm
      where bm.business_id = product_recipes.business_id
        and bm.user_id = auth.uid()
    )
  );

drop policy if exists "recipes_manage_admin" on public.product_recipes;
create policy "recipes_manage_admin" on public.product_recipes
  for all using (
    exists (
      select 1 from public.business_members bm
      where bm.business_id = product_recipes.business_id
        and bm.user_id = auth.uid()
        and bm.role in ('owner', 'admin', 'manager')
    )
  ) with check (
    exists (
      select 1 from public.business_members bm
      where bm.business_id = product_recipes.business_id
        and bm.user_id = auth.uid()
        and bm.role in ('owner', 'admin', 'manager')
    )
  );
