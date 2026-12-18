"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { formatIDR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { Customer, PaymentMethod, Product, Sale } from "@/types/database";

interface PosTerminalProps {
  products: Product[];
  customers: Customer[];
}

interface CartItem {
  product: Product;
  quantity: number;
}

export function PosTerminal({ products: initialProducts, customers }: PosTerminalProps) {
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
  const [lastSale, setLastSale] = useState<Sale | null>(null);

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
  const total = Math.max(0, subtotal - discountNum);

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: customerId || null,
          payment_method: paymentMethod,
          discount: discountNum,
          notes,
          items: cart.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal memproses transaksi");
        return;
      }

      // Update local stock immediately
      setProducts((prev) =>
        prev.map((p) => {
          const sold = cart.find((c) => c.product.id === p.id);
          return sold ? { ...p, stock: p.stock - sold.quantity } : p;
        })
      );

      setLastSale(data.sale);
      setCart([]);
      setDiscount("0");
      setNotes("");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Kasir POS</h1>
        <p className="text-sm text-slate-500">
          Pilih produk untuk mencatat transaksi penjualan dan memotong stok secara atomik
        </p>
      </div>

      {lastSale && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-semibold text-emerald-900">
                Transaksi Berhasil — {lastSale.invoice_number}
              </p>
              <p className="text-sm text-emerald-700">
                Total: {formatIDR(lastSale.total)} · Metode: {lastSale.payment_method.toUpperCase()}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => setLastSale(null)}>
            Tutup Notifikasi
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Product Catalog */}
        <div className="space-y-4 lg:col-span-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-9 bg-white"
              placeholder="Cari produk atau SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {filteredProducts.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-slate-500">
                Tidak ada produk aktif ditemukan.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => {
                const inCart = cart.find((c) => c.product.id === product.id);
                const outOfStock = product.stock <= 0;
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => addToCart(product)}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-emerald-300 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-slate-900 line-clamp-2">
                          {product.name}
                        </p>
                        {inCart && (
                          <Badge variant="default">{inCart.quantity}x</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{product.category}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="font-bold text-emerald-700">
                        {formatIDR(product.sell_price)}
                      </span>
                      <Badge variant={outOfStock ? "destructive" : "secondary"}>
                        Stok: {product.stock}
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
              <ShoppingCart className="h-4 w-4 text-emerald-600" />
              Keranjang Belanja
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleCheckout} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              {cart.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  Klik produk di sebelah kiri untuk menambahkan ke keranjang.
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
                        <p className="text-xs text-slate-500">
                          {formatIDR(item.product.sell_price)} × {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, -1)}
                          className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, 1)}
                          className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateQty(item.product.id, -item.quantity)}
                          className="ml-1 rounded p-1 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
                    <Label htmlFor="pos-payment">Pembayaran</Label>
                    <Select
                      id="pos-payment"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    >
                      <option value="cash">Tunai</option>
                      <option value="qris">QRIS</option>
                      <option value="transfer">Transfer</option>
                      <option value="debit">Debit</option>
                      <option value="credit">Kredit</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="pos-discount">Diskon (Rp)</Label>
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
                  <span>Diskon</span>
                  <span>-{formatIDR(discountNum)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-slate-900">
                  <span>Total Bayar</span>
                  <span className="text-emerald-700">{formatIDR(total)}</span>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={cart.length === 0 || loading}
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Memproses..." : `Bayar ${formatIDR(total)}`}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
