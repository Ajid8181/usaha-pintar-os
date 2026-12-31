import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import {
  getClientIp,
  getTrustedAppOrigin,
  isSafeMediaUrl,
  verifyImageMagicBytes,
} from "@/lib/security";

describe("Audit Security Fixes (SEC-01..SEC-13)", () => {
  it("verifies image magic bytes and rejects spoofed non-image payloads", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).buffer;
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]).buffer;
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]).buffer;
    const fakeHtml = new TextEncoder().encode("<html><script>alert(1)</script></html>").buffer;

    expect(verifyImageMagicBytes(png, "image/png")).toBe(true);
    expect(verifyImageMagicBytes(jpg, "image/jpeg")).toBe(true);
    expect(verifyImageMagicBytes(webp, "image/webp")).toBe(true);
    expect(verifyImageMagicBytes(fakeHtml, "image/png")).toBe(false);
    expect(verifyImageMagicBytes(png, "image/jpeg")).toBe(false);
  });

  it("enforces safe media URL schemes", () => {
    expect(isSafeMediaUrl("https://cdn.example.com/logo.png")).toBe(true);
    expect(isSafeMediaUrl("/api/upload?bucket=receipts&path=abc")).toBe(true);
    expect(isSafeMediaUrl("http://localhost:3000/test.png")).toBe(true);
    expect(isSafeMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeMediaUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeMediaUrl("http://evil.example.com/logo.png")).toBe(false);
  });

  it("prefers proxy-set IP headers over spoofable first x-forwarded-for hop", () => {
    const req1 = new Request("https://example.com", {
      headers: {
        "x-forwarded-for": "1.2.3.4, 203.0.113.9",
        "x-vercel-forwarded-for": "198.51.100.7",
      },
    });
    expect(getClientIp(req1)).toBe("198.51.100.7");

    const req2 = new Request("https://example.com", {
      headers: {
        "x-forwarded-for": "1.2.3.4, 203.0.113.9",
      },
    });
    expect(getClientIp(req2)).toBe("203.0.113.9");
  });

  it("returns a valid canonical trusted origin for invitations", () => {
    const origin = getTrustedAppOrigin();
    expect(origin.startsWith("https://") || origin.startsWith("http://localhost")).toBe(true);
  });

  it("locks down invitations, atomic sales/void/debt/recipe RPCs, and private receipts bucket in migration", () => {
    const sql = fs.readFileSync(
      path.resolve(
        process.cwd(),
        "supabase/migrations/20261231000001_audit_security_fixes.sql"
      ),
      "utf8"
    );

    // SEC-01
    expect(sql).toContain("lower(trim(v_caller_email)) <> lower(trim(v_inv.email))");
    // SEC-02 & SEC-03
    expect(sql).toContain("pg_advisory_xact_lock");
    expect(sql).toContain("was_replayed");
    expect(sql).toContain("sale_ingredient_usages");
    expect(sql).toContain("v_tax_amount");
    expect(sql).toContain("wholesale_price");
    expect(sql).toContain("v_variant_id");
    // SEC-04
    expect(sql).toContain("REVOKE INSERT, UPDATE, DELETE ON public.sales FROM authenticated");
    expect(sql).toContain("REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM authenticated");
    expect(sql).toContain("protect_customer_balances");
    expect(sql).toContain("record_audit_log");
    // SEC-05
    expect(sql).toContain("record_customer_debt_atomic");
    // SEC-07
    expect(sql).toContain("Pengembalian bahan batal");
    // SEC-08
    expect(sql).toContain("'receipts'");
    expect(sql).toContain("FALSE");
    // SEC-09
    expect(sql).toContain("save_product_recipe_atomic");
    expect(sql).toContain("product_recipes_business_ingredient_fk");
  });

  it("prevents client-side BOM/loyalty tampering, raw invite token leaks, and logo-wipe upload bug", () => {
    const salesApi = fs.readFileSync(path.resolve(process.cwd(), "src/app/api/sales/route.ts"), "utf8");
    expect(salesApi).toContain("create_sale_atomic");
    expect(salesApi).not.toContain('.update({ stock: nextStock })');
    expect(salesApi).not.toContain('.update({ loyalty_points: nextPts })');

    const invApi = fs.readFileSync(path.resolve(process.cwd(), "src/app/api/invitations/route.ts"), "utf8");
    expect(invApi).not.toContain("email, role, token, status");
    expect(invApi).toContain("getTrustedAppOrigin()");

    const uploadApi = fs.readFileSync(path.resolve(process.cwd(), "src/app/api/upload/route.ts"), "utf8");
    expect(uploadApi).toContain("verifyImageMagicBytes");
    expect(uploadApi).toContain('kind === "receipt"');
    expect(uploadApi).toContain('kind === "product"');

    const mw = fs.readFileSync(path.resolve(process.cwd(), "src/lib/supabase/middleware.ts"), "utf8");
    expect(mw).toContain('"/shifts"');

    const nextCfg = fs.readFileSync(path.resolve(process.cwd(), "next.config.ts"), "utf8");
    expect(nextCfg).toContain("poweredByHeader: false");
  });
});
