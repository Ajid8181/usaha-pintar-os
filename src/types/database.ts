export type BusinessRole = "owner" | "admin" | "manager" | "cashier" | "viewer";

export type PaymentMethod = "cash" | "qris" | "transfer" | "debit" | "credit";

export type StockMovementType = "in" | "out" | "adjustment" | "sale";

export type SaleStatus = "completed" | "voided";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

import type {
  LoyaltySettings,
  OperatingHours,
  PaymentSettings,
  ReceiptSettings,
} from "@/lib/settings-types";

export interface Business {
  id: string;
  name: string;
  category: string;
  address: string;
  phone: string;
  currency: string;
  logo_url?: string | null;
  timezone?: string;
  operating_hours?: OperatingHours | null;
  receipt_settings?: Partial<ReceiptSettings> | null;
  tax_enabled?: boolean;
  tax_label?: string;
  tax_percent?: number;
  low_stock_threshold?: number;
  payment_settings?: Partial<PaymentSettings> | null;
  loyalty_settings?: Partial<LoyaltySettings> | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface BusinessMember {
  id: string;
  business_id: string;
  user_id: string;
  role: BusinessRole;
  invited_by: string | null;
  created_at: string;
  profiles?: Pick<Profile, "id" | "full_name" | "email" | "phone"> | null;
}

export interface BusinessMembershipWithBusiness {
  business_id: string;
  role: BusinessRole;
  businesses: Business;
}

export type ProductType = "sellable" | "ingredient";

export interface ProductVariant {
  id: string;
  name: string;
  price_diff: number;
  stock: number | null; // null = pakai stok produk utama
}

export interface ProductRecipeItem {
  id?: string;
  ingredient_id: string;
  quantity: number;
  ingredient?: Pick<Product, "id" | "name" | "unit" | "cost_price" | "stock"> | null;
}

export interface Product {
  id: string;
  business_id: string;
  sku: string;
  barcode?: string;
  name: string;
  category: string;
  unit: string;
  product_type?: ProductType;
  cost_price: number;
  sell_price: number;
  wholesale_price?: number | null;
  wholesale_min_qty?: number;
  stock: number;
  min_stock: number;
  is_active: boolean;
  image_url?: string | null;
  variants?: ProductVariant[];
  created_at: string;
  updated_at: string;
}

export interface StockMovement {
  id: string;
  business_id: string;
  product_id: string;
  type: StockMovementType;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  reference_id: string | null;
  note: string;
  created_by: string | null;
  created_at: string;
  products?: Pick<Product, "id" | "name" | "sku" | "unit"> | null;
}

export interface Customer {
  id: string;
  business_id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  loyalty_points?: number;
  debt_balance?: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerDebtLog {
  id: string;
  business_id: string;
  customer_id: string;
  type: "debt" | "payment";
  amount: number;
  note: string;
  created_by: string | null;
  created_at: string;
}

export interface Sale {
  id: string;
  business_id: string;
  invoice_number: string;
  customer_id: string | null;
  cashier_id: string | null;
  cashier_name?: string | null;
  payment_method: PaymentMethod;
  status: SaleStatus;
  subtotal: number;
  discount: number;
  tax_amount?: number;
  tax_label?: string;
  points_redeemed?: number;
  points_discount?: number;
  points_earned?: number;
  total: number;
  total_cost: number;
  profit: number;
  notes: string;
  void_reason?: string | null;
  voided_by?: string | null;
  voided_at?: string | null;
  sold_at: string;
  created_at: string;
  customers?: Pick<Customer, "id" | "name" | "phone"> | null;
}

export interface SaleItem {
  id: string;
  business_id: string;
  sale_id: string;
  product_id: string | null;
  product_name: string;
  variant_id?: string | null;
  variant_name?: string | null;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  subtotal: number;
  profit: number;
}

export interface Expense {
  id: string;
  business_id: string;
  category: string;
  description: string;
  amount: number;
  payment_method: PaymentMethod;
  expense_date: string;
  is_inventory_purchase?: boolean;
  receipt_url?: string | null;
  is_recurring?: boolean;
  recurring_day?: number | null;
  recurring_last_generated?: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
