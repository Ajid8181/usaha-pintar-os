import { z } from "zod";

export const businessSchema = z.object({
  name: z.string().trim().min(2, "Nama bisnis minimal 2 karakter").max(100),
  category: z.string().trim().min(2, "Kategori minimal 2 karakter").max(60),
  address: z.string().trim().max(250).optional().default(""),
  phone: z.string().trim().max(30).optional().default(""),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  role: z.enum(["admin", "manager", "cashier", "viewer"], {
    message: "Role tidak valid",
  }),
});

export const productSchema = z.object({
  sku: z.string().trim().max(50).optional().default(""),
  name: z.string().trim().min(1, "Nama produk wajib diisi").max(120),
  category: z.string().trim().min(1, "Kategori wajib diisi").max(60),
  unit: z.string().trim().min(1, "Satuan wajib diisi").max(20),
  cost_price: z.coerce.number().min(0, "Harga modal tidak boleh negatif"),
  sell_price: z.coerce.number().min(0, "Harga jual tidak boleh negatif"),
  stock: z.coerce.number().int("Stok harus bilangan bulat").min(0, "Stok tidak boleh negatif"),
  min_stock: z.coerce.number().int("Stok minimum harus bilangan bulat").min(0, "Stok minimum tidak boleh negatif"),
  is_active: z.boolean().optional().default(true),
});

export const stockAdjustmentSchema = z.object({
  product_id: z.string().uuid("ID produk tidak valid"),
  type: z.enum(["in", "out", "adjustment"], {
    message: "Tipe penyesuaian stok tidak valid",
  }),
  quantity: z.coerce.number().int("Jumlah harus bilangan bulat").min(0, "Jumlah tidak boleh negatif"),
  note: z.string().trim().max(200).optional().default(""),
});

export const customerSchema = z.object({
  name: z.string().trim().min(1, "Nama pelanggan wajib diisi").max(120),
  phone: z.string().trim().max(30).optional().default(""),
  email: z.union([z.string().trim().email("Email tidak valid"), z.literal("")]).optional().default(""),
  address: z.string().trim().max(250).optional().default(""),
  notes: z.string().trim().max(300).optional().default(""),
});

export const saleItemInputSchema = z.object({
  product_id: z.string().uuid("ID produk tidak valid"),
  quantity: z.coerce.number().int().min(1, "Kuantitas minimal 1"),
});

export const saleSchema = z.object({
  customer_id: z.string().uuid().nullable().optional(),
  payment_method: z.enum(["cash", "qris", "transfer", "debit", "credit"], {
    message: "Metode pembayaran tidak valid",
  }),
  discount: z.coerce.number().min(0, "Diskon tidak boleh negatif").default(0),
  notes: z.string().trim().max(300).optional().default(""),
  idempotency_key: z.string().trim().min(8).max(120).optional(),
  items: z.array(saleItemInputSchema).min(1, "Pilih minimal 1 produk"),
});

export const expenseSchema = z.object({
  category: z.string().trim().min(1, "Kategori pengeluaran wajib diisi").max(60),
  description: z.string().trim().max(250).optional().default(""),
  amount: z.coerce.number().positive("Nominal pengeluaran harus lebih dari 0"),
  payment_method: z.enum(["cash", "transfer", "qris", "debit", "credit"]).default("cash"),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  is_inventory_purchase: z.boolean().optional().default(false),
});

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter").max(100),
  phone: z.string().trim().max(30).optional().default(""),
});
