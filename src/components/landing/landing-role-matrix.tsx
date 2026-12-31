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
    summary: "Kendali penuh seluruh cabang, tim, laporan keuangan, backup, dan penghapusan bisnis.",
    permissions: [
      { name: "Kasir & pelanggan", allowed: true },
      { name: "Produk, resep & stok", allowed: true },
      { name: "Batalkan transaksi + alasan", allowed: true },
      { name: "Pengeluaran & laporan", allowed: true },
      { name: "Kelola tim & hapus bisnis", allowed: true },
    ],
  },
  {
    id: "admin",
    label: "Admin",
    summary: "Mengurus operasional harian, pengaturan usaha, dan undang tim (tidak bisa menyentuh Pemilik).",
    permissions: [
      { name: "Kasir & pelanggan", allowed: true },
      { name: "Produk, resep & stok", allowed: true },
      { name: "Batalkan transaksi + alasan", allowed: true },
      { name: "Pengeluaran & laporan", allowed: true },
      { name: "Hapus bisnis utama", allowed: false },
    ],
  },
  {
    id: "manager",
    label: "Manajer",
    summary: "Fokus menjaga stok, harga, pembatalan transaksi, pengeluaran, dan analisis toko.",
    permissions: [
      { name: "Kasir & pelanggan", allowed: true },
      { name: "Produk, resep & stok", allowed: true },
      { name: "Batalkan transaksi + alasan", allowed: true },
      { name: "Pengeluaran & laporan", allowed: true },
      { name: "Kelola tim & pengaturan toko", allowed: false },
    ],
  },
  {
    id: "cashier",
    label: "Kasir",
    summary: "Cepat melayani pembeli dan mencatat pelanggan, tanpa bisa membatalkan struk atau mengubah harga.",
    permissions: [
      { name: "Kasir & cetak/kirim struk", allowed: true },
      { name: "Catat pelanggan & hutang", allowed: true },
      { name: "Batalkan transaksi", allowed: false },
      { name: "Ubah harga / hapus produk", allowed: false },
      { name: "Kelola tim & pengaturan", allowed: false },
    ],
  },
  {
    id: "viewer",
    label: "Pengamat",
    summary: "Mode baca-saja untuk memantau omzet, stok, dan laporan tanpa risiko perubahan tidak sengaja.",
    permissions: [
      { name: "Lihat ringkasan & laporan", allowed: true },
      { name: "Pantau stok barang", allowed: true },
      { name: "Buat / batalkan transaksi", allowed: false },
      { name: "Tambah produk atau biaya", allowed: false },
      { name: "Ubah pengaturan usaha", allowed: false },
    ],
  },
];

export function LandingRoleMatrix() {
  const [selectedId, setSelectedId] = useState("cashier");
  const active = ROLES.find((r) => r.id === selectedId) ?? ROLES[0];

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Pilih peran tim"
        className="flex flex-wrap gap-2"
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
              className={`press-scale rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                isSelected
                  ? "bg-emerald-500 text-emerald-950 shadow-xs"
                  : "landing-surface-subtle landing-muted hover:text-emerald-500"
              }`}
            >
              {role.label}
            </button>
          );
        })}
      </div>

      <div key={active.id} className="grid gap-5 md:grid-cols-12 md:items-center animate-pop-in">
        <div className="md:col-span-5 space-y-2">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider landing-accent-ink">
            Peran Aktif · {active.label}
          </p>
          <p className="text-sm leading-relaxed landing-muted">{active.summary}</p>
        </div>

        <ul className="grid gap-2 sm:grid-cols-2 md:col-span-7">
          {active.permissions.map((perm) => (
            <li
              key={perm.name}
              className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                perm.allowed
                  ? "border border-emerald-500/25 bg-emerald-500/10"
                  : "landing-surface-subtle opacity-65"
              }`}
            >
              {perm.allowed ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
              ) : (
                <Minus className="h-3.5 w-3.5 shrink-0 landing-muted" aria-hidden="true" />
              )}
              <span>{perm.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
