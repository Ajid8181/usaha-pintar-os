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

export interface Product {
  id: string;
  business_id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  cost_price: number;
  sell_price: number;
  stock: number;
  min_stock: number;
  is_active: boolean;
  image_url?: string | null;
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
  created_at: string;
  updated_at: string;
}

export interface Sale {
  id: string;
  business_id: string;
  invoice_number: string;
  customer_id: string | null;
  cashier_id: string | null;
  payment_method: PaymentMethod;
  status: SaleStatus;
  subtotal: number;
  discount: number;
  total: number;
  total_cost: number;
  profit: number;
  notes: string;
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
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
