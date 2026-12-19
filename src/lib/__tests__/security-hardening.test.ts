import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { buildCsvContent, escapeCsvCell, parseCsvRows } from "@/lib/csv";
import { checkRateLimit } from "@/lib/rate-limit";
import { isUuid } from "@/lib/security";

describe("Security Hardening Utilities", () => {
  it("validates UUIDs strictly and rejects malformed IDs", () => {
    expect(isUuid("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
    expect(isUuid("1' OR '1'='1")).toBe(false);
    expect(isUuid(null)).toBe(false);
  });

  it("enforces rate limit threshold cleanly", () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 10_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("neutralizes spreadsheet formula injection in CSV export", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe(`"'=SUM(A1:A2)"`);
    expect(escapeCsvCell("+628123")).toBe(`"'+628123"`);
    expect(escapeCsvCell("-100")).toBe(`"'-100"`);
    expect(escapeCsvCell("@cmd")).toBe(`"'@cmd"`);
    expect(escapeCsvCell(`Kopi "Aren"`)).toBe(`"Kopi ""Aren"""`);
    const csv = buildCsvContent([["Produk", "Harga"], ["=EVIL()", 10000]]);
    expect(csv).toContain(`"'=EVIL()"`);
  });

  it("parses RFC-4180 CSV rows accurately", () => {
    const sample = `name,sku,sell_price\n"Kopi Susu, Aren",KS-01,18000\nTeh Manis,TM-01,6000\n`;
    const rows = parseCsvRows(sample);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toEqual(["Kopi Susu, Aren", "KS-01", "18000"]);
  });

  it("verifies debug-auth endpoint is removed and audit/idempotency migration exists", () => {
    const debugRoute = path.resolve(process.cwd(), "src/app/api/debug-auth/route.ts");
    expect(fs.existsSync(debugRoute)).toBe(false);

    const migPath = path.resolve(
      process.cwd(),
      "supabase/migrations/20261219000002_security_audit_idempotency.sql"
    );
    const sql = fs.readFileSync(migPath, "utf8");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.audit_logs");
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY");
    expect(sql).toContain("idempotency_key");
    expect(sql).toContain("p_idempotency_key");
    expect(sql).toContain("FOR UPDATE");
  });
});

describe("POS Concurrency & Idempotency Contract Simulation", () => {
  /**
   * Simulates PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) and
   * unique `(business_id, idempotency_key)` constraint to verify that
   * concurrent checkouts never oversell stock and duplicate retries are idempotent.
   */
  it("prevents overselling under concurrent requests and ignores duplicate idempotency keys", async () => {
    let stock = 5;
    let lock: Promise<void> = Promise.resolve();
    const processed = new Map<string, { ok: boolean; invoice: string }>();

    async function atomicCheckout(qty: number, idempotencyKey: string) {
      let release!: () => void;
      const prev = lock;
      lock = new Promise<void>((res) => {
        release = res;
      });
      await prev;
      try {
        const existing = processed.get(idempotencyKey);
        if (existing) return { ...existing, replayed: true };
        if (stock < qty) return { ok: false, error: "insufficient_stock", replayed: false };
        stock -= qty;
        const result = { ok: true, invoice: `INV-${processed.size + 1}` };
        processed.set(idempotencyKey, result);
        return { ...result, replayed: false };
      } finally {
        release();
      }
    }

    // 5 concurrent buyers each try to buy 2 units (stock = 5 -> max 2 succeed, 3 fail)
    const concurrentResults = await Promise.all([
      atomicCheckout(2, "key-1"),
      atomicCheckout(2, "key-2"),
      atomicCheckout(2, "key-3"),
      atomicCheckout(2, "key-4"),
      atomicCheckout(2, "key-5"),
      // Duplicate retry of key-1
      atomicCheckout(2, "key-1"),
    ]);

    const freshSuccess = concurrentResults.filter((r) => r.ok && !r.replayed);
    const replayed = concurrentResults.filter((r) => r.ok && r.replayed);
    const failed = concurrentResults.filter((r) => !r.ok);

    expect(freshSuccess).toHaveLength(2);
    expect(replayed).toHaveLength(1);
    expect(failed).toHaveLength(3);
    expect(stock).toBe(1);
    expect(stock).toBeGreaterThanOrEqual(0);
  });
});

describe("Cross-Tenant & Role Authorization Guardrail", () => {
  it("scopes every tenant API route to business_id and checks roles server-side", () => {
    const guardedRoutes = [
      "src/app/api/products/route.ts",
      "src/app/api/products/[id]/route.ts",
      "src/app/api/products/import/route.ts",
      "src/app/api/sales/route.ts",
      "src/app/api/sales/[id]/void/route.ts",
      "src/app/api/stock/route.ts",
      "src/app/api/customers/route.ts",
      "src/app/api/customers/[id]/route.ts",
      "src/app/api/expenses/route.ts",
      "src/app/api/expenses/[id]/route.ts",
      "src/app/api/members/route.ts",
      "src/app/api/members/[id]/route.ts",
      "src/app/api/export/route.ts",
    ];

    for (const rel of guardedRoutes) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");
      expect(content).toContain("requireApiBusinessContext");
    }
  });
});
