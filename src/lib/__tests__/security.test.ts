import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

function walkFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe("Security & Multi-Tenant Isolation Checks", () => {
  it("never references SUPABASE_SERVICE_ROLE_KEY in src/ directory", () => {
    const srcDir = path.resolve(process.cwd(), "src");
    const files = walkFiles(srcDir).filter((f) => !f.includes("__tests__"));
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toContain("SERVICE_ROLE");
    }
  });

  it("enables RLS and atomic locking on all tenant tables in SQL migration", () => {
    const migrationPath = path.resolve(
      process.cwd(),
      "supabase/migrations/20261211000001_initial_schema.sql"
    );
    const sql = fs.readFileSync(migrationPath, "utf8");

    const requiredTables = [
      "profiles",
      "businesses",
      "business_members",
      "products",
      "stock_movements",
      "customers",
      "sales",
      "sale_items",
      "expenses",
    ];

    for (const table of requiredTables) {
      expect(sql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`);
    }

    expect(sql).toContain("public.is_business_member");
    expect(sql).toContain("public.has_business_role");
    expect(sql).toContain("FOR UPDATE");
    expect(sql).toContain("create_sale_atomic");
    expect(sql).toContain("adjust_stock_atomic");
    expect(sql).toContain("void_sale_atomic");
  });
});
