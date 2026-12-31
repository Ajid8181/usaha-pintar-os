"use client";

import { useState } from "react";
import { Check, Lock } from "lucide-react";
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
import type { BusinessRole } from "@/types/database";

const ROLE_ORDER: Array<{ id: BusinessRole; label: string; summary: string }> = [
  {
    id: "owner",
    label: "Pemilik",
    summary: "Akses penuh ke seluruh fitur, pengaturan bisnis, tim, dan penghapusan bisnis.",
  },
  {
    id: "admin",
    label: "Admin",
    summary: "Mengelola tim non-pemilik, produk, stok, transaksi, pengeluaran, dan laporan.",
  },
  {
    id: "manager",
    label: "Manajer",
    summary: "Mengelola produk, stok, pembatalan transaksi, pengeluaran, dan laporan.",
  },
  {
    id: "cashier",
    label: "Kasir",
    summary: "Mencatat penjualan dan mengelola data pelanggan serta piutang.",
  },
  {
    id: "viewer",
    label: "Pengamat",
    summary: "Melihat dashboard, stok, transaksi, dan laporan dalam mode baca saja.",
  },
];

const PERMISSION_CHECKS: Array<{
  label: string;
  check: (role: BusinessRole) => boolean;
}> = [
  { label: "Catat penjualan", check: canCreateSale },
  { label: "Kelola pelanggan dan piutang", check: canManageCustomers },
  { label: "Hapus data pelanggan", check: canDeleteCustomers },
  { label: "Kelola produk dan resep", check: canManageProducts },
  { label: "Kelola stok barang", check: canManageStock },
  { label: "Batalkan transaksi", check: canVoidSale },
  { label: "Kelola pengeluaran", check: canManageExpenses },
  { label: "Kelola tim", check: canManageMembers },
  { label: "Kelola pengaturan usaha", check: canManageBusiness },
  { label: "Hapus bisnis", check: canDeleteBusiness },
  { label: "Lihat ringkasan dan laporan", check: () => true },
];

export function LandingRolesSection() {
  const [selectedRole, setSelectedRole] = useState<BusinessRole>("cashier");
  const current = ROLE_ORDER.find((r) => r.id === selectedRole) ?? ROLE_ORDER[0];

  return (
    <section
      id="peran"
      className="lp-anchor border-y border-[#142033]/12 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <h2 className="lp-section-title text-[#142033]">
            Atur siapa boleh apa di toko kamu
          </h2>
          <p className="text-[16px] leading-relaxed text-[#475569]">
            Lima peran anggota menjaga agar kasir fokus melayani pelanggan sementara pengaturan harga, pembatalan, dan laporan tetap di tangan yang tepat.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Pilih peran anggota"
          className="mt-10 flex flex-wrap gap-2 border-b border-[#142033]/14 pb-3"
        >
          {ROLE_ORDER.map((role) => {
            const active = role.id === selectedRole;
            return (
              <button
                key={role.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedRole(role.id)}
                className={`min-h-[44px] rounded-[8px] px-4 text-[14px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#142033] text-white"
                    : "border border-[#142033]/14 bg-[#F2F6F4] text-[#475569] hover:text-[#142033]"
                }`}
              >
                {role.label}
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-2 lg:col-span-4">
            <h3 className="text-[20px] font-semibold text-[#142033]">
              Peran {current.label}
            </h3>
            <p className="text-[15px] leading-relaxed text-[#475569]">
              {current.summary}
            </p>
          </div>

          <ul className="divide-y divide-[#142033]/10 border-y border-[#142033]/14 lg:col-span-8">
            {PERMISSION_CHECKS.map((item) => {
              const allowed = item.check(selectedRole);
              return (
                <li
                  key={item.label}
                  className="flex min-h-[48px] items-center justify-between gap-4 py-2.5 text-[14px] transition-opacity duration-150"
                >
                  <span className={allowed ? "font-medium text-[#142033]" : "text-[#475569]"}>
                    {item.label}
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 font-semibold text-[13px] ${
                      allowed ? "text-[#047857]" : "text-[#475569]"
                    }`}
                  >
                    {allowed ? (
                      <>
                        <Check className="h-4 w-4 stroke-[2]" aria-hidden="true" />
                        <span>Diizinkan</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5 stroke-[1.75]" aria-hidden="true" />
                        <span>Terkunci</span>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
