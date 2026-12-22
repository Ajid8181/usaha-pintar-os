export const BUSINESS_CATEGORY_OPTIONS = [
  "Kuliner / F&B",
  "Retail / Toko",
  "Jasa",
  "Fashion",
  "Kesehatan",
  "Lainnya",
] as const;

export const TIMEZONE_OPTIONS = [
  { value: "Asia/Jakarta", label: "WIB — Jakarta / Jawa / Sumatra (UTC+7)" },
  { value: "Asia/Makassar", label: "WITA — Bali / Kalimantan / Sulawesi (UTC+8)" },
  { value: "Asia/Jayapura", label: "WIT — Maluku / Papua (UTC+9)" },
] as const;

export const DAY_SCHEDULE = [
  { key: "mon", label: "Senin" },
  { key: "tue", label: "Selasa" },
  { key: "wed", label: "Rabu" },
  { key: "thu", label: "Kamis" },
  { key: "fri", label: "Jumat" },
  { key: "sat", label: "Sabtu" },
  { key: "sun", label: "Minggu" },
] as const;

export type DayKey = (typeof DAY_SCHEDULE)[number]["key"];

export interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

export type OperatingHours = Partial<Record<DayKey, DayHours>>;

export const DEFAULT_OPERATING_HOURS: Record<DayKey, DayHours> = {
  mon: { open: "08:00", close: "21:00", closed: false },
  tue: { open: "08:00", close: "21:00", closed: false },
  wed: { open: "08:00", close: "21:00", closed: false },
  thu: { open: "08:00", close: "21:00", closed: false },
  fri: { open: "08:00", close: "21:00", closed: false },
  sat: { open: "09:00", close: "21:00", closed: false },
  sun: { open: "09:00", close: "18:00", closed: true },
};

export interface ReceiptSettings {
  width: "58mm" | "80mm";
  show_logo: boolean;
  footer_text: string;
  show_cashier: boolean;
  show_customer: boolean;
}

export const DEFAULT_RECEIPT_SETTINGS: ReceiptSettings = {
  width: "58mm",
  show_logo: true,
  footer_text: "Terima kasih sudah belanja!",
  show_cashier: true,
  show_customer: true,
};

export const CONFIGURABLE_PAYMENT_METHODS = [
  { key: "cash", label: "Tunai" },
  { key: "qris", label: "QRIS" },
  { key: "transfer", label: "Transfer Bank" },
  { key: "debit", label: "Kartu Debit" },
  { key: "ewallet", label: "E-Wallet" },
] as const;

export type ConfigurablePaymentKey = (typeof CONFIGURABLE_PAYMENT_METHODS)[number]["key"];

export interface PaymentSettings {
  enabled_methods: ConfigurablePaymentKey[];
  bank_name: string;
  account_number: string;
  account_name: string;
}

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  enabled_methods: ["cash", "qris", "transfer", "debit", "ewallet"],
  bank_name: "",
  account_number: "",
  account_name: "",
};

export interface LoyaltySettings {
  enabled: boolean;
  amount_per_point: number;
  point_value: number;
}

export const DEFAULT_LOYALTY_SETTINGS: LoyaltySettings = {
  enabled: false,
  amount_per_point: 10000,
  point_value: 100,
};

export function mergeOperatingHours(raw?: OperatingHours | null): Record<DayKey, DayHours> {
  const result = { ...DEFAULT_OPERATING_HOURS };
  for (const { key } of DAY_SCHEDULE) {
    if (raw?.[key]) {
      result[key] = {
        open: raw[key]?.open || DEFAULT_OPERATING_HOURS[key].open,
        close: raw[key]?.close || DEFAULT_OPERATING_HOURS[key].close,
        closed: Boolean(raw[key]?.closed),
      };
    }
  }
  return result;
}

export function mergeReceiptSettings(raw?: Partial<ReceiptSettings> | null): ReceiptSettings {
  return {
    width: raw?.width === "80mm" ? "80mm" : "58mm",
    show_logo: raw?.show_logo ?? DEFAULT_RECEIPT_SETTINGS.show_logo,
    footer_text:
      typeof raw?.footer_text === "string"
        ? raw.footer_text
        : DEFAULT_RECEIPT_SETTINGS.footer_text,
    show_cashier: raw?.show_cashier ?? DEFAULT_RECEIPT_SETTINGS.show_cashier,
    show_customer: raw?.show_customer ?? DEFAULT_RECEIPT_SETTINGS.show_customer,
  };
}

export function mergePaymentSettings(raw?: Partial<PaymentSettings> | null): PaymentSettings {
  const enabled =
    Array.isArray(raw?.enabled_methods) && raw.enabled_methods.length > 0
      ? raw.enabled_methods
      : DEFAULT_PAYMENT_SETTINGS.enabled_methods;
  return {
    enabled_methods: enabled,
    bank_name: raw?.bank_name ?? "",
    account_number: raw?.account_number ?? "",
    account_name: raw?.account_name ?? "",
  };
}

export function mergeLoyaltySettings(raw?: Partial<LoyaltySettings> | null): LoyaltySettings {
  return {
    enabled: Boolean(raw?.enabled),
    amount_per_point:
      typeof raw?.amount_per_point === "number" && raw.amount_per_point > 0
        ? raw.amount_per_point
        : DEFAULT_LOYALTY_SETTINGS.amount_per_point,
    point_value:
      typeof raw?.point_value === "number" && raw.point_value >= 0
        ? raw.point_value
        : DEFAULT_LOYALTY_SETTINGS.point_value,
  };
}
