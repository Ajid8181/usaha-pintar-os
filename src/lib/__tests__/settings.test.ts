import { describe, expect, it } from "vitest";
import { isValidIndonesianPhone, normalizeIndonesianPhone } from "@/lib/phone";
import {
  DEFAULT_LOYALTY_SETTINGS,
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_RECEIPT_SETTINGS,
  mergeLoyaltySettings,
  mergePaymentSettings,
  mergeReceiptSettings,
} from "@/lib/settings-types";

describe("Indonesian Phone Normalization & Validation", () => {
  it("normalizes 08xx, +628xx, and 8xx numbers to 628xx format", () => {
    expect(normalizeIndonesianPhone("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeIndonesianPhone("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizeIndonesianPhone("81234567890")).toBe("6281234567890");
    expect(normalizeIndonesianPhone("")).toBe("");
  });

  it("validates Indonesian phone format and allows empty optional values", () => {
    expect(isValidIndonesianPhone("")).toBe(true);
    expect(isValidIndonesianPhone("081234567890")).toBe(true);
    expect(isValidIndonesianPhone("628213904831")).toBe(true);
    expect(isValidIndonesianPhone("123")).toBe(false);
  });
});

describe("Operational Settings Defaults & Mergers", () => {
  it("returns safe defaults when business settings are null/missing", () => {
    expect(mergeReceiptSettings(null)).toEqual(DEFAULT_RECEIPT_SETTINGS);
    expect(mergePaymentSettings(null)).toEqual(DEFAULT_PAYMENT_SETTINGS);
    expect(mergeLoyaltySettings(null)).toEqual(DEFAULT_LOYALTY_SETTINGS);
  });

  it("preserves custom 80mm receipt, footer, bank info, and loyalty settings", () => {
    const r = mergeReceiptSettings({ width: "80mm", footer_text: "Makasih kak!", show_logo: false });
    expect(r.width).toBe("80mm");
    expect(r.footer_text).toBe("Makasih kak!");
    expect(r.show_logo).toBe(false);
    expect(r.show_cashier).toBe(true);

    const p = mergePaymentSettings({ enabled_methods: ["cash", "qris"], bank_name: "BCA" });
    expect(p.enabled_methods).toEqual(["cash", "qris"]);
    expect(p.bank_name).toBe("BCA");

    const l = mergeLoyaltySettings({ enabled: true, amount_per_point: 5000, point_value: 250 });
    expect(l.enabled).toBe(true);
    expect(l.amount_per_point).toBe(5000);
    expect(l.point_value).toBe(250);
  });
});
