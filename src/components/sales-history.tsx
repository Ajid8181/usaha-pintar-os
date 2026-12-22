"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Loader2, MessageCircle, Printer, Receipt, X } from "lucide-react";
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
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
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

  async function handleVoid(sale: Sale) {
    setError(null);
    setVoidingId(sale.id);
    try {
      const res = await fetch(`/api/sales/${sale.id}/void`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Gagal membatalkan transaksi.");
        return;
      }
      setSales((prev) =>
        prev.map((s) => (s.id === sale.id ? { ...s, status: "voided" } : s))
      );
      if (selectedSale?.id === sale.id) {
        setSelectedSale({ ...selectedSale, status: "voided" });
      }
      setConfirmingId(null);
      router.refresh();
    } catch {
      setError("Koneksi internet terganggu saat membatalkan transaksi.");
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
      taxLabel,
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

  const parsedCash = selectedSale ? parseCashNote(selectedSale.notes) : null;
  const totalPages = Math.max(1, Math.ceil(sales.length / DEFAULT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedSales = sales.slice(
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
        <CardHeader>
          <CardTitle>Daftar Transaksi</CardTitle>
          <CardDescription>Menampilkan hingga 200 transaksi terakhir</CardDescription>
        </CardHeader>
        <CardContent>
          {sales.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Belum ada transaksi penjualan tercatat.
            </p>
          ) : (
            <>
              <div className="max-h-[65vh] overflow-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="sticky-thead">
                    <tr className="text-xs text-slate-600">
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">No. Struk</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Waktu</th>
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
                      <td className="px-2 py-3 font-mono text-xs font-medium text-emerald-800">
                        <span className="inline-flex items-center gap-1.5">
                          <Receipt className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          {sale.invoice_number}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-slate-600">
                        {formatDateTimeID(sale.sold_at, businessTimezone)}
                      </td>
                      <td className="px-2 py-3 text-slate-700">
                        {sale.customers?.name ?? "Pelanggan Umum"}
                      </td>
                      <td className="px-2 py-3 uppercase text-xs font-medium text-slate-600">
                        {PAYMENT_LABELS[sale.payment_method] ?? sale.payment_method}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-right font-semibold text-slate-900">
                        {formatIDR(sale.total)}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-right font-medium text-emerald-700">
                        {formatIDR(sale.profit)}
                      </td>
                      <td className="px-2 py-3 text-right">
                        <Badge variant={sale.status === "completed" ? "default" : "destructive"}>
                          {sale.status === "completed" ? "Selesai" : "Dibatalkan"}
                        </Badge>
                      </td>
                      {canVoid && (
                        <td
                          className="px-2 py-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {sale.status === "completed" &&
                            (confirmingId === sale.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  disabled={voidingId === sale.id}
                                  onClick={() => handleVoid(sale)}
                                >
                                  {voidingId === sale.id && (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  )}
                                  Ya, Batalkan
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setConfirmingId(null)}
                                >
                                  Batal
                                </Button>
                              </div>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setConfirmingId(sale.id)}
                              >
                                <Ban className="h-3.5 w-3.5 text-rose-600" />
                                Batalkan
                              </Button>
                            ))}
                        </td>
                      )}
                    </tr>
                  ))}
                  </tbody>
                </table>
              </div>
              <TablePagination
                totalItems={sales.length}
                currentPage={safePage}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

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
