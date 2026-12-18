import type { BusinessRole } from "@/types/database";

export const ROLE_LABELS: Record<BusinessRole, string> = {
  owner: "Pemilik (Owner)",
  admin: "Admin",
  manager: "Manajer",
  cashier: "Kasir",
  viewer: "Pengamat",
};

export const ROLE_DESCRIPTIONS: Record<BusinessRole, string> = {
  owner: "Akses penuh ke seluruh fitur, pengaturan bisnis, tim, dan penghapusan bisnis.",
  admin: "Kelola tim (non-owner), produk, stok, transaksi, pengeluaran, dan laporan.",
  manager: "Kelola produk, stok, transaksi, pembatalan, pengeluaran, dan laporan.",
  cashier: "Catat penjualan (POS) dan kelola data pelanggan.",
  viewer: "Akses baca-saja untuk memantau dashboard, stok, transaksi, dan laporan.",
};

export const ASSIGNABLE_ROLES: Exclude<BusinessRole, "owner">[] = [
  "admin",
  "manager",
  "cashier",
  "viewer",
];

export function hasRole(role: BusinessRole | null | undefined, allowed: BusinessRole[]): boolean {
  if (!role) return false;
  return allowed.includes(role);
}

export function canManageBusiness(role: BusinessRole | null | undefined): boolean {
  return hasRole(role, ["owner", "admin"]);
}

export function canDeleteBusiness(role: BusinessRole | null | undefined): boolean {
  return hasRole(role, ["owner"]);
}

export function canManageMembers(role: BusinessRole | null | undefined): boolean {
  return hasRole(role, ["owner", "admin"]);
}

export function canManageProducts(role: BusinessRole | null | undefined): boolean {
  return hasRole(role, ["owner", "admin", "manager"]);
}

export function canManageStock(role: BusinessRole | null | undefined): boolean {
  return hasRole(role, ["owner", "admin", "manager"]);
}

export function canCreateSale(role: BusinessRole | null | undefined): boolean {
  return hasRole(role, ["owner", "admin", "manager", "cashier"]);
}

export function canVoidSale(role: BusinessRole | null | undefined): boolean {
  return hasRole(role, ["owner", "admin", "manager"]);
}

export function canManageExpenses(role: BusinessRole | null | undefined): boolean {
  return hasRole(role, ["owner", "admin", "manager"]);
}

export function canManageCustomers(role: BusinessRole | null | undefined): boolean {
  return hasRole(role, ["owner", "admin", "manager", "cashier"]);
}

export function canDeleteCustomers(role: BusinessRole | null | undefined): boolean {
  return hasRole(role, ["owner", "admin", "manager"]);
}
