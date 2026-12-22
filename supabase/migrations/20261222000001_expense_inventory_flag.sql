-- Sprint 1 (P0): Separate inventory/stock purchases from operating expenses
-- Prevents double-counting "Bahan Baku & Stok" alongside HPP (COGS) in Profit/Loss reports.

ALTER TABLE public.expenses
  ADD COLUMN IF NOT EXISTS is_inventory_purchase BOOLEAN NOT NULL DEFAULT FALSE;

-- Backfill legacy "Bahan Baku & Stok" records as inventory purchases
UPDATE public.expenses
SET is_inventory_purchase = TRUE
WHERE category = 'Bahan Baku & Stok'
  AND is_inventory_purchase = FALSE;

CREATE INDEX IF NOT EXISTS idx_expenses_business_inventory
  ON public.expenses(business_id, is_inventory_purchase, expense_date DESC);
