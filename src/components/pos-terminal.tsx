"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Minus,
  PackagePlus,
  Plus,
  Printer,
  ScanBarcode,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import {
  PAYMENT_LABELS,
  appendCashNote,
  buildWhatsAppReceiptUrl,
  computeCashChange,
  computeDiscountAmount,
  computeTaxAmount,
  getProductInitials,
  getQuickCashAmounts,
  type DiscountType,
} from "@/lib/pos-calc";
import { isValidIndonesianPhone, normalizeIndonesianPhone } from "@/lib/phone";
import {
  DEFAULT_LOYALTY_SETTINGS,
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_RECEIPT_SETTINGS,
  type LoyaltySettings,
  type PaymentSettings,
  type ReceiptSettings,
} from "@/lib/settings-types";
import { formatDateTimeID, formatIDR } from "@/lib/utils";
import { BarcodeScannerModal } from "@/components/barcode-scanner-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { Customer, PaymentMethod, Product, ProductVariant, Sale } from "@/types/database";

interface PosTerminalProps {
  businessId?: string;
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  businessLogoUrl?: string | null;
  businessTimezone?: string;
  cashierName?: string;
  receiptSettings?: ReceiptSettings;
  paymentSettings?: PaymentSettings;
  loyaltySettings?: LoyaltySettings;
  taxEnabled?: boolean;
  taxLabel?: string;
  taxPercent?: number;
  products: Product[];
  customers: Customer[];
}

interface HoldOrder {
  id: string;
  label: string;
  createdAt: string;
  cart: CartItem[];
  customerId: string;
  notes: string;
}

interface CartItem {
  product: Product;
  variant?: ProductVariant | null;
  quantity: number;
}

function getCartLineKey(item: Pick<CartItem, "product" | "variant">): string {
  return `${item.product.id}::${item.variant?.id ?? ""}`;
}

function getCartUnitPrice(item: CartItem): number {
  if (item.variant) {
    return Math.max(0, Number(item.product.sell_price) + Number(item.variant.price_diff || 0));
  }
  const wholesaleActive =
    item.product.wholesale_price != null &&
    Number(item.product.wholesale_price) > 0 &&
    item.quantity >= Number(item.product.wholesale_min_qty ?? 1);
  return wholesaleActive
    ? Number(item.product.wholesale_price)
    : Number(item.product.sell_price);
}

interface ReceiptSnapshot {
  sale: Sale;
  items: Array<{ name: string; qty: number; price: number; subtotal: number }>;
  customerName: string;
  customerPhone: string;
  discountAmount: number;
  taxAmount: number;
  totalDue: number;
  cashReceived: number | null;
  changeAmount: number | null;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `pos-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function PosTerminal({
  businessId = "default",
  businessName,
  businessPhone = "",
  businessAddress = "",
  businessLogoUrl = null,
  businessTimezone = "Asia/Jakarta",
  cashierName = "",
  receiptSettings = DEFAULT_RECEIPT_SETTINGS,
  paymentSettings = DEFAULT_PAYMENT_SETTINGS,
  loyaltySettings = DEFAULT_LOYALTY_SETTINGS,
  taxEnabled = false,
  taxLabel = "Pajak",
  taxPercent = 0,
  products: initialProducts,
  customers,
}: PosTerminalProps) {
  const router = useRouter();
  const holdKey = `upos_hold_orders_${businessId}`;
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [holdOrders, setHoldOrders] = useState<HoldOrder[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(holdKey);
      return raw ? (JSON.parse(raw) as HoldOrder[]) : [];
    } catch {
      return [];
    }
  });
  const [variantPickerProduct, setVariantPickerProduct] = useState<Product | null>(null);
  const [pointsToRedeem, setPointsToRedeem] = useState("0");
  const [customerId, setCustomerId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [discountType, setDiscountType] = useState<DiscountType>("fixed");
  const [discountValue, setDiscountValue] = useState("0");
  const [cashReceivedInput, setCashReceivedInput] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptSnapshot | null>(null);

  // WhatsApp phone prompt for general customers without phone number
  const [showWaPrompt, setShowWaPrompt] = useState(false);
  const [waPhoneInput, setWaPhoneInput] = useState("");
  const [waPhoneError, setWaPhoneError] = useState<string | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Kept stable across retries/double-taps for the same cart checkout
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.is_active && p.category) set.add(p.category);
    }
    return ["Semua", ...Array.from(set).sort((a, b) => a.localeCompare(b, "id"))];
  }, [products]);

  const filteredProducts = products.filter((p) => {
    if (!p.is_active) return false;
    if (selectedCategory !== "Semua" && p.category !== selectedCategory) return false;
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  function addToCart(product: Product, variant: ProductVariant | null = null) {
    if (product.stock <= 0) return;
    if (variant && typeof variant.stock === "number" && variant.stock <= 0) return;
    const targetKey = getCartLineKey({ product, variant });
    setError(null);
    setCart((prev) => {
      const totalForProduct = prev
        .filter((item) => item.product.id === product.id)
        .reduce((sum, item) => sum + item.quantity, 0);
      if (totalForProduct >= product.stock) return prev;
      const existing = prev.find((item) => getCartLineKey(item) === targetKey);
      if (existing) {
        const variantCap =
          variant && typeof variant.stock === "number" ? variant.stock : Number.POSITIVE_INFINITY;
        if (existing.quantity >= variantCap) return prev;
        return prev.map((item) =>
          getCartLineKey(item) === targetKey
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, variant, quantity: 1 }];
    });
  }

  function updateQty(lineKey: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (getCartLineKey(item) !== lineKey) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          const otherQtyForProduct = prev
            .filter(
              (other) =>
                other.product.id === item.product.id && getCartLineKey(other) !== lineKey
            )
            .reduce((sum, other) => sum + other.quantity, 0);
          const variantCap =
            item.variant && typeof item.variant.stock === "number"
              ? item.variant.stock
              : Number.POSITIVE_INFINITY;
          if (next + otherQtyForProduct > item.product.stock || next > variantCap) {
            return item;
          }
          return { ...item, quantity: next };
        })
        .filter((item): item is CartItem => item !== null)
    );
  }

  const subtotal = cart.reduce((sum, item) => sum + getCartUnitPrice(item) * item.quantity, 0);
  const selectedCustomerObj = customers.find((c) => c.id === customerId) ?? null;
  const availablePoints = Number(selectedCustomerObj?.loyalty_points ?? 0);
  const clampedRedeemPoints =
    loyaltySettings.enabled && selectedCustomerObj && availablePoints > 0
      ? Math.min(availablePoints, Math.max(0, Math.floor(Number(pointsToRedeem) || 0)))
      : 0;
  const pointsDiscount = clampedRedeemPoints * Number(loyaltySettings.point_value ?? 0);
  const manualDiscountAmount = computeDiscountAmount(
    subtotal,
    discountType,
    Number(discountValue) || 0
  );

  const discountAmount = Math.min(subtotal, manualDiscountAmount + pointsDiscount);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const taxAmount = computeTaxAmount(afterDiscount, taxEnabled, taxPercent);
  const totalDue = afterDiscount + taxAmount;

  const isCash = paymentMethod === "cash";
  const cashReceivedNum = Number(cashReceivedInput) || 0;
  const { change: cashChange, isShort: isCashShort, shortfall: cashShortfall } =
    computeCashChange(totalDue, cashReceivedNum);
  const quickCashOptions = getQuickCashAmounts(totalDue);

  const canSubmit =
    cart.length > 0 && !loading && (!isCash || (cashReceivedInput !== "" && !isCashShort));

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0 || loading) return;

    if (isCash && cashReceivedNum < totalDue) {
      setError(
        `Uang diterima kurang ${formatIDR(totalDue - cashReceivedNum)} dari total bayar ${formatIDR(totalDue)}.`
      );
      return;
    }

    setError(null);
    setLoading(true);

    const snapshotItems = cart.map((item) => {
      const unitPrice = getCartUnitPrice(item);
      return {
        name: item.variant ? `${item.product.name} (${item.variant.name})` : item.product.name,
        qty: item.quantity,
        price: unitPrice,
        subtotal: unitPrice * item.quantity,
      };
    });
    const selectedCustomer = customers.find((c) => c.id === customerId);
    const savedNotes = isCash
      ? appendCashNote(notes, cashReceivedNum, cashChange)
      : notes;

    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: customerId || null,
          payment_method: paymentMethod,
          discount: manualDiscountAmount,
          points_redeemed: clampedRedeemPoints,
          notes: savedNotes,
          idempotency_key: idempotencyKeyRef.current,
          items: cart.map((item) => ({
            product_id: item.product.id,
            variant_id: item.variant?.id ?? null,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Gagal memproses transaksi. Silakan coba lagi.");
        return;
      }

      const soldByProduct = new Map<string, number>();
      for (const c of cart) {
        soldByProduct.set(c.product.id, (soldByProduct.get(c.product.id) ?? 0) + c.quantity);
      }
      // Update local stock immediately
      setProducts((prev) =>
        prev.map((p) => {
          const soldQty = soldByProduct.get(p.id);
          return soldQty ? { ...p, stock: Math.max(0, Number(p.stock) - soldQty) } : p;
        })
      );

      const serverSale = data.sale as Sale;
      const serverDiscount =
        typeof serverSale.discount === "number" ? Number(serverSale.discount) : discountAmount;
      const serverTax =
        typeof serverSale.tax_amount === "number" ? Number(serverSale.tax_amount) : taxAmount;
      const serverTotal =
        typeof serverSale.total === "number" ? Number(serverSale.total) : totalDue;

      setReceipt({
        sale: serverSale,
        items: snapshotItems,
        customerName: selectedCustomer?.name ?? "Pelanggan Umum",
        customerPhone: selectedCustomer?.phone ?? "",
        discountAmount: serverDiscount,
        taxAmount: serverTax,
        totalDue: serverTotal,
        cashReceived: isCash ? cashReceivedNum : null,
        changeAmount: isCash ? Math.max(0, cashReceivedNum - serverTotal) : null,
      });
      setMobileCartOpen(false);
      setShowWaPrompt(false);
      setWaPhoneInput("");
      setWaPhoneError(null);
      setCart([]);
      setDiscountValue("0");
      setPointsToRedeem("0");
      setCashReceivedInput("");
      setNotes("");
      idempotencyKeyRef.current = generateIdempotencyKey();
      router.refresh();
    } catch {
      setError(
        "Koneksi internet terganggu. Aman untuk tekan Bayar lagi tanpa takut terpotong dua kali."
      );
    } finally {
      setLoading(false);
    }
  }

  function openWhatsApp(r: ReceiptSnapshot, phoneOverride?: string) {
    const phone = phoneOverride ?? r.customerPhone;
    const url = buildWhatsAppReceiptUrl({
      businessName,
      invoiceNumber: r.sale.invoice_number,
      soldAt: r.sale.sold_at,
      timeZone: businessTimezone,
      paymentMethod: r.sale.payment_method,
      customerName: receiptSettings.show_customer ? r.customerName : undefined,
      phone,
      items: r.items,
      subtotal: Number(r.sale.subtotal),
      discount: r.discountAmount,
      taxLabel,
      taxAmount: r.taxAmount,
      total: r.totalDue,
      cashReceived: r.cashReceived,
      changeAmount: r.changeAmount,
      footerText: receiptSettings.footer_text,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function handleWhatsAppClick() {
    if (!receipt) return;
    if (receipt.customerPhone.trim()) {
      openWhatsApp(receipt);
    } else {
      setWaPhoneError(null);
      setShowWaPrompt(true);
    }
  }

  function handleSendWaPrompt(e: React.FormEvent) {
    e.preventDefault();
    if (!receipt) return;
    if (!waPhoneInput.trim() || !isValidIndonesianPhone(waPhoneInput)) {
      setWaPhoneError("Masukkan nomor WhatsApp yang valid (contoh: 081234567890).");
      return;
    }
    const normalized = normalizeIndonesianPhone(waPhoneInput);
    openWhatsApp(receipt, normalized);
    setShowWaPrompt(false);
    setWaPhoneInput("");
    setWaPhoneError(null);
  }

  function saveHoldOrder() {
    if (cart.length === 0) return;
    const cust = customers.find((c) => c.id === customerId);
    const entry: HoldOrder = {
      id: `hold-${Date.now()}`,
      label: cust?.name ?? `Antrean #${holdOrders.length + 1}`,
      createdAt: new Date().toISOString(),
      cart,
      customerId,
      notes,
    };
    const next = [entry, ...holdOrders].slice(0, 10);
    setHoldOrders(next);
    try {
      window.localStorage.setItem(holdKey, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    setCart([]);
    setCustomerId("");
    setNotes("");
    setDiscountValue("0");
    setPointsToRedeem("0");
    setMobileCartOpen(false);
  }

  function restoreHoldOrder(orderId: string) {
    const target = holdOrders.find((h) => h.id === orderId);
    if (!target) return;
    setCart(target.cart);
    setCustomerId(target.customerId);
    setNotes(target.notes);
    const next = holdOrders.filter((h) => h.id !== orderId);
    setHoldOrders(next);
    try {
      window.localStorage.setItem(holdKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function handleProductTap(product: Product) {
    if (product.stock <= 0) return;
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      setVariantPickerProduct(product);
      return;
    }
    addToCart(product);
  }

  function handleBarcodeDetected(rawCode: string) {
    const code = rawCode.trim().toLowerCase();
    const match = products.find(
      (p) =>
        (p.barcode && p.barcode.toLowerCase() === code) ||
        (p.sku && p.sku.toLowerCase() === code)
    );
    setScannerOpen(false);
    if (!match) {
      setError(`Produk dengan barcode "${rawCode}" tidak ditemukan.`);
      return;
    }
    if (match.stock <= 0) {
      setError(`Stok "${match.name}" sedang habis.`);
      return;
    }
    setError(null);
    addToCart(match);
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
          {/* Enhanced Success Banner */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5 space-y-4 print:hidden">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-bold text-emerald-950">
                    Penjualan Berhasil — {receipt.sale.invoice_number}
                  </p>
                  <p className="text-xs text-emerald-800">
                    {formatDateTimeID(receipt.sale.sold_at, businessTimezone)} ·{" "}
                    {PAYMENT_LABELS[receipt.sale.payment_method] ?? receipt.sale.payment_method} ·{" "}
                    {receipt.customerName}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 bg-white"
                  onClick={() => window.print()}
                >
                  <Printer className="h-4 w-4" />
                  Cetak Struk
                </Button>
                <Button
                  size="sm"
                  className="h-9 bg-emerald-600 hover:bg-emerald-700"
                  onClick={handleWhatsAppClick}
                >
                  <MessageCircle className="h-4 w-4" />
                  Kirim WhatsApp
                </Button>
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

            {/* Item Summary & Cash Change Highlight */}
            <div className="grid gap-4 border-t border-emerald-200/80 pt-3 sm:grid-cols-2">
              <div className="space-y-1 text-xs text-emerald-950">
                <p className="font-semibold uppercase tracking-wide text-emerald-800">
                  Rincian Barang
                </p>
                {receipt.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between gap-2">
                    <span className="truncate">
                      {it.name} ({it.qty}x)
                    </span>
                    <span className="shrink-0 font-medium">{formatIDR(it.subtotal)}</span>
                  </div>
                ))}
                {receipt.discountAmount > 0 && (
                  <div className="flex justify-between text-rose-700">
                    <span>Diskon</span>
                    <span>-{formatIDR(receipt.discountAmount)}</span>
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
              </div>

              <div className="rounded-lg bg-white/80 p-3 border border-emerald-200 space-y-1 text-sm">
                <div className="flex justify-between text-slate-700">
                  <span>Total Bayar</span>
                  <span className="font-bold text-slate-900">{formatIDR(receipt.totalDue)}</span>
                </div>
                {receipt.cashReceived !== null && (
                  <>
                    <div className="flex justify-between text-slate-700">
                      <span>Uang Diterima</span>
                      <span className="font-semibold">{formatIDR(receipt.cashReceived)}</span>
                    </div>
                    <div className="flex justify-between border-t border-emerald-100 pt-1.5 items-baseline">
                      <span className="font-semibold text-emerald-900">Kembalian</span>
                      <span className="text-2xl font-extrabold text-emerald-700">
                        {formatIDR(receipt.changeAmount ?? 0)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {showWaPrompt && (
              <form
                onSubmit={handleSendWaPrompt}
                className="flex flex-col gap-2 rounded-lg border border-emerald-300 bg-white p-3 sm:flex-row sm:items-end"
              >
                <div className="flex-1 space-y-1">
                  <Label htmlFor="pos-wa-phone" className="text-xs">
                    Nomor WhatsApp Pembeli (Pelanggan Umum)
                  </Label>
                  <Input
                    id="pos-wa-phone"
                    type="tel"
                    placeholder="081234567890"
                    value={waPhoneInput}
                    onChange={(e) => setWaPhoneInput(e.target.value)}
                    autoFocus
                  />
                  {waPhoneError && (
                    <p className="text-xs text-rose-600">{waPhoneError}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button type="submit" size="sm" className="h-10">
                    Buka WhatsApp
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-10"
                    onClick={() => setShowWaPrompt(false)}
                  >
                    Batal
                  </Button>
                </div>
              </form>
            )}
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
              <p>
                Bayar: {PAYMENT_LABELS[receipt.sale.payment_method] ?? receipt.sale.payment_method}
              </p>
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
              {receipt.discountAmount > 0 && (
                <div className="flex justify-between">
                  <span>Diskon</span>
                  <span>-{formatIDR(receipt.discountAmount)}</span>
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
                <span>{formatIDR(receipt.totalDue)}</span>
              </div>
              {receipt.cashReceived !== null && (
                <>
                  <div className="flex justify-between pt-1">
                    <span>Tunai</span>
                    <span>{formatIDR(receipt.cashReceived)}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Kembalian</span>
                    <span>{formatIDR(receipt.changeAmount ?? 0)}</span>
                  </div>
                </>
              )}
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
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <Input
                ref={searchInputRef}
                aria-label="Cari produk atau kode barang"
                className="pl-9 bg-white h-11"
                placeholder="Cari nama produk atau scan barcode..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              className="h-11 px-3 shrink-0"
              aria-label="Scan barcode dengan kamera"
              title="Scan Barcode Kamera"
              onClick={() => setScannerOpen(true)}
            >
              <ScanBarcode className="h-5 w-5 text-emerald-500" aria-hidden="true" />
            </Button>
          </div>

          <BarcodeScannerModal
            open={scannerOpen}
            onClose={() => setScannerOpen(false)}
            onDetected={handleBarcodeDetected}
          />

          {/* Variant Picker Modal */}
          {variantPickerProduct && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
              onClick={() => setVariantPickerProduct(null)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`Pilih varian ${variantPickerProduct.name}`}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl animate-pop-in"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{variantPickerProduct.name}</h3>
                    <p className="text-xs text-slate-500">Pilih varian sebelum masuk keranjang</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVariantPickerProduct(null)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(variantPickerProduct);
                      setVariantPickerProduct(null);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm hover:border-emerald-400 cursor-pointer"
                  >
                    <span className="font-semibold text-slate-900">Standar</span>
                    <span className="font-bold text-emerald-700 tabular-nums">
                      {formatIDR(variantPickerProduct.sell_price)}
                    </span>
                  </button>
                  {(variantPickerProduct.variants ?? []).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      disabled={typeof v.stock === "number" && v.stock <= 0}
                      onClick={() => {
                        addToCart(variantPickerProduct, v);
                        setVariantPickerProduct(null);
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm hover:border-emerald-400 disabled:opacity-50 cursor-pointer"
                    >
                      <span className="font-semibold text-slate-900">
                        {v.name}
                        {typeof v.stock === "number" ? ` (Stok ${v.stock})` : ""}
                      </span>
                      <span className="font-bold text-emerald-700 tabular-nums">
                        {formatIDR(Number(variantPickerProduct.sell_price) + Number(v.price_diff || 0))}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Hold Orders Strip */}
          {holdOrders.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs">
              <span className="font-semibold text-amber-800">Order Tertahan:</span>
              {holdOrders.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => restoreHoldOrder(h.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  {h.label} ({h.cart.reduce((s, c) => s + c.quantity, 0)} item)
                </button>
              ))}
            </div>
          )}

          {/* Category Filter Chips */}
          {categories.length > 1 && (
            <div
              className="flex gap-2 overflow-x-auto pb-1"
              role="group"
              aria-label="Filter kategori produk"
            >
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                      active
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  {products.length === 0
                    ? "Belum ada produk di toko Anda. Tambahkan produk pertama agar bisa mulai berjualan."
                    : "Tidak ada produk yang cocok dengan filter pencarian."}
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
                    onClick={() => handleProductTap(product)}
                    className={`press-scale flex min-h-[120px] flex-col justify-between rounded-xl border bg-white p-3.5 text-left shadow-xs hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${
                      outOfStock
                        ? "border-rose-200"
                        : lowStock
                        ? "border-amber-300 hover:border-amber-400"
                        : "border-slate-200 hover:border-emerald-300"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-emerald-50 flex items-center justify-center">
                        {product.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-sm font-bold text-emerald-700">
                            {getProductInitials(product.name)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <p className="font-semibold text-sm text-slate-900 line-clamp-2">
                            {product.name}
                          </p>
                          {inCart && (
                            <Badge variant="default" className="shrink-0">
                              {inCart.quantity}x
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">{product.category}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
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

        {/* Cart & Checkout (Desktop Sticky / Mobile Bottom-Sheet) */}
        {mobileCartOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileCartOpen(false)}
          />
        )}
        <Card
          className={`h-fit lg:sticky lg:top-20 ${
            mobileCartOpen
              ? "animate-sheet-up fixed inset-x-0 bottom-14 z-50 max-h-[82vh] overflow-y-auto rounded-b-none rounded-t-[24px] shadow-2xl lg:relative lg:bottom-auto lg:rounded-[22px] lg:animate-none"
              : "hidden lg:block"
          }`}
        >
          <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              Keranjang Belanja
            </CardTitle>
            <div className="flex items-center gap-1">
              {cart.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={saveHoldOrder}
                  className="h-8 text-xs"
                >
                  Tahan
                </Button>
              )}
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                aria-label="Tutup keranjang"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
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
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {cart.map((item) => {
                    const lineKey = getCartLineKey(item);
                    const unitPrice = getCartUnitPrice(item);
                    const displayName = item.variant
                      ? `${item.product.name} (${item.variant.name})`
                      : item.product.name;
                    return (
                    <div
                      key={lineKey}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 p-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {displayName}
                        </p>
                        <p className="text-xs text-slate-600 tabular-nums">
                          {formatIDR(unitPrice)} × {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateQty(lineKey, -1)}
                          aria-label={`Kurangi jumlah ${displayName}`}
                          className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(lineKey, 1)}
                          aria-label={`Tambah jumlah ${displayName}`}
                          className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateQty(lineKey, -item.quantity)}
                          aria-label={`Hapus ${displayName} dari keranjang`}
                          className="flex h-9 w-9 items-center justify-center rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}

              <div className="space-y-3 border-t border-slate-200 pt-3">
                <div className="space-y-1">
                  <Label htmlFor="pos-customer">Pelanggan (Opsional)</Label>
                  <Select
                    id="pos-customer"
                    value={customerId}
                    onChange={(e) => {
                      setCustomerId(e.target.value);
                      setPointsToRedeem("0");
                    }}
                  >
                    <option value="">Pelanggan Umum</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.phone ? `(${c.phone})` : ""}
                      </option>
                    ))}
                  </Select>
                </div>

                {loyaltySettings.enabled && selectedCustomerObj && availablePoints > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-emerald-900">
                        Tukar Poin Loyalitas ({availablePoints} pts)
                      </span>
                      {pointsDiscount > 0 && (
                        <span className="font-bold text-emerald-700 tabular-nums">
                          -{formatIDR(pointsDiscount)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={availablePoints}
                        value={pointsToRedeem}
                        onChange={(e) => setPointsToRedeem(e.target.value)}
                        className="h-8 bg-white text-xs tabular-nums"
                        aria-label="Jumlah poin yang ditukar"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 shrink-0 text-[11px]"
                        onClick={() => setPointsToRedeem(String(availablePoints))}
                      >
                        Pakai Semua
                      </Button>
                    </div>
                  </div>
                )}

                {/* Payment Method */}
                <div className="space-y-1">
                  <Label htmlFor="pos-payment">Cara Bayar</Label>
                  <Select
                    id="pos-payment"
                    value={paymentMethod}
                    onChange={(e) => {
                      const next = e.target.value as PaymentMethod;
                      setPaymentMethod(next);
                      setError(null);
                    }}
                  >
                    <option value="cash">Tunai</option>
                    <option value="qris">QRIS</option>
                    <option value="transfer">Transfer</option>
                    <option value="debit">Kartu Debit</option>
                    <option value="credit">Kartu Kredit</option>
                  </Select>
                </div>

                {/* Discount: Rp or % */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="pos-discount">Potongan / Diskon</Label>
                    <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setDiscountType("fixed");
                          setDiscountValue("0");
                        }}
                        className={`rounded px-2 py-0.5 font-medium cursor-pointer ${
                          discountType === "fixed"
                            ? "bg-white text-emerald-700 shadow-xs"
                            : "text-slate-600"
                        }`}
                      >
                        Rp
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDiscountType("percent");
                          setDiscountValue("0");
                        }}
                        className={`rounded px-2 py-0.5 font-medium cursor-pointer ${
                          discountType === "percent"
                            ? "bg-white text-emerald-700 shadow-xs"
                            : "text-slate-600"
                        }`}
                      >
                        %
                      </button>
                    </div>
                  </div>
                  <Input
                    id="pos-discount"
                    type="number"
                    min={0}
                    max={discountType === "percent" ? 100 : subtotal}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                  />
                </div>

                {/* Totals */}
                <div className="space-y-1.5 border-t border-slate-200 pt-3 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span>{formatIDR(subtotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-rose-600">
                      <span>
                        Diskon{discountType === "percent" ? ` (${discountValue}%)` : ""}
                      </span>
                      <span>-{formatIDR(discountAmount)}</span>
                    </div>
                  )}
                  {taxEnabled && taxPercent > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>
                        {taxLabel} ({taxPercent}%)
                      </span>
                      <span>{formatIDR(taxAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-100">
                    <span>Total Bayar</span>
                    <span className="text-emerald-700">{formatIDR(totalDue)}</span>
                  </div>
                </div>

                {/* Cash Received & Change */}
                {isCash && cart.length > 0 && (
                  <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="space-y-1">
                      <Label htmlFor="pos-cash" className="flex items-center gap-1.5">
                        <Banknote className="h-3.5 w-3.5 text-emerald-600" />
                        Uang Diterima (Rp)
                      </Label>
                      <Input
                        id="pos-cash"
                        type="number"
                        min={0}
                        placeholder={String(totalDue)}
                        className="bg-white font-semibold"
                        value={cashReceivedInput}
                        onChange={(e) => {
                          setCashReceivedInput(e.target.value);
                          setError(null);
                        }}
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {quickCashOptions.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => {
                            setCashReceivedInput(String(opt.amount));
                            setError(null);
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-400 hover:text-emerald-700 cursor-pointer"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div
                      className={`rounded-lg px-3 py-2 flex items-baseline justify-between ${
                        cashReceivedInput === ""
                          ? "bg-white border border-slate-200"
                          : isCashShort
                          ? "bg-rose-50 border border-rose-200"
                          : "bg-emerald-50 border border-emerald-200"
                      }`}
                    >
                      <span
                        className={`text-xs font-semibold ${
                          isCashShort && cashReceivedInput !== ""
                            ? "text-rose-700"
                            : "text-emerald-900"
                        }`}
                      >
                        {cashReceivedInput !== "" && isCashShort ? "Kurang" : "Kembalian"}
                      </span>
                      <span
                        className={`text-xl font-extrabold ${
                          cashReceivedInput === ""
                            ? "text-slate-400"
                            : isCashShort
                            ? "text-rose-600"
                            : "text-emerald-700"
                        }`}
                      >
                        {cashReceivedInput === ""
                          ? "Rp0"
                          : isCashShort
                          ? formatIDR(cashShortfall)
                          : formatIDR(cashChange)}
                      </span>
                    </div>
                  </div>
                )}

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

              <Button
                type="submit"
                className="w-full h-12 text-base"
                size="lg"
                disabled={!canSubmit}
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Menyimpan..." : `Bayar ${formatIDR(totalDue)}`}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Mobile Sticky Cart Summary Bar */}
      {!mobileCartOpen && (
        <div className="fixed inset-x-3 bottom-[68px] z-30 lg:hidden print:hidden">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="btn-emerald-grad flex h-13 w-full items-center justify-between rounded-2xl px-4 text-sm shadow-xl cursor-pointer"
          >
            <span className="flex items-center gap-2 font-bold">
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              {cart.reduce((sum, it) => sum + it.quantity, 0)} Item
            </span>
            <span className="tabular-nums font-extrabold">
              {formatIDR(totalDue)} · Lihat
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
