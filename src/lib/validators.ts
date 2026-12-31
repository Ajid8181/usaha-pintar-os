import { z } from "zod";
import { isValidIndonesianPhone, normalizeIndonesianPhone } from "@/lib/phone";
import { isSafeMediaUrl } from "@/lib/security";

const safeMediaUrlSchema = z
  .string()
  .trim()
  .refine((v) => isSafeMediaUrl(v), {
    message: "URL media harus menggunakan https:// atau tautan aplikasi yang valid",
  })
  .nullable()
  .optional();

const optionalPhoneSchema = z
  .string()
  .trim()
  .max(30)
  .optional()
  .default("")
  .refine((v) => isValidIndonesianPhone(v), {
    message: "Format nomor HP Indonesia tidak valid (contoh: 081234567890)",
  })
  .transform((v) => normalizeIndonesianPhone(v));

const dayHoursSchema = z.object({
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
  closed: z.boolean(),
});

export const operatingHoursSchema = z.object({
  mon: dayHoursSchema.optional(),
  tue: dayHoursSchema.optional(),
  wed: dayHoursSchema.optional(),
  thu: dayHoursSchema.optional(),
  fri: dayHoursSchema.optional(),
  sat: dayHoursSchema.optional(),
  sun: dayHoursSchema.optional(),
});

export const receiptSettingsSchema = z.object({
  width: z.enum(["58mm", "80mm"]).default("58mm"),
  show_logo: z.boolean().default(true),
  footer_text: z.string().trim().max(200).default("Terima kasih sudah belanja!"),
  show_cashier: z.boolean().default(true),
  show_customer: z.boolean().default(true),
});

export const paymentSettingsSchema = z.object({
  enabled_methods: z
    .array(z.enum(["cash", "qris", "transfer", "debit", "ewallet"]))
    .min(1, "Aktifkan minimal 1 metode pembayaran"),
  bank_name: z.string().trim().max(60).optional().default(""),
  account_number: z.string().trim().max(60).optional().default(""),
  account_name: z.string().trim().max(100).optional().default(""),
});

export const loyaltySettingsSchema = z.object({
  enabled: z.boolean().default(false),
  amount_per_point: z.coerce.number().int().min(100, "Minimal Rp100 per poin").default(10000),
  point_value: z.coerce.number().int().min(0, "Nilai poin tidak boleh negatif").default(100),
});

export const businessSchema = z.object({
  name: z.string().trim().min(2, "Nama bisnis minimal 2 karakter").max(100),
  category: z.string().trim().min(2, "Kategori minimal 2 karakter").max(60),
  address: z.string().trim().max(250).optional().default(""),
  phone: optionalPhoneSchema,
  logo_url: safeMediaUrlSchema,
  timezone: z.enum(["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]).optional(),
  operating_hours: operatingHoursSchema.optional(),
  receipt_settings: receiptSettingsSchema.optional(),
  tax_enabled: z.boolean().optional(),
  tax_label: z.string().trim().min(1).max(30).optional(),
  tax_percent: z.coerce.number().min(0).max(100).optional(),
  low_stock_threshold: z.coerce.number().int().min(0).max(100000).optional(),
  payment_settings: paymentSettingsSchema.optional(),
  loyalty_settings: loyaltySettingsSchema.optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  role: z.enum(["admin", "manager", "cashier", "viewer"], {
    message: "Role tidak valid",
  }),
});

export const productVariantSchema = z.object({
  id: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1, "Nama varian wajib diisi").max(60),
  price_diff: z.coerce.number().default(0),
  stock: z.coerce.number().int().min(0).nullable().optional().default(null),
});

export const productSchema = z.object({
  sku: z.string().trim().max(50).optional().default(""),
  barcode: z.string().trim().max(80).optional().default(""),
  name: z.string().trim().min(1, "Nama produk wajib diisi").max(120),
  category: z.string().trim().min(1, "Kategori wajib diisi").max(60),
  unit: z.string().trim().min(1, "Satuan wajib diisi").max(20),
  product_type: z.enum(["sellable", "ingredient"]).optional().default("sellable"),
  cost_price: z.coerce.number().min(0, "Harga modal tidak boleh negatif"),
  sell_price: z.coerce.number().min(0, "Harga jual tidak boleh negatif"),
  wholesale_price: z.coerce.number().min(0).nullable().optional().default(null),
  wholesale_min_qty: z.coerce.number().int().min(1).optional().default(1),
  stock: z.coerce.number().finite().min(0, "Stok tidak boleh negatif"),
  min_stock: z.coerce.number().finite().min(0, "Stok minimum tidak boleh negatif"),
  image_url: safeMediaUrlSchema,
  variants: z.array(productVariantSchema).max(20).optional().default([]),
  is_active: z.boolean().optional().default(true),
});

export const recipeSchema = z.object({
  items: z
    .array(
      z.object({
        ingredient_id: z.string().uuid("ID bahan tidak valid"),
        quantity: z.coerce.number().positive("Takaran bahan harus lebih dari 0"),
      })
    )
    .max(50),
});

export const stockAdjustmentSchema = z.object({
  product_id: z.string().uuid("ID produk tidak valid"),
  type: z.enum(["in", "out", "adjustment"], {
    message: "Tipe penyesuaian stok tidak valid",
  }),
  quantity: z.coerce.number().finite().min(0, "Jumlah tidak boleh negatif"),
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
  variant_id: z.string().trim().min(1).max(60).nullable().optional(),
  quantity: z.coerce.number().int().min(1, "Kuantitas minimal 1"),
});

export const voidSaleSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Alasan pembatalan wajib diisi minimal 3 karakter")
    .max(250),
});

export const debtEntrySchema = z.object({
  type: z.enum(["debt", "payment"]),
  amount: z.coerce.number().positive("Nominal harus lebih dari 0"),
  note: z.string().trim().max(200).optional().default(""),
});

export const saleSchema = z.object({
  customer_id: z.string().uuid().nullable().optional(),
  payment_method: z.enum(["cash", "qris", "transfer", "debit", "credit"], {
    message: "Metode pembayaran tidak valid",
  }),
  discount: z.coerce.number().min(0, "Diskon tidak boleh negatif").default(0),
  points_redeemed: z.coerce.number().int().min(0).optional().default(0),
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
  receipt_url: safeMediaUrlSchema,
  is_recurring: z.boolean().optional().default(false),
  recurring_day: z.coerce.number().int().min(1).max(28).nullable().optional(),
});

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter").max(100),
  phone: optionalPhoneSchema,
  avatar_url: safeMediaUrlSchema,
});
