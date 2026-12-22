import { normalizeIndonesianPhone } from "@/lib/phone";
import { formatDateTimeID, formatIDR } from "@/lib/utils";
import type { PaymentMethod } from "@/types/database";

export type DiscountType = "fixed" | "percent";

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: "Tunai",
  qris: "QRIS",
  transfer: "Transfer",
  debit: "Kartu Debit",
  credit: "Kartu Kredit",
};

export function computeDiscountAmount(
  subtotal: number,
  discountType: DiscountType,
  rawValue: number
): number {
  const safeSubtotal = Math.max(0, Number.isFinite(subtotal) ? subtotal : 0);
  const safeValue = Math.max(0, Number.isFinite(rawValue) ? rawValue : 0);
  if (safeSubtotal === 0 || safeValue === 0) return 0;

  if (discountType === "percent") {
    const pct = Math.min(100, safeValue);
    return Math.round((safeSubtotal * pct) / 100);
  }
  return Math.min(safeSubtotal, Math.round(safeValue));
}

export function computeTaxAmount(
  afterDiscount: number,
  taxEnabled: boolean,
  taxPercent: number
): number {
  if (!taxEnabled || !Number.isFinite(taxPercent) || taxPercent <= 0) return 0;
  const safeBase = Math.max(0, Number.isFinite(afterDiscount) ? afterDiscount : 0);
  return Math.round((safeBase * taxPercent) / 100);
}

export function computeCashChange(
  totalDue: number,
  cashReceived: number
): { change: number; isShort: boolean; shortfall: number } {
  const safeTotal = Math.max(0, Number.isFinite(totalDue) ? totalDue : 0);
  const safeReceived = Math.max(0, Number.isFinite(cashReceived) ? cashReceived : 0);
  if (safeReceived < safeTotal) {
    return { change: 0, isShort: true, shortfall: safeTotal - safeReceived };
  }
  return { change: safeReceived - safeTotal, isShort: false, shortfall: 0 };
}

export function getQuickCashAmounts(
  totalDue: number
): Array<{ label: string; amount: number }> {
  const safeTotal = Math.max(0, Math.round(Number.isFinite(totalDue) ? totalDue : 0));
  if (safeTotal <= 0) return [];

  const options: Array<{ label: string; amount: number }> = [
    { label: "Uang Pas", amount: safeTotal },
  ];

  for (const preset of [20000, 50000, 100000]) {
    if (preset >= safeTotal && preset !== safeTotal) {
      options.push({ label: formatIDR(preset), amount: preset });
    }
  }

  return options;
}

const CASH_NOTE_REGEX = /\[TUNAI:(\d+)\|KEMBALI:(\d+)\]/;

export function appendCashNote(
  userNotes: string,
  cashReceived: number,
  changeAmount: number
): string {
  const base = userNotes.replace(CASH_NOTE_REGEX, "").trim();
  const tag = `[TUNAI:${Math.round(cashReceived)}|KEMBALI:${Math.round(changeAmount)}]`;
  return base ? `${base} ${tag}` : tag;
}

export function parseCashNote(notes: string | null | undefined): {
  cleanNotes: string;
  cashReceived: number | null;
  changeAmount: number | null;
} {
  const raw = notes ?? "";
  const match = raw.match(CASH_NOTE_REGEX);
  if (!match) {
    return { cleanNotes: raw.trim(), cashReceived: null, changeAmount: null };
  }
  return {
    cleanNotes: raw.replace(CASH_NOTE_REGEX, "").trim(),
    cashReceived: Number(match[1]),
    changeAmount: Number(match[2]),
  };
}

export interface WhatsAppReceiptParams {
  businessName: string;
  invoiceNumber: string;
  soldAt: string;
  timeZone?: string;
  paymentMethod: PaymentMethod;
  customerName?: string;
  phone?: string;
  items: Array<{ name: string; qty: number; price: number; subtotal: number }>;
  subtotal: number;
  discount: number;
  taxLabel?: string;
  taxAmount?: number;
  total: number;
  cashReceived?: number | null;
  changeAmount?: number | null;
  footerText?: string;
}

export function buildWhatsAppReceiptUrl(params: WhatsAppReceiptParams): string {
  const lines = [
    `*STRUK ${params.businessName.toUpperCase()}*`,
    `No: ${params.invoiceNumber}`,
    `Waktu: ${formatDateTimeID(params.soldAt, params.timeZone || "Asia/Jakarta")}`,
    `Bayar: ${PAYMENT_LABELS[params.paymentMethod] ?? params.paymentMethod}`,
    ...(params.customerName ? [`Pelanggan: ${params.customerName}`] : []),
    "----------------------------",
    ...params.items.map(
      (it) => `${it.name} (${it.qty}x ${formatIDR(it.price)}) = ${formatIDR(it.subtotal)}`
    ),
    "----------------------------",
    `Subtotal: ${formatIDR(params.subtotal)}`,
    ...(params.discount > 0 ? [`Diskon: -${formatIDR(params.discount)}`] : []),
    ...(params.taxAmount && params.taxAmount > 0
      ? [`${params.taxLabel || "Pajak"}: ${formatIDR(params.taxAmount)}`]
      : []),
    `*Total: ${formatIDR(params.total)}*`,
    ...(params.paymentMethod === "cash" &&
    typeof params.cashReceived === "number" &&
    params.cashReceived > 0
      ? [
          `Tunai: ${formatIDR(params.cashReceived)}`,
          `Kembalian: ${formatIDR(params.changeAmount ?? Math.max(0, params.cashReceived - params.total))}`,
        ]
      : []),
    "",
    params.footerText || "Terima kasih sudah belanja!",
  ];

  const intlPhone = normalizeIndonesianPhone(params.phone);
  const text = encodeURIComponent(lines.join("\n"));
  return intlPhone ? `https://wa.me/${intlPhone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function getProductInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
