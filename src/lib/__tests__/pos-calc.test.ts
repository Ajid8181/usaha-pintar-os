import { describe, expect, it } from "vitest";
import {
  appendCashNote,
  buildWhatsAppReceiptUrl,
  computeCashChange,
  computeDiscountAmount,
  computeTaxAmount,
  getProductInitials,
  getQuickCashAmounts,
  parseCashNote,
} from "@/lib/pos-calc";

describe("POS Cash, Discount, Tax & Receipt Helpers", () => {
  it("computes cash change accurately (Rp34.000 paid Rp50.000 -> Rp16.000)", () => {
    const res = computeCashChange(34000, 50000);
    expect(res.isShort).toBe(false);
    expect(res.change).toBe(16000);
    expect(res.shortfall).toBe(0);
  });

  it("flags shortfall when cash received < total", () => {
    const res = computeCashChange(34000, 30000);
    expect(res.isShort).toBe(true);
    expect(res.change).toBe(0);
    expect(res.shortfall).toBe(4000);
  });

  it("returns only quick cash amounts >= total without duplicates", () => {
    const opts = getQuickCashAmounts(34000);
    expect(opts.map((o) => o.amount)).toEqual([34000, 50000, 100000]);
    expect(opts[0].label).toBe("Uang Pas");

    const exact = getQuickCashAmounts(50000);
    expect(exact.map((o) => o.amount)).toEqual([50000, 100000]);
  });

  it("computes fixed (Rp) and percent (%) discounts clamped to subtotal", () => {
    expect(computeDiscountAmount(100000, "fixed", 15000)).toBe(15000);
    expect(computeDiscountAmount(100000, "fixed", 150000)).toBe(100000);
    expect(computeDiscountAmount(100000, "percent", 10)).toBe(10000);
    expect(computeDiscountAmount(100000, "percent", 120)).toBe(100000);
  });

  it("computes optional tax/service charge separately", () => {
    expect(computeTaxAmount(34000, false, 11)).toBe(0);
    expect(computeTaxAmount(34000, true, 0)).toBe(0);
    expect(computeTaxAmount(100000, true, 10)).toBe(10000);
  });

  it("round-trips cash received and change note cleanly for reprinted receipts", () => {
    const saved = appendCashNote("Tanpa es", 50000, 16000);
    const parsed = parseCashNote(saved);
    expect(parsed.cleanNotes).toBe("Tanpa es");
    expect(parsed.cashReceived).toBe(50000);
    expect(parsed.changeAmount).toBe(16000);
  });

  it("builds WhatsApp receipt URL with normalized 628xx phone and change info", () => {
    const url = buildWhatsAppReceiptUrl({
      businessName: "Kopi Nusantara",
      invoiceNumber: "INV-001",
      soldAt: "2026-12-22T01:00:00.000Z",
      paymentMethod: "cash",
      phone: "0812-3456-7890",
      items: [{ name: "Kopi Susu", qty: 2, price: 17000, subtotal: 34000 }],
      subtotal: 34000,
      discount: 0,
      total: 34000,
      cashReceived: 50000,
      changeAmount: 16000,
    });
    expect(url.startsWith("https://wa.me/6281234567890?text=")).toBe(true);
    const decoded = decodeURIComponent(url.split("?text=")[1]);
    expect(decoded).toContain("50.000");
    expect(decoded).toContain("16.000");
  });

  it("generates crisp product initials fallback", () => {
    expect(getProductInitials("Kopi Susu")).toBe("KS");
    expect(getProductInitials("Teh")).toBe("TE");
  });
});
