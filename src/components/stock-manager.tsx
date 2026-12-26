"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowDownCircle, ArrowUpCircle, ClipboardList, Loader2, RefreshCw } from "lucide-react";
import { formatDateTimeID } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { DEFAULT_PAGE_SIZE, TablePagination } from "@/components/ui/table-pagination";
import type { Product, StockMovement } from "@/types/database";

interface StockManagerProps {
  initialProducts: Product[];
  initialMovements: StockMovement[];
  canAdjust: boolean;
}

const TYPE_LABELS: Record<StockMovement["type"], string> = {
  in: "Stok Masuk",
  out: "Stok Keluar",
  adjustment: "Penyesuaian",
  sale: "Penjualan",
};

export function StockManager({
  initialProducts,
  initialMovements,
  canAdjust,
}: StockManagerProps) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [productId, setProductId] = useState(initialProducts[0]?.id ?? "");
  const [type, setType] = useState<"in" | "out" | "adjustment">("in");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(initialMovements.length / DEFAULT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedMovements = initialMovements.slice(
    (safePage - 1) * DEFAULT_PAGE_SIZE,
    safePage * DEFAULT_PAGE_SIZE
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          type,
          quantity: Number(quantity),
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal memperbarui stok");
        return;
      }

      setProducts((prev) =>
        prev.map((p) => (p.id === data.product.id ? data.product : p))
      );
      setSuccess(`Stok "${data.product.name}" berhasil diperbarui menjadi ${data.product.stock} ${data.product.unit}.`);
      setNote("");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Stok Barang</h1>
          <p className="text-sm text-slate-600">
            Catat barang masuk, rusak, atau hasil hitung ulang agar stok selalu sesuai kenyataan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAdjust && products.length > 0 && (
            <Link
              href="/stock/opname"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ClipboardList className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Opname Massal
            </Link>
          )}
          {canAdjust && products.length > 0 && (
            <a
              href="#stock-adjust-form"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 lg:hidden"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Sesuaikan Stok
            </a>
          )}
        </div>
      </div>

      <div className={canAdjust && products.length > 0 ? "grid gap-6 lg:grid-cols-12 lg:items-start" : ""}>
      {canAdjust && products.length > 0 && (
        <Card id="stock-adjust-form" className="scroll-mt-20 lg:col-span-4 lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle>Penyesuaian Stok Produk</CardTitle>
            <CardDescription>
              Gunakan Stok Masuk untuk pembelian supplier, Stok Keluar untuk barang rusak/hilang, atau Penyesuaian untuk stok opname.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </div>
              )}
              {success && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  {success}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="s-prod">Produk</Label>
                <Select
                  id="s-prod"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stok: {p.stock} {p.unit})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="s-type">Tipe</Label>
                <Select
                  id="s-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as "in" | "out" | "adjustment")}
                >
                  <option value="in">Stok Masuk (+)</option>
                  <option value="out">Stok Keluar (-)</option>
                  <option value="adjustment">Opname (Set Total)</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="s-qty">
                  {type === "adjustment" ? "Stok Akhir" : "Jumlah"}
                </Label>
                <Input
                  id="s-qty"
                  type="number"
                  min={type === "adjustment" ? 0 : 1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="s-note">Catatan</Label>
                <Input
                  id="s-note"
                  placeholder="Restok supplier / Opname"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : type === "in" ? (
                    <ArrowUpCircle className="h-4 w-4" />
                  ) : type === "out" ? (
                    <ArrowDownCircle className="h-4 w-4" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  Simpan Pergerakan Stok
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className={canAdjust && products.length > 0 ? "lg:col-span-8 min-w-0" : "min-w-0"}>
        <CardHeader>
          <CardTitle>Riwayat Pergerakan Stok</CardTitle>
          <CardDescription>100 aktivitas keluar-masuk stok terbaru</CardDescription>
        </CardHeader>
        <CardContent>
          {initialMovements.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Belum ada riwayat pergerakan stok.
            </p>
          ) : (
            <>
              <div className="max-h-[65vh] overflow-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="sticky-thead">
                    <tr className="text-xs text-slate-600">
                      <th className="whitespace-nowrap px-3 py-2.5 font-medium">Waktu</th>
                      <th className="whitespace-nowrap px-3 py-2.5 font-medium">Produk</th>
                      <th className="whitespace-nowrap px-3 py-2.5 font-medium">Tipe</th>
                      <th className="whitespace-nowrap px-3 py-2.5 font-medium text-right">Perubahan</th>
                      <th className="whitespace-nowrap px-3 py-2.5 font-medium text-right">Stok Akhir</th>
                      <th className="min-w-[200px] px-3 py-2.5 font-medium">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedMovements.map((m) => (
                    <tr key={m.id}>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500">
                        {formatDateTimeID(m.created_at)}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-900">
                        {m.products?.name ?? "Produk terhapus"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <Badge
                          variant={
                            m.type === "in"
                              ? "default"
                              : m.type === "sale"
                              ? "info"
                              : m.type === "out"
                              ? "destructive"
                              : "warning"
                          }
                        >
                          {TYPE_LABELS[m.type]}
                        </Badge>
                      </td>
                      <td
                        className={`whitespace-nowrap px-3 py-3 text-right font-semibold ${
                          m.quantity >= 0 ? "text-emerald-700" : "text-rose-600"
                        }`}
                      >
                        {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-medium text-slate-900">
                        {m.new_stock} {m.products?.unit ?? ""}
                      </td>
                      <td className="min-w-[200px] px-3 py-3 text-slate-600 break-words">
                        {m.note || "-"}
                      </td>
                    </tr>
                  ))}
                  </tbody>
                </table>
              </div>
              <TablePagination
                totalItems={initialMovements.length}
                currentPage={safePage}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
