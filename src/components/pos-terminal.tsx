"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Minus,
  PackagePlus,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import {
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_RECEIPT_SETTINGS,
  type PaymentSettings,
  type ReceiptSettings,
} from "@/lib/settings-types";
import { formatDateTimeID, formatIDR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { Customer, PaymentMethod, Product, Sale } from "@/types/database";

interface PosTerminalProps {
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  businessLogoUrl?: string | null;
  businessTimezone?: string;
  cashierName?: string;
  receiptSettings?: ReceiptSettings;
  paymentSettings?: PaymentSettings;
  taxEnabled?: boolean;
  taxLabel?: string;
  taxPercent?: number;
  products: Product[];
  customers: Customer[];
}

interface CartItem {
  product: Product;
  quantity: number;
}

interface ReceiptSnapshot {
  sale: Sale;
  items: Array<{ name: string; qty: number; price: number; subtotal: number }>;
  customerName: string;
  customerPhone: string;
  taxAmount: number;
}

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: "Tunai",
  qris: "QRIS",
  transfer: "Transfer",
  debit: "Kartu Debit",
  credit: "Kartu Kredit",
};

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `pos-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function PosTerminal({
  businessName,
  businessPhone = "",
  businessAddress = "",
  businessLogoUrl = null,
  businessTimezone = "Asia/Jakarta",
  cashierName = "",
  receiptSettings = DEFAULT_RECEIPT_SETTINGS,
  paymentSettings = DEFAULT_PAYMENT_SETTINGS,
  taxEnabled = false,
  taxLabel = "Pajak",
  taxPercent = 0,
  products: initialProducts,
  customers,
}: PosTerminalProps) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerId, setCustomerId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [discount, setDiscount] = useState("0");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptSnapshot | null>(null);

  // Kept stable across retries/double-taps for the same cart checkout
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());

  const filteredProducts = products.filter((p) => {
    if (!p.is_active) return false;
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  function addToCart(product: Product) {
    if (product.stock <= 0) return;
    setError(null);
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function updateQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          if (next > item.product.stock) return item;
          return { ...item, quantity: next };
        })
        .filter((item): item is CartItem => item !== null)
    );
  }

  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.product.sell_price) * item.quantity,
    0
  );
  const discountNum = Math.max(0, Number(discount) || 0);
  const afterDiscount = Math.max(0, subtotal - discountNum);
  const taxEstimate =
    taxEnabled && taxPercent > 0 ? Math.round((afterDiscount * taxPercent) / 100) : 0;
  const total = afterDiscount;

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0 || loading) return;
    setError(null);
    setLoading(true);

    const snapshotItems = cart.map((item) => ({
      name: item.product.name,
      qty: item.quantity,
      price: Number(item.product.sell_price),
      subtotal: Number(item.product.sell_price) * item.quantity,
    }));
    const selectedCustomer = customers.find((c) => c.id === customerId);

    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: customerId || null,
          payment_method: paymentMethod,
          discount: discountNum,
          notes,
          idempotency_key: idempotencyKeyRef.current,
          items: cart.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal memproses transaksi. Silakan coba lagi.");
        return;
      }

      // Update local stock immediately
      setProducts((prev) =>
        prev.map((p) => {
          const sold = cart.find((c) => c.product.id === p.id);
          return sold ? { ...p, stock: p.stock - sold.quantity } : p;
        })
      );

      setReceipt({
        sale: data.sale,
        items: snapshotItems,
        customerName: selectedCustomer?.name ?? "Pelanggan Umum",
        customerPhone: selectedCustomer?.phone ?? "",
        taxAmount: taxEstimate,
      });
      setCart([]);
      setDiscount("0");
      setNotes("");
      idempotencyKeyRef.current = generateIdempotencyKey();
      router.refresh();
    } catch {
      setError("Koneksi internet terganggu. Aman untuk tekan Bayar lagi tanpa takut terpotong dua kali.");
    } finally {
      setLoading(false);
    }
  }

  function buildWhatsAppReceiptUrl(r: ReceiptSnapshot): string {
    const lines = [
      `*STRUK ${businessName.toUpperCase()}*`,
      `No: ${r.sale.invoice_number}`,
      `Waktu: ${formatDateTimeID(r.sale.sold_at)}`,
      `Bayar: ${PAYMENT_LABELS[r.sale.payment_method] ?? r.sale.payment_method}`,
      "----------------------------",
      ...r.items.map(
        (it) => `${it.name} (${it.qty}x ${formatIDR(it.price)}) = ${formatIDR(it.subtotal)}`
      ),
      "----------------------------",
      ...(Number(r.sale.discount) > 0 ? [`Diskon: -${formatIDR(r.sale.discount)}`] : []),
      `*Total: ${formatIDR(r.sale.total)}*`,
      "",
      "Terima kasih sudah berbelanja!",
    ];
    const cleanPhone = r.customerPhone.replace(/[^0-9]/g, "");
    const intlPhone = cleanPhone.startsWith("0")
      ? `62${cleanPhone.slice(1)}`
      : cleanPhone;
    const text = encodeURIComponent(lines.join("\n"));
    return intlPhone ? `https://wa.me/${intlPhone}?text=${text}` : `https://wa.me/?text=${text}`;
  }

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Kasir</h1>
        <p className="text-sm text-slate-600">
          Pilih barang untuk mencatat penjualan. Stok otomatis berkurang setelah dibayar.
        </p>
      </div>

      {receipt && (
        <>
          <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <p className="font-semibold text-emerald-900">
                  Penjualan Berhasil — {receipt.sale.invoice_number}
                </p>
                <p className="text-sm text-emerald-800">
                  Total: {formatIDR(receipt.sale.total)} ·{" "}
                  {PAYMENT_LABELS[receipt.sale.payment_method] ?? receipt.sale.payment_method}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" />
                Cetak Struk
              </Button>
              <a
                href={buildWhatsAppReceiptUrl(receipt)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Kirim WhatsApp
              </a>
              <Button
                variant="ghost"
                size="sm"
                className="h-9"
                onClick={() => setReceipt(null)}
              >
                Tutup
              </Button>
            </div>
          </div>

          {/* Printable Thermal Receipt (58mm / 80mm driven by Pengaturan Operasional) */}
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
              <p>No: {receipt.sale.invoice_number}</p>
              <p>{formatDateTimeID(receipt.sale.sold_at, businessTimezone)}</p>
              {receiptSettings.show_cashier && cashierName && <p>Kasir: {cashierName}</p>}
              {receiptSettings.show_customer && <p>Pelanggan: {receipt.customerName}</p>}
              <p>Bayar: {PAYMENT_LABELS[receipt.sale.payment_method] ?? receipt.sale.payment_method}</p>
            </div>
            <div className="border-y border-dashed border-black py-2 space-y-1">
              {receipt.items.map((it, idx) => (
                <div key={idx}>
                  <p>{it.name}</p>
                  <div className="flex justify-between">
                    <span>
                      {it.qty} x {formatIDR(it.price)}
                    </span>
                    <span>{formatIDR(it.subtotal)}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-2 space-y-0.5">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatIDR(receipt.sale.subtotal)}</span>
              </div>
              {Number(receipt.sale.discount) > 0 && (
                <div className="flex justify-between">
                  <span>Diskon</span>
                  <span>-{formatIDR(receipt.sale.discount)}</span>
                </div>
              )}
              {receipt.taxAmount > 0 && (
                <div className="flex justify-between">
                  <span>
                    {taxLabel} ({taxPercent}%)
                  </span>
                  <span>{formatIDR(receipt.taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-xs pt-1">
                <span>TOTAL</span>
                <span>{formatIDR(Number(receipt.sale.total) + receipt.taxAmount)}</span>
              </div>
            </div>
            {(paymentSettings.bank_name || paymentSettings.account_number) && (
              <div className="mt-2 border-t border-dashed border-black pt-2 text-center text-[10px]">
                {paymentSettings.bank_name && <p>{paymentSettings.bank_name}</p>}
                {paymentSettings.account_number && <p>{paymentSettings.account_number}</p>}
                {paymentSettings.account_name && <p>a.n. {paymentSettings.account_name}</p>}
              </div>
            )}
            <p className="mt-3 text-center border-t border-dashed border-black pt-2">
              {receiptSettings.footer_text || "Terima kasih telah berbelanja!"}
            </p>
          </div>
        </>
      )}

      <div className="grid gap-6 lg:grid-cols-3 print:hidden">
        {/* Product Catalog */}
        <div className="space-y-4 lg:col-span-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <Input
              aria-label="Cari produk atau kode barang"
              className="pl-9 bg-white h-11"
              placeholder="Cari nama produk atau kode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {filteredProducts.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  {products.length === 0
                    ? "Belum ada produk di toko Anda. Tambahkan produk pertama agar bisa mulai berjualan."
                    : "Tidak ada produk yang cocok dengan pencarian."}
                </p>
                {products.length === 0 && (
                  <Link
                    href="/products"
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    <PackagePlus className="h-4 w-4" />
                    Tambah Produk Pertama
                  </Link>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => {
                const inCart = cart.find((c) => c.product.id === product.id);
                const outOfStock = product.stock <= 0;
                const lowStock = !outOfStock && product.stock <= product.min_stock;
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => addToCart(product)}
                    className={`flex min-h-[104px] flex-col justify-between rounded-xl border bg-white p-4 text-left shadow-xs transition hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${
                      outOfStock
                        ? "border-rose-200"
                        : lowStock
                        ? "border-amber-300 hover:border-amber-400"
                        : "border-slate-200 hover:border-emerald-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-slate-900 line-clamp-2">
                          {product.name}
                        </p>
                        {inCart && <Badge variant="default">{inCart.quantity}x</Badge>}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{product.category}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-700">
                        {formatIDR(product.sell_price)}
                      </span>
                      <Badge
                        variant={
                          outOfStock ? "destructive" : lowStock ? "warning" : "secondary"
                        }
                      >
                        {(outOfStock || lowStock) && (
                          <AlertTriangle className="mr-1 h-3 w-3" aria-hidden="true" />
                        )}
                        {outOfStock
                          ? "Habis"
                          : lowStock
                          ? `Stok: ${product.stock} (Menipis)`
                          : `Stok: ${product.stock}`}
                      </Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Cart & Checkout */}
        <Card className="h-fit sticky top-6">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Keranjang Belanja
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleCheckout} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
                >
                  {error}
                </div>
              )}

              {cart.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Ketuk produk di sebelah kiri untuk memasukkannya ke keranjang.
                </p>
              ) : (
                <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 p-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-slate-600">
                          {formatIDR(item.product.sell_price)} × {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, -1)}
                          aria-label={`Kurangi jumlah ${item.product.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, 1)}
                          aria-label={`Tambah jumlah ${item.product.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, -item.quantity)}
                          aria-label={`Hapus ${item.product.name} dari keranjang`}
                          className="flex h-9 w-9 items-center justify-center rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3 border-t border-slate-200 pt-3">
                <div className="space-y-1">
                  <Label htmlFor="pos-customer">Pelanggan (Opsional)</Label>
                  <Select
                    id="pos-customer"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                  >
                    <option value="">Pelanggan Umum</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.phone ? `(${c.phone})` : ""}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label htmlFor="pos-payment">Cara Bayar</Label>
                    <Select
                      id="pos-payment"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    >
                      <option value="cash">Tunai</option>
                      <option value="qris">QRIS</option>
                      <option value="transfer">Transfer</option>
                      <option value="debit">Kartu Debit</option>
                      <option value="credit">Kartu Kredit</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="pos-discount">Potongan (Rp)</Label>
                    <Input
                      id="pos-discount"
                      type="number"
                      min={0}
                      max={subtotal}
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="pos-notes">Catatan</Label>
                  <Input
                    id="pos-notes"
                    placeholder="Opsional..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5 border-t border-slate-200 pt-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatIDR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Potongan</span>
                  <span>-{formatIDR(discountNum)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-slate-900">
                  <span>Total Bayar</span>
                  <span className="text-emerald-700">{formatIDR(total)}</span>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base"
                size="lg"
                disabled={cart.length === 0 || loading}
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Menyimpan..." : `Bayar ${formatIDR(total)}`}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
