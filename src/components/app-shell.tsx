"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Boxes,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  Plus,
  Receipt,
  Settings,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
  WifiOff,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { canCreateSale, ROLE_LABELS } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type { Business, BusinessMembershipWithBusiness, BusinessRole } from "@/types/database";

interface AppShellProps {
  children: React.ReactNode;
  userEmail: string;
  userName: string;
  activeBusiness: Business;
  role: BusinessRole;
  memberships: BusinessMembershipWithBusiness[];
}

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getServerOnlineSnapshot() {
  return true;
}

export function AppShell({
  children,
  userEmail,
  userName,
  activeBusiness,
  role,
  memberships,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [pendingNav, setPendingNav] = useState<{ href: string; fromPathname: string } | null>(null);
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getServerOnlineSnapshot
  );

  // Register lightweight service worker for PWA shell caching
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-fatal: app works normally without SW
      });
    }
  }, []);

  const pendingHref =
    pendingNav && pendingNav.fromPathname === pathname && pendingNav.href !== pathname
      ? pendingNav.href
      : null;

  const navItems = [
    { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, show: true },
    { href: "/pos", label: "Kasir", icon: ShoppingCart, show: canCreateSale(role) },
    { href: "/products", label: "Produk", icon: Package, show: true },
    { href: "/stock", label: "Stok Barang", icon: Boxes, show: true },
    { href: "/sales", label: "Penjualan", icon: Receipt, show: true },
    { href: "/expenses", label: "Pengeluaran", icon: Wallet, show: true },
    { href: "/customers", label: "Pelanggan", icon: Users, show: true },
    { href: "/reports", label: "Laporan Keuangan", icon: FileSpreadsheet, show: true },
    { href: "/analytics", label: "Analisis Untung", icon: TrendingUp, show: true },
    { href: "/settings", label: "Pengaturan & Tim", icon: Settings, show: true },
  ].filter((item) => item.show);

  async function handleSwitchBusiness(businessId: string) {
    if (businessId === activeBusiness.id) return;
    setSwitching(true);
    try {
      const res = await fetch("/api/business/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setSwitching(false);
    }
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.assign("/login");
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
          {activeBusiness.logo_url ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeBusiness.logo_url}
                alt={`Logo ${activeBusiness.name}`}
                className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 object-contain bg-white"
              />
              <span className="truncate text-sm font-bold text-slate-900">
                {activeBusiness.name}
              </span>
            </>
          ) : (
            <Image
              src="/logo.png"
              alt="Usaha Pintar OS"
              width={640}
              height={146}
              sizes="150px"
              className="h-7 w-auto object-contain"
              priority
            />
          )}
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden cursor-pointer"
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Business Switcher */}
      <div className="border-b border-slate-200 p-3">
        <label
          htmlFor="business-switcher"
          className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
        >
          Usaha Aktif
        </label>
        <div className="mt-1.5 flex items-center gap-1.5">
          <select
            id="business-switcher"
            disabled={switching}
            value={activeBusiness.id}
            onChange={(e) => handleSwitchBusiness(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {memberships.map((m) => (
              <option key={m.business_id} value={m.business_id}>
                {m.businesses.name}
              </option>
            ))}
          </select>
          <Link
            href="/onboarding"
            title="Tambah Usaha Baru"
            aria-label="Tambah Usaha Baru"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
          >
            <Plus className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
          <span className="truncate text-slate-600">{activeBusiness.category}</span>
          <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800">
            {ROLE_LABELS[role]}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav aria-label="Menu aplikasi" className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isCurrent = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isPending = pendingHref === item.href;
          const active = isPending || (!pendingHref && isCurrent);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              aria-current={isCurrent ? "page" : undefined}
              onClick={() => {
                setMobileOpen(false);
                if (!isCurrent) {
                  setPendingNav({ href: item.href, fromPathname: pathname });
                }
              }}
              className={cn(
                "flex min-h-[40px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-emerald-50 text-emerald-800"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-600" aria-hidden="true" />
              ) : (
                <Icon
                  className={cn("h-4 w-4 shrink-0", active ? "text-emerald-700" : "text-slate-500")}
                  aria-hidden="true"
                />
              )}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="border-t border-slate-200 p-3">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">
              {userName || "Pengguna"}
            </p>
            <p className="truncate text-xs text-slate-600">{userEmail}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar"
            aria-label="Keluar dari akun"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Top Navigation Progress Bar */}
      {(pendingHref || switching) && (
        <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-emerald-100 print:hidden">
          <div className="h-full w-full bg-emerald-600 animate-nav-progress" />
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block print:hidden">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Offline Notice */}
        {!isOnline && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 bg-amber-600 px-4 py-2 text-xs font-medium text-white print:hidden"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Koneksi internet terputus. Pastikan sinyal kembali sebelum menyimpan transaksi.</span>
          </div>
        )}

        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden print:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Buka menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <BarChart3 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span className="truncate max-w-[180px] text-sm">{activeBusiness.name}</span>
          </div>
          {canCreateSale(role) ? (
            <Link
              href="/pos"
              className="inline-flex h-9 items-center rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white"
            >
              Kasir
            </Link>
          ) : (
            <div className="w-10" />
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 print:p-0">
          <div key={pathname} className="mx-auto max-w-7xl animate-page-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
