import { describe, expect, it } from "vitest";
import {
  canCreateSale,
  canDeleteBusiness,
  canDeleteCustomers,
  canManageBusiness,
  canManageCustomers,
  canManageExpenses,
  canManageMembers,
  canManageProducts,
  canManageStock,
  canVoidSale,
} from "@/lib/rbac";

describe("RBAC Permission Matrix", () => {
  it("grants owner full permissions", () => {
    expect(canDeleteBusiness("owner")).toBe(true);
    expect(canManageBusiness("owner")).toBe(true);
    expect(canManageMembers("owner")).toBe(true);
    expect(canManageProducts("owner")).toBe(true);
    expect(canManageStock("owner")).toBe(true);
    expect(canCreateSale("owner")).toBe(true);
    expect(canVoidSale("owner")).toBe(true);
    expect(canManageExpenses("owner")).toBe(true);
    expect(canManageCustomers("owner")).toBe(true);
    expect(canDeleteCustomers("owner")).toBe(true);
  });

  it("restricts admin from deleting business", () => {
    expect(canDeleteBusiness("admin")).toBe(false);
    expect(canManageBusiness("admin")).toBe(true);
    expect(canManageMembers("admin")).toBe(true);
    expect(canVoidSale("admin")).toBe(true);
  });

  it("allows manager operational access but blocks business/member management", () => {
    expect(canManageBusiness("manager")).toBe(false);
    expect(canManageMembers("manager")).toBe(false);
    expect(canManageProducts("manager")).toBe(true);
    expect(canManageStock("manager")).toBe(true);
    expect(canVoidSale("manager")).toBe(true);
    expect(canManageExpenses("manager")).toBe(true);
  });

  it("restricts cashier to sales and customer creation/editing", () => {
    expect(canCreateSale("cashier")).toBe(true);
    expect(canManageCustomers("cashier")).toBe(true);
    expect(canDeleteCustomers("cashier")).toBe(false);
    expect(canManageProducts("cashier")).toBe(false);
    expect(canManageStock("cashier")).toBe(false);
    expect(canVoidSale("cashier")).toBe(false);
    expect(canManageExpenses("cashier")).toBe(false);
  });

  it("keeps viewer strictly read-only", () => {
    expect(canCreateSale("viewer")).toBe(false);
    expect(canManageProducts("viewer")).toBe(false);
    expect(canManageStock("viewer")).toBe(false);
    expect(canManageExpenses("viewer")).toBe(false);
    expect(canManageCustomers("viewer")).toBe(false);
    expect(canManageMembers("viewer")).toBe(false);
    expect(canDeleteBusiness(null)).toBe(false);
    expect(canCreateSale(undefined)).toBe(false);
  });
});
