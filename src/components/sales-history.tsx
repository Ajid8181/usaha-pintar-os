"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Download, Loader2, MessageCircle, Printer, Receipt, Search, X } from "lucide-react";
import { buildCsvContent } from "@/lib/csv";
import {
  PAYMENT_LABELS,
  buildWhatsAppReceiptUrl,
  parseCashNote,
} from "@/lib/pos-calc";
import { isValidIndonesianPhone, normalizeIndonesianPhone } from "@/lib/phone";
import {
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_RECEIPT_SETTINGS,
  type PaymentSettings,
  type ReceiptSettings,
} from "@/lib/settings-types";
import { formatDateTimeID, formatIDR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_PAGE_SIZE, TablePagination } from "@/components/ui/table-pagination";
import type { Sale } from "@/types/database";

interface SaleItemRow {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface SalesHistoryProps {
  initialSales: Sale[];
  canVoid: boolean;
  businessName: string;
  businessAddress?: string;
  businessPhone?: string;
  businessLogoUrl?: string | null;
  businessTimezone?: string;
  receiptSettings?: ReceiptSettings;
  paymentSettings?: PaymentSettings;
  taxLabel?: string;
}

export function SalesHistory({
  initialSales,
  canVoid,
  businessName,
  businessAddress = "",
  businessPhone = "",
  businessLogoUrl = null,
  businessTimezone = "Asia/Jakarta",
  receiptSettings = DEFAULT_RECEIPT_SETTINGS,
  paymentSettings = DEFAULT_PAYMENT_SETTINGS,
  taxLabel = "Pajak",
}: SalesHistoryProps) {
  const router = useRouter();
  const [sales, setSales] = useState<Sale[]>(initialSales);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [methodFilter, setMethodFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [voidTarget, setVoidTarget] = useState<Sale | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [voidReasonError, setVoidReasonError] = useState<string | null>(null);
  const [voidingId, setVoidingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Receipt detail modal state
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [selectedItems, setSelectedItems] = useState<SaleItemRow[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [itemsError, setItemsError] = useState<string | null>(null);

  // WhatsApp prompt when customer has no phone
  const [showWaPrompt, setShowWaPrompt] = useState(false);
  const [waPhoneInput, setWaPhoneInput] = useState("");
  const [waPhoneError, setWaPhoneError] = useState<string | null>(null);

  async function openReceiptDetail(sale: Sale) {
    setSelectedSale(sale);
    setSelectedItems([]);
    setItemsError(null);
    setShowWaPrompt(false);
    setWaPhoneInput("");
    setWaPhoneError(null);
    setLoadingItems(true);
    try {
      const res = await fetch(`/api/sales/${sale.id}/items`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setItemsError(data.error ?? "Gagal memuat rincian item.");
        return;
      }
      setSelectedItems(Array.isArray(data.items) ? data.items : []);
    } catch {
      setItemsError("Koneksi terganggu saat memuat rincian struk.");
    } finally {
      setLoadingItems(false);
    }
  }

  function closeReceiptModal() {
    setSelectedSale(null);
    setSelectedItems([]);
    setShowWaPrompt(false);
    setWaPhoneError(null);
  }

  function openVoidModal(sale: Sale) {
    setVoidTarget(sale);
    setVoidReason("");
    setVoidReasonError(null);
  }

  async function handleVoidSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!voidTarget) return;
    const trimmed = voidReason.trim();
    if (trimmed.length < 3) {
      setVoidReasonError("Alasan pembatalan wajib diisi minimal 3 karakter.");
      return;
    }
    setError(null);
    setVoidReasonError(null);
    setVoidingId(voidTarget.id);
    try {
      const res = await fetch(`/api/sales/${voidTarget.id}/void`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setVoidReasonError(data.error ?? "Gagal membatalkan transaksi.");
        return;
      }
      setSales((prev) =>
        prev.map((s) =>
          s.id === voidTarget.id
            ? { ...s, status: "voided", void_reason: trimmed, voided_at: new Date().toISOString() }
            : s
        )
      );
      if (selectedSale?.id === voidTarget.id) {
        setSelectedSale({
          ...selectedSale,
          status: "voided",
          void_reason: trimmed,
          voided_at: new Date().toISOString(),
        });
      }
      setVoidTarget(null);
      setVoidReason("");
      router.refresh();
    } catch {
      setVoidReasonError("Koneksi internet terganggu saat membatalkan transaksi.");
    } finally {
      setVoidingId(null);
    }
  }

  function openWhatsApp(sale: Sale, phoneOverride?: string) {
    const { cashReceived, changeAmount } = parseCashNote(sale.notes);
    const url = buildWhatsAppReceiptUrl({
      businessName,
      invoiceNumber: sale.invoice_number,
      soldAt: sale.sold_at,
      timeZone: businessTimezone,
      paymentMethod: sale.payment_method,
      customerName: sale.customers?.name ?? "Pelanggan Umum",
      phone: phoneOverride ?? sale.customers?.phone ?? "",
      items: selectedItems.map((it) => ({
        name: it.product_name,
        qty: it.quantity,
        price: Number(it.unit_price),
        subtotal: Number(it.subtotal),
      })),
      subtotal: Number(sale.subtotal),
      discount: Number(sale.discount),
      taxLabel: sale.tax_label || taxLabel,
      taxAmount: Number(sale.tax_amount ?? 0),
      total: Number(sale.total),
      cashReceived,
      changeAmount,
      footerText: receiptSettings.footer_text,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function handleWhatsAppClick() {
    if (!selectedSale) return;
    if (selectedSale.customers?.phone?.trim()) {
      openWhatsApp(selectedSale);
    } else {
      setWaPhoneError(null);
      setShowWaPrompt(true);
    }
  }

  function handleSendWaPrompt(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSale) return;
    if (!waPhoneInput.trim() || !isValidIndonesianPhone(waPhoneInput)) {
      setWaPhoneError("Masukkan nomor WhatsApp yang valid (contoh: 081234567890).");
      return;
    }
    const normalized = normalizeIndonesianPhone(waPhoneInput);
    openWhatsApp(selectedSale, normalized);
    setShowWaPrompt(false);
    setWaPhoneInput("");
    setWaPhoneError(null);
  }

  const filteredSales = sales.filter((sale) => {
    const q = search.trim().toLowerCase();
    if (q) {
      const matchInvoice = sale.invoice_number.toLowerCase().includes(q);
      const matchCustomer = (sale.customers?.name ?? "Pelanggan Umum").toLowerCase().includes(q);
      const matchCashier = (sale.cashier_name ?? "").toLowerCase().includes(q);
      if (!matchInvoice && !matchCustomer && !matchCashier) return false;
    }
    if (methodFilter !== "all" && sale.payment_method !== methodFilter) return false;
    if (statusFilter !== "all" && sale.status !== statusFilter) return false;
    const saleDate = sale.sold_at.slice(0, 10);
    if (dateFrom && saleDate < dateFrom) return false;
    if (dateTo && saleDate > dateTo) return false;
    return true;
  });

  function handleExportCsv() {
    const rows = [
      ["No Struk", "Waktu", "Kasir", "Pelanggan", "Metode Bayar", "Subtotal", "Diskon", "Total", "Untung Kotor", "Status", "Alasan Batal"],
      ...filteredSales.map((s) => [
        s.invoice_number,
        formatDateTimeID(s.sold_at, businessTimezone),
        s.cashier_name ?? "Kasir",
        s.customers?.name ?? "Pelanggan Umum",
        PAYMENT_LABELS[s.payment_method] ?? s.payment_method,
        s.subtotal,
        s.discount,
        s.total,
        s.profit,
        s.status === "completed" ? "Selesai" : "Dibatalkan",
        s.void_reason ?? "",
      ]),
    ];
    const csv = buildCsvContent(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `penjualan-${businessName.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const parsedCash = selectedSale ? parseCashNote(selectedSale.notes) : null;
  const totalPages = Math.max(1, Math.ceil(filteredSales.length / DEFAULT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedSales = filteredSales.slice(
    (safePage - 1) * DEFAULT_PAGE_SIZE,
    safePage * DEFAULT_PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Riwayat Penjualan</h1>
        <p className="text-sm text-slate-600">
          Ketuk baris transaksi untuk melihat struk, cetak ulang, atau kirim lewat WhatsApp.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 print:hidden"
        >
          {error}
        </div>
      )}

      <Card className="print:hidden">
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Daftar Transaksi</CardTitle>
              <CardDescription>
                {filteredSales.length} transaksi cocok dari {sales.length} transaksi terbaru
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={filteredSales.length === 0}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Ekspor CSV
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative sm:col-span-2 lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                className="pl-9"
                placeholder="Cari no. struk, pelanggan, atau kasir..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <Input
              type="date"
              aria-label="Tanggal mulai"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
            <Input
              type="date"
              aria-label="Tanggal akhir"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Filter metode pembayaran"
                value={methodFilter}
                onChange={(e) => {
                  setMethodFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
              >
                <option value="all">Semua Bayar</option>
                <option value="cash">Tunai</option>
                <option value="qris">QRIS</option>
                <option value="transfer">Transfer</option>
                <option value="debit">Debit</option>
              </select>
              <select
                aria-label="Filter status transaksi"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
              >
                <option value="all">Semua Status</option>
                <option value="completed">Selesai</option>
                <option value="voided">Dibatalkan</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredSales.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {sales.length === 0
                ? "Belum ada transaksi penjualan tercatat."
                : "Tidak ada transaksi yang cocok dengan filter."}
            </p>
          ) : (
            <>
              {/* Mobile card list */}
              <div className="space-y-2.5 sm:hidden">
                {paginatedSales.map((sale) => (
                  <div
                    key={sale.id}
                    onClick={() => openReceiptDetail(sale)}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 transition hover:border-emerald-300"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-semibold text-emerald-800">
                          {sale.invoice_number}
                        </p>
                        <p className="truncate text-xs text-slate-700">
                          {sale.customers?.name ?? "Pelanggan Umum"} · {sale.cashier_name ?? "Kasir"}
                        </p>
                      </div>
                      <Badge
                        className="shrink-0"
                        variant={sale.status === "completed" ? "default" : "destructive"}
                      >
                        {sale.status === "completed" ? "Selesai" : "Dibatalkan"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                      <span className="truncate text-[11px] text-slate-500">
                        {formatDateTimeID(sale.sold_at, businessTimezone)} · {PAYMENT_LABELS[sale.payment_method] ?? sale.payment_method}
                      </span>
                      <span className="shrink-0 text-sm font-bold text-slate-900 tabular-nums">
                        {formatIDR(sale.total)}
                      </span>
                    </div>
                    {canVoid && sale.status === "completed" && (
                      <div
                        className="flex justify-end pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openVoidModal(sale)}
                        >
                          <Ban className="h-3.5 w-3.5 text-rose-600" />
                          Batalkan
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden max-h-[65vh] overflow-auto rounded-lg border border-slate-200 sm:block">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="sticky-thead">
                    <tr className="text-xs text-slate-600">
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">No. Struk</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Waktu</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Kasir</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Pelanggan</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Bayar</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Total</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Untung Kotor</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Status</th>
                      {canVoid && <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedSales.map((sale) => (
                      <tr
                        key={sale.id}
                        onClick={() => openReceiptDetail(sale)}
                        className="cursor-pointer transition hover:bg-emerald-50/40"
                      >
                        <td className="px-3 py-3 font-mono text-xs font-medium text-emerald-800 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <Receipt className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                            {sale.invoice_number}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                          {formatDateTimeID(sale.sold_at, businessTimezone)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-700">
                          {sale.cashier_name ?? "Kasir"}
                        </td>
                        <td className="px-3 py-3 text-slate-700">
                          {sale.customers?.name ?? "Pelanggan Umum"}
                        </td>
                        <td className="px-3 py-3 uppercase text-xs font-medium text-slate-600 whitespace-nowrap">
                          {PAYMENT_LABELS[sale.payment_method] ?? sale.payment_method}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-slate-900 tabular-nums">
                          {formatIDR(sale.total)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right font-medium text-emerald-700 tabular-nums">
                          {formatIDR(sale.profit)}
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <Badge variant={sale.status === "completed" ? "default" : "destructive"}>
                            {sale.status === "completed" ? "Selesai" : "Dibatalkan"}
                          </Badge>
                        </td>
                        {canVoid && (
                          <td
                            className="px-3 py-3 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {sale.status === "completed" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openVoidModal(sale)}
                              >
                                <Ban className="h-3.5 w-3.5 text-rose-600" />
                                Batalkan
                              </Button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <TablePagination
                totalItems={filteredSales.length}
                currentPage={safePage}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Void Reason Modal */}
      {voidTarget && canVoid && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs print:hidden"
          onClick={() => !voidingId && setVoidTarget(null)}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Batalkan transaksi"
            onSubmit={handleVoidSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Batalkan Transaksi</h2>
                <p className="font-mono text-xs text-slate-500">{voidTarget.invoice_number}</p>
              </div>
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Tutup dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              Stok barang akan dikembalikan otomatis. Pembatalan beserta nama Anda akan tercatat di riwayat audit.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="void-reason">Alasan Pembatalan *</Label>
              <Input
                id="void-reason"
                required
                minLength={3}
                placeholder="Contoh: Salah input jumlah item"
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
              />
              {voidReasonError && (
                <p role="alert" className="text-xs text-rose-600">
                  {voidReasonError}
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setVoidTarget(null)}
                disabled={Boolean(voidingId)}
              >
                Kembali
              </Button>
              <Button type="submit" variant="destructive" disabled={Boolean(voidingId)}>
                {voidingId && <Loader2 className="h-4 w-4 animate-spin" />}
                Konfirmasi Batalkan
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Receipt Detail Modal (Screen) + Print Thermal Receipt */}
      {selectedSale && (
        <>
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs print:hidden"
            onClick={closeReceiptModal}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Struk ${selectedSale.invoice_number}`}
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Detail Struk</h2>
                  <p className="font-mono text-xs text-slate-500">
                    {selectedSale.invoice_number}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeReceiptModal}
                  aria-label="Tutup detail struk"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Thermal-style Receipt Preview */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-900 space-y-2">
                <div className="border-b border-dashed border-slate-300 pb-2 text-center space-y-0.5">
                  {receiptSettings.show_logo && businessLogoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={businessLogoUrl}
                      alt={businessName}
                      className="mx-auto h-10 w-10 object-contain"
                    />
                  )}
                  <p className="font-bold text-sm uppercase">{businessName}</p>
                  {businessAddress && <p className="text-[11px] text-slate-600">{businessAddress}</p>}
                  {businessPhone && <p className="text-[11px] text-slate-600">WA: {businessPhone}</p>}
                </div>

                <div className="space-y-0.5 text-[11px]">
                  <p>Waktu: {formatDateTimeID(selectedSale.sold_at, businessTimezone)}</p>
                  <p>
                    Pelanggan: {selectedSale.customers?.name ?? "Pelanggan Umum"}
                  </p>
                  <p>
                    Bayar:{" "}
                    {PAYMENT_LABELS[selectedSale.payment_method] ?? selectedSale.payment_method}
                  </p>
                  {selectedSale.status === "voided" && (
                    <p className="font-bold text-rose-600">STATUS: DIBATALKAN</p>
                  )}
                </div>

                <div className="border-y border-dashed border-slate-300 py-2 space-y-1.5">
                  {loadingItems ? (
                    <p className="py-2 text-center text-slate-500">Memuat item...</p>
                  ) : itemsError ? (
                    <p className="py-2 text-center text-rose-600">{itemsError}</p>
                  ) : selectedItems.length === 0 ? (
                    <p className="py-2 text-center text-slate-500">Tidak ada rincian item.</p>
                  ) : (
                    selectedItems.map((it) => (
                      <div key={it.id}>
                        <p className="font-medium">{it.product_name}</p>
                        <div className="flex justify-between text-[11px] text-slate-600">
                          <span>
                            {it.quantity} x {formatIDR(it.unit_price)}
                          </span>
                          <span className="text-slate-900">{formatIDR(it.subtotal)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatIDR(selectedSale.subtotal)}</span>
                  </div>
                  {Number(selectedSale.discount) > 0 && (
                    <div className="flex justify-between text-rose-600">
                      <span>Diskon</span>
                      <span>-{formatIDR(selectedSale.discount)}</span>
                    </div>
                  )}
                  {Number(selectedSale.tax_amount ?? 0) > 0 && (
                    <div className="flex justify-between">
                      <span>{selectedSale.tax_label || taxLabel}</span>
                      <span>{formatIDR(Number(selectedSale.tax_amount))}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-1 text-sm font-bold">
                    <span>TOTAL</span>
                    <span>{formatIDR(selectedSale.total)}</span>
                  </div>
                  {parsedCash?.cashReceived !== null && parsedCash?.cashReceived !== undefined && (
                    <>
                      <div className="flex justify-between pt-1">
                        <span>Tunai</span>
                        <span>{formatIDR(parsedCash.cashReceived)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-emerald-700">
                        <span>Kembalian</span>
                        <span>{formatIDR(parsedCash.changeAmount ?? 0)}</span>
                      </div>
                    </>
                  )}
                </div>

                {(paymentSettings.bank_name || paymentSettings.account_number) && (
                  <div className="border-t border-dashed border-slate-300 pt-2 text-center text-[10px] text-slate-600">
                    {paymentSettings.bank_name && <p>{paymentSettings.bank_name}</p>}
                    {paymentSettings.account_number && <p>{paymentSettings.account_number}</p>}
                    {paymentSettings.account_name && <p>a.n. {paymentSettings.account_name}</p>}
                  </div>
                )}

                <p className="border-t border-dashed border-slate-300 pt-2 text-center text-[11px] text-slate-600">
                  {receiptSettings.footer_text || "Terima kasih sudah belanja!"}
                </p>
              </div>

              {showWaPrompt && (
                <form
                  onSubmit={handleSendWaPrompt}
                  className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3"
                >
                  <Label htmlFor="history-wa-phone" className="text-xs">
                    Nomor WhatsApp Pembeli
                  </Label>
                  <Input
                    id="history-wa-phone"
                    type="tel"
                    placeholder="081234567890"
                    className="bg-white"
                    value={waPhoneInput}
                    onChange={(e) => setWaPhoneInput(e.target.value)}
                    autoFocus
                  />
                  {waPhoneError && (
                    <p className="text-xs text-rose-600">{waPhoneError}</p>
                  )}
                  <div className="flex gap-2">
                    <Button type="submit" size="sm">
                      Buka WhatsApp
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowWaPrompt(false)}
                    >
                      Batal
                    </Button>
                  </div>
                </form>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => window.print()}
                  disabled={loadingItems}
                >
                  <Printer className="h-4 w-4" />
                  Cetak Ulang
                </Button>
                <Button
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                  onClick={handleWhatsAppClick}
                  disabled={loadingItems}
                >
                  <MessageCircle className="h-4 w-4" />
                  Kirim WhatsApp
                </Button>
              </div>
            </div>
          </div>

          {/* Print-Only Thermal Receipt */}
          <div
            className={`hidden print:block print:mx-auto ${
              receiptSettings.width === "80mm" ? "print:w-[80mm]" : "print:w-[58mm]"
            } print:p-2 print:font-mono print:text-[11px] print:text-black`}
          >
            <div className="text-center border-b border-dashed border-black pb-2 mb-2 space-y-1">
              {receiptSettings.show_logo && businessLogoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={businessLogoUrl}
                  alt={businessName}
                  className="mx-auto h-10 w-10 object-contain"
                />
              )}
              <p className="font-bold text-sm uppercase">{businessName}</p>
              {businessAddress && <p>{businessAddress}</p>}
              {businessPhone && <p>WA: {businessPhone}</p>}
            </div>
            <div className="mb-2 space-y-0.5">
              <p>No: {selectedSale.invoice_number}</p>
              <p>{formatDateTimeID(selectedSale.sold_at, businessTimezone)}</p>
              <p>Pelanggan: {selectedSale.customers?.name ?? "Pelanggan Umum"}</p>
              <p>
                Bayar: {PAYMENT_LABELS[selectedSale.payment_method] ?? selectedSale.payment_method}
              </p>
            </div>
            <div className="border-y border-dashed border-black py-2 space-y-1">
              {selectedItems.map((it) => (
                <div key={it.id}>
                  <p>{it.product_name}</p>
                  <div className="flex justify-between">
                    <span>
                      {it.quantity} x {formatIDR(it.unit_price)}
                    </span>
                    <span>{formatIDR(it.subtotal)}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-2 space-y-0.5">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatIDR(selectedSale.subtotal)}</span>
              </div>
              {Number(selectedSale.discount) > 0 && (
                <div className="flex justify-between">
                  <span>Diskon</span>
                  <span>-{formatIDR(selectedSale.discount)}</span>
                </div>
              )}
              {Number(selectedSale.tax_amount ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span>{selectedSale.tax_label || taxLabel}</span>
                  <span>{formatIDR(Number(selectedSale.tax_amount))}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-xs pt-1">
                <span>TOTAL</span>
                <span>{formatIDR(selectedSale.total)}</span>
              </div>
              {parsedCash?.cashReceived !== null && parsedCash?.cashReceived !== undefined && (
                <>
                  <div className="flex justify-between pt-1">
                    <span>Tunai</span>
                    <span>{formatIDR(parsedCash.cashReceived)}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Kembalian</span>
                    <span>{formatIDR(parsedCash.changeAmount ?? 0)}</span>
                  </div>
                </>
              )}
            </div>
            <p className="mt-3 text-center border-t border-dashed border-black pt-2">
              {receiptSettings.footer_text || "Terima kasih sudah belanja!"}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
