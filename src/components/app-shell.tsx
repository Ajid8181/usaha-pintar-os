"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  Calculator,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MoreHorizontal,
  Package,
  Plus,
  Receipt,
  Search,
  Settings,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
  WifiOff,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/client";
import { canCreateSale, ROLE_LABELS } from "@/lib/rbac";
import { cn, formatIDR } from "@/lib/utils";
import type { Business, BusinessMembershipWithBusiness, BusinessRole } from "@/types/database";

interface AppShellProps {
  children: React.ReactNode;
  userEmail: string;
  userName: string;
  userAvatarUrl?: string | null;
  activeBusiness: Business;
  role: BusinessRole;
  memberships: BusinessMembershipWithBusiness[];
  lowStockCount?: number;
}

interface SearchResults {
  products: Array<{ id: string; name: string; category: string; sell_price: number; stock: number }>;
  sales: Array<{ id: string; invoice_number: string; total: number; status: string }>;
  customers: Array<{ id: string; name: string; phone: string }>;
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export function AppShell({
  children,
  userEmail,
  userName,
  userAvatarUrl = null,
  activeBusiness,
  role,
  memberships,
  lowStockCount = 0,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [pendingNav, setPendingNav] = useState<{ href: string; fromPathname: string } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResults>({
    products: [],
    sales: [],
    customers: [],
  });
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getServerOnlineSnapshot
  );

  const firstName = (userName || userEmail).split(/[\s@]/)[0] || "Pemilik";

  // Register lightweight service worker for PWA shell caching
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-fatal
      });
    }
  }, []);

  // Global shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Debounced global search query
  useEffect(() => {
    if (!searchOpen) return;
    const q = searchQuery.trim();
    if (!q) return;
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const json = await res.json().catch(() => ({}));
        setSearchResults({
          products: Array.isArray(json.products) ? json.products : [],
          sales: Array.isArray(json.sales) ? json.sales : [],
          customers: Array.isArray(json.customers) ? json.customers : [],
        });
      } finally {
        setSearchLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  const pendingHref =
    pendingNav && pendingNav.fromPathname === pathname && pendingNav.href !== pathname
      ? pendingNav.href
      : null;

  const navItems = [
    { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, show: true, badge: null as string | null },
    { href: "/pos", label: "Kasir", icon: ShoppingCart, show: canCreateSale(role), badge: null },
    { href: "/products", label: "Produk", icon: Package, show: true, badge: null },
    {
      href: "/stock",
      label: "Stok Barang",
      icon: Boxes,
      show: true,
      badge: lowStockCount > 0 ? `${lowStockCount} menipis` : null,
    },
    { href: "/sales", label: "Penjualan", icon: Receipt, show: true, badge: null },
    { href: "/shifts", label: "Shift Kasir", icon: Calculator, show: canCreateSale(role), badge: null },
    { href: "/expenses", label: "Pengeluaran", icon: Wallet, show: true, badge: null },
    { href: "/customers", label: "Pelanggan", icon: Users, show: true, badge: null },
    { href: "/reports", label: "Laporan", icon: FileSpreadsheet, show: true, badge: null },
    { href: "/analytics", label: "Analisis", icon: TrendingUp, show: true, badge: null },
    { href: "/settings", label: "Pengaturan & Tim", icon: Settings, show: true, badge: null },
  ].filter((item) => item.show);

  const mobileBottomItems = [
    { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard },
    { href: canCreateSale(role) ? "/pos" : "/stock", label: canCreateSale(role) ? "Kasir" : "Stok", icon: canCreateSale(role) ? ShoppingCart : Boxes },
    { href: "/products", label: "Produk", icon: Package },
    { href: "/reports", label: "Laporan", icon: FileSpreadsheet },
  ];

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
                className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 object-contain bg-white"
              />
              <span className="truncate text-sm font-bold tracking-tight text-slate-900">
                {activeBusiness.name}
              </span>
            </>
          ) : (
            <BrandLogo className="h-7 w-auto object-contain" sizes="150px" priority />
          )}
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 lg:hidden cursor-pointer"
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Business Switcher */}
      <div className="border-b border-slate-200 p-3.5">
        <label
          htmlFor="business-switcher"
          className="block text-[10px] font-bold uppercase tracking-wider text-slate-500"
        >
          Usaha Aktif
        </label>
        <div className="mt-1.5 flex items-center gap-1.5">
          <select
            id="business-switcher"
            disabled={switching}
            value={activeBusiness.id}
            onChange={(e) => handleSwitchBusiness(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-emerald-400 hover:text-emerald-600"
          >
            <Plus className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
          <span className="truncate text-slate-500">{activeBusiness.category}</span>
          <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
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
                "relative flex min-h-[42px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150",
                active
                  ? "bg-gradient-to-r from-emerald-500/20 to-emerald-500/5 text-emerald-700 font-semibold"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-emerald-400 to-emerald-600"
                />
              )}
              <span className="flex items-center gap-3 min-w-0">
                {isPending ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-500" aria-hidden="true" />
                ) : (
                  <Icon
                    className={cn("h-4 w-4 shrink-0", active ? "text-emerald-500" : "text-slate-500")}
                    aria-hidden="true"
                  />
                )}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="border-t border-slate-200 p-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-xs font-bold text-white">
              {userAvatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={userAvatarUrl} alt={userName} className="h-full w-full object-cover" />
              ) : (
                getInitials(userName || userEmail)
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {userName || "Pengguna"}
              </p>
              <p className="truncate text-[11px] text-slate-500">{userEmail}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar"
            aria-label="Keluar dari akun"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex text-slate-900 overflow-x-clip">
      {/* Top Navigation Progress Bar */}
      {(pendingHref || switching) && (
        <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-emerald-500/20 print:hidden">
          <div className="h-full w-full bg-gradient-to-r from-emerald-500 to-amber-400 animate-nav-progress" />
        </div>
      )}

      {/* Desktop Fixed Glass Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden h-dvh w-64 shrink-0 border-r border-slate-200 bg-white lg:block print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-dvh w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Offline Notice */}
        {!isOnline && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 bg-amber-500 px-4 py-2 text-xs font-semibold text-amber-950 print:hidden"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Koneksi internet terputus. Pastikan sinyal kembali sebelum menyimpan transaksi.</span>
          </div>
        )}

        {/* Topbar (Desktop & Mobile) */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                {getGreeting()}, {firstName}
              </p>
              <p className="truncate text-[11px] text-slate-500 hidden sm:block">
                {activeBusiness.name} · {ROLE_LABELS[role]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Pencarian cepat (Ctrl+K)"
              className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-500 transition hover:border-emerald-400 hover:text-slate-900 cursor-pointer"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Cari produk, struk, pelanggan...</span>
              <kbd className="hidden lg:inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                Ctrl K
              </kbd>
            </button>

            <ThemeToggle />

            {canCreateSale(role) && (
              <Link
                href="/pos"
                className="btn-emerald-grad inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs sm:text-sm"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Transaksi Baru</span>
                <span className="sm:hidden">Kasir</span>
              </Link>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:p-6 lg:p-8 lg:pb-10 print:p-0">
          <div key={pathname} className="mx-auto max-w-7xl animate-page-in">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 items, >=44px touch targets) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/90 px-1 pb-safe backdrop-blur-xl lg:hidden print:hidden"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition",
                active ? "text-emerald-500" : "text-slate-500"
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold text-slate-500 cursor-pointer"
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          <span>Lainnya</span>
        </button>
      </nav>

      {/* Global Ctrl+K Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 p-4 pt-20 backdrop-blur-xs print:hidden"
          onClick={() => setSearchOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian global"
            className="w-full max-w-lg rounded-[22px] border border-slate-200 bg-white p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <Search className="h-4 w-4 text-emerald-500 shrink-0" />
              <input
                type="text"
                autoFocus
                placeholder="Cari nama produk, nomor struk, atau pelanggan..."
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (!val.trim()) {
                    setSearchResults({ products: [], sales: [], customers: [] });
                  }
                }}
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Tutup pencarian"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {searchLoading ? (
              <p className="py-6 text-center text-xs text-slate-500">Mencari...</p>
            ) : !searchQuery.trim() ? (
              <div className="space-y-1 text-xs">
                <p className="px-2 py-1 font-semibold uppercase tracking-wider text-slate-500">
                  Akses Cepat
                </p>
                {navItems.slice(0, 5).map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-100"
                    >
                      <Icon className="h-4 w-4 text-emerald-500" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto space-y-3 text-sm">
                {searchResults.products.length > 0 && (
                  <div className="space-y-1">
                    <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Produk
                    </p>
                    {searchResults.products.map((p) => (
                      <Link
                        key={p.id}
                        href="/products"
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-slate-100"
                      >
                        <span className="truncate font-medium text-slate-900">{p.name}</span>
                        <span className="tabular-nums text-xs font-semibold text-emerald-600">
                          {formatIDR(p.sell_price)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
                {searchResults.sales.length > 0 && (
                  <div className="space-y-1">
                    <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Struk Penjualan
                    </p>
                    {searchResults.sales.map((s) => (
                      <Link
                        key={s.id}
                        href="/sales"
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-slate-100"
                      >
                        <span className="font-mono text-xs text-slate-900">{s.invoice_number}</span>
                        <span className="tabular-nums text-xs font-semibold text-slate-700">
                          {formatIDR(s.total)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
                {searchResults.customers.length > 0 && (
                  <div className="space-y-1">
                    <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Pelanggan
                    </p>
                    {searchResults.customers.map((c) => (
                      <Link
                        key={c.id}
                        href="/customers"
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-slate-100"
                      >
                        <span className="font-medium text-slate-900">{c.name}</span>
                        <span className="text-xs text-slate-500">{c.phone || "-"}</span>
                      </Link>
                    ))}
                  </div>
                )}
                {searchResults.products.length === 0 &&
                  searchResults.sales.length === 0 &&
                  searchResults.customers.length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-500">
                      Tidak ditemukan hasil untuk &ldquo;{searchQuery}&rdquo;.
                    </p>
                  )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
