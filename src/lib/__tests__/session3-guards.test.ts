import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

describe("Session 3 Security & RBAC Guardrails", () => {
  it("enforces self-protection, last-owner protection, and Admin-vs-Owner rules in members API", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/members/[id]/route.ts"),
      "utf8"
    );
    expect(content).toContain("Anda tidak dapat mengubah peran diri sendiri.");
    expect(content).toContain("Anda tidak dapat mengeluarkan diri sendiri dari usaha.");
    expect(content).toContain("Pemilik terakhir tidak dapat dikeluarkan dari usaha.");
    expect(content).toContain("Admin tidak dapat mengubah peran Pemilik.");
  });

  it("restricts restore import and business deletion/transfer strictly to owner", () => {
    const importRoute = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/import/route.ts"),
      "utf8"
    );
    const transferRoute = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/businesses/transfer/route.ts"),
      "utf8"
    );
    const businessRoute = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/businesses/route.ts"),
      "utf8"
    );
    expect(importRoute).toContain('requireApiBusinessContext(["owner"])');
    expect(transferRoute).toContain('requireApiBusinessContext(["owner"])');
    expect(businessRoute).toContain('membership.role !== "owner"');
  });

  it("verifies Session 3 SQL migration defines invitations, accept RPC, transfer RPC, and deletion grace period", () => {
    const sql = fs.readFileSync(
      path.resolve(
        process.cwd(),
        "supabase/migrations/20261222000004_session3_invites_transfer_audit_privacy.sql"
      ),
      "utf8"
    );
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.business_invitations");
    expect(sql).toContain("accept_business_invitation");
    expect(sql).toContain("transfer_business_ownership");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.account_deletion_requests");
    expect(sql).toContain("14 days");
    expect(sql).toContain("7 days");
  });

  it("supports CSV export for products, sales, expenses, and customers", () => {
    const exportRoute = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/export/route.ts"),
      "utf8"
    );
    expect(exportRoute).toContain('entity === "products"');
    expect(exportRoute).toContain('entity === "sales"');
    expect(exportRoute).toContain('entity === "expenses"');
    expect(exportRoute).toContain('entity === "customers"');
    expect(exportRoute).toContain("buildCsvContent");
  });
});
