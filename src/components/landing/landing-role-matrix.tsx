"use client";

import { useState } from "react";
import { Check, Minus } from "lucide-react";

interface RoleSpec {
  id: string;
  label: string;
  summary: string;
  permissions: Array<{ name: string; allowed: boolean }>;
}

const ROLES: RoleSpec[] = [
  {
    id: "owner",
    label: "Pemilik",
    summary: "Akses penuh untuk seluruh cabang, pengaturan usaha, tim, backup, dan penghapusan bisnis.",
    permissions: [
      { name: "Catat penjualan dan pelanggan", allowed: true },
      { name: "Kelola produk, resep, dan stok", allowed: true },
      { name: "Batalkan transaksi dengan alasan", allowed: true },
      { name: "Kelola pengeluaran dan laporan", allowed: true },
      { name: "Kelola tim dan hapus bisnis", allowed: true },
    ],
  },
  {
    id: "admin",
    label: "Admin",
    summary: "Mengurus operasional harian, pengaturan toko, dan undangan staf tanpa bisa mengubah akun Pemilik.",
    permissions: [
      { name: "Catat penjualan dan pelanggan", allowed: true },
      { name: "Kelola produk, resep, dan stok", allowed: true },
      { name: "Batalkan transaksi dengan alasan", allowed: true },
      { name: "Kelola pengeluaran dan laporan", allowed: true },
      { name: "Hapus bisnis utama", allowed: false },
    ],
  },
  {
    id: "manager",
    label: "Manajer",
    summary: "Menjaga stok barang, harga jual, pembatalan transaksi, pengeluaran, dan laporan analisis.",
    permissions: [
      { name: "Catat penjualan dan pelanggan", allowed: true },
      { name: "Kelola produk, resep, dan stok", allowed: true },
      { name: "Batalkan transaksi dengan alasan", allowed: true },
      { name: "Kelola pengeluaran dan laporan", allowed: true },
      { name: "Kelola tim dan pengaturan toko", allowed: false },
    ],
  },
  {
    id: "cashier",
    label: "Kasir",
    summary: "Melayani transaksi dan data pelanggan tanpa akses membatalkan struk atau mengubah harga.",
    permissions: [
      { name: "Catat penjualan, cetak, dan WhatsApp", allowed: true },
      { name: "Catat pelanggan dan piutang", allowed: true },
      { name: "Batalkan transaksi", allowed: false },
      { name: "Ubah harga atau hapus produk", allowed: false },
      { name: "Kelola tim dan pengaturan", allowed: false },
    ],
  },
  {
    id: "viewer",
    label: "Pengamat",
    summary: "Mode baca-saja untuk memantau ringkasan omzet, stok, dan laporan keuangan.",
    permissions: [
      { name: "Lihat ringkasan dan laporan", allowed: true },
      { name: "Pantau stok barang", allowed: true },
      { name: "Buat atau batalkan transaksi", allowed: false },
      { name: "Tambah produk atau biaya", allowed: false },
      { name: "Ubah pengaturan usaha", allowed: false },
    ],
  },
];

export function LandingRoleMatrix() {
  const [selectedId, setSelectedId] = useState("cashier");
  const active = ROLES.find((r) => r.id === selectedId) ?? ROLES[0];

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Pilih peran tim"
        className="flex flex-wrap gap-1 border-b lp-border"
      >
        {ROLES.map((role) => {
          const isSelected = role.id === selectedId;
          return (
            <button
              key={role.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedId(role.id)}
              className={`relative px-4 py-3 text-[14px] transition-colors duration-150 cursor-pointer ${
                isSelected ? "lp-ink font-medium" : "lp-muted hover:opacity-80"
              }`}
            >
              {role.label}
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px]"
                  style={{ backgroundColor: "var(--lp-accent)" }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div key={active.id} className="grid gap-8 md:grid-cols-12 md:items-start">
        <div className="space-y-2 md:col-span-5">
          <p className="font-mono text-[12px] lp-muted">Peran {active.label}</p>
          <p className="text-[15px] leading-relaxed lp-ink-2">{active.summary}</p>
        </div>

        <ul className="divide-y lp-border border-y lp-border md:col-span-7">
          {active.permissions.map((perm) => (
            <li
              key={perm.name}
              className="flex h-11 items-center justify-between gap-4 text-[14px]"
            >
              <span className={perm.allowed ? "lp-ink" : "lp-muted"}>{perm.name}</span>
              <span className="flex shrink-0 items-center gap-2 font-mono text-[12px]">
                {perm.allowed ? (
                  <>
                    <Check className="h-4 w-4 stroke-[1.5] lp-accent-ink" aria-hidden="true" />
                    <span className="lp-accent-ink">Diizinkan</span>
                  </>
                ) : (
                  <>
                    <Minus className="h-4 w-4 stroke-[1.5] lp-muted" aria-hidden="true" />
                    <span className="lp-muted">Ditolak</span>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
