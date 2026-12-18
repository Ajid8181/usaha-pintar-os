import { describe, expect, it } from "vitest";
import {
  businessSchema,
  expenseSchema,
  inviteMemberSchema,
  productSchema,
  saleSchema,
  stockAdjustmentSchema,
} from "@/lib/validators";

describe("Server-side Zod Validators", () => {
  it("rejects short business names", () => {
    const res = businessSchema.safeParse({ name: "A", category: "Retail" });
    expect(res.success).toBe(false);
  });

  it("prevents inviting someone as owner", () => {
    const res = inviteMemberSchema.safeParse({
      email: "user@example.com",
      role: "owner",
    });
    expect(res.success).toBe(false);
  });

  it("rejects negative prices or stock on product", () => {
    const res = productSchema.safeParse({
      name: "Kopi",
      category: "Minuman",
      unit: "cup",
      cost_price: -500,
      sell_price: 15000,
      stock: 10,
      min_stock: 2,
    });
    expect(res.success).toBe(false);
  });

  it("rejects empty items array on sale", () => {
    const res = saleSchema.safeParse({
      payment_method: "cash",
      discount: 0,
      items: [],
    });
    expect(res.success).toBe(false);
  });

  it("rejects non-positive expense amount", () => {
    const res = expenseSchema.safeParse({
      category: "Listrik",
      amount: 0,
      payment_method: "cash",
      expense_date: "2026-12-18",
    });
    expect(res.success).toBe(false);
  });

  it("validates stock adjustment payload", () => {
    const res = stockAdjustmentSchema.safeParse({
      product_id: "11111111-1111-4111-8111-111111111111",
      type: "in",
      quantity: 25,
      note: "Restok",
    });
    expect(res.success).toBe(true);
  });
});
