"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Download, Edit2, Loader2, PackagePlus, Search, Trash2, Upload, X } from "lucide-react";
import { buildCsvContent } from "@/lib/csv";
import { formatIDR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_PAGE_SIZE, TablePagination } from "@/components/ui/table-pagination";
import type { Product } from "@/types/database";

interface ProductsManagerProps {
  initialProducts: Product[];
  canEdit: boolean;
}

const emptyForm = {
  sku: "",
  name: "",
  category: "Umum",
  unit: "pcs",
  cost_price: "0",
  sell_price: "0",
  stock: "0",
  min_stock: "5",
};

export function ProductsManager({ initialProducts, canEdit }: ProductsManagerProps) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handleExportCsv() {
    const rows = [
      ["name", "sku", "category", "unit", "cost_price", "sell_price", "stock", "min_stock"],
      ...products.map((p) => [
        p.name,
        p.sku,
        p.category,
        p.unit,
        p.cost_price,
        p.sell_price,
        p.stock,
        p.min_stock,
      ]),
    ];
    const csv = buildCsvContent(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "produk-usaha-pintar.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportMsg(null);
    setError(null);
    setImporting(true);
    try {
      const text = await file.text();
      const res = await fetch("/api/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal mengimpor file CSV.");
        return;
      }
      if (Array.isArray(data.products)) {
        setProducts((prev) => [...data.products, ...prev]);
      }
      setImportMsg(
        `Berhasil menambahkan ${data.imported} produk${data.skipped ? ` (${data.skipped} baris dilewati)` : ""}.`
      );
      router.refresh();
    } catch {
      setError("Gagal membaca file CSV.");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / DEFAULT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = filtered.slice(
    (safePage - 1) * DEFAULT_PAGE_SIZE,
    safePage * DEFAULT_PAGE_SIZE
  );

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setShowForm(true);
  }

  function openEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      unit: product.unit,
      cost_price: String(product.cost_price),
      sell_price: String(product.sell_price),
      stock: String(product.stock),
      min_stock: String(product.min_stock),
    });
    setError(null);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload = {
        sku: form.sku,
        name: form.name,
        category: form.category,
        unit: form.unit,
        cost_price: Number(form.cost_price),
        sell_price: Number(form.sell_price),
        stock: Number(form.stock),
        min_stock: Number(form.min_stock),
      };

      const url = editingId ? `/api/products/${editingId}` : "/api/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal menyimpan produk");
        return;
      }

      if (editingId) {
        setProducts((prev) => prev.map((p) => (p.id === editingId ? data.product : p)));
      } else {
        setProducts((prev) => [data.product, ...prev]);
      }

      setShowForm(false);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Hapus produk "${name}"?`)) return;
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error ?? "Gagal menghapus produk");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Daftar Produk</h1>
          <p className="text-sm text-slate-600">
            Atur barang jualan, harga modal, harga jual, dan batas pengingat stok menipis.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleExportCsv} disabled={products.length === 0}>
            <Download className="h-4 w-4" />
            Unduh CSV
          </Button>
          {canEdit && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleImportCsv}
              />
              <Button
                variant="outline"
                disabled={importing}
                onClick={() => fileInputRef.current?.click()}
              >
                {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Impor CSV
              </Button>
              <Button onClick={openCreate}>
                <PackagePlus className="h-4 w-4" />
                Tambah Produk
              </Button>
            </>
          )}
        </div>
      </div>

      {importMsg && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {importMsg}
        </div>
      )}

      {showForm && canEdit && (
        <Card className="border-emerald-200">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{editingId ? "Edit Produk" : "Tambah Produk Baru"}</CardTitle>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {error && (
                <div className="sm:col-span-2 lg:col-span-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-name">Nama Produk *</Label>
                <Input
                  id="p-name"
                  required
                  placeholder="Contoh: Kopi Susu Aren 250ml"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-sku">SKU / Kode</Label>
                <Input
                  id="p-sku"
                  placeholder="KSA-250"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-cat">Kategori *</Label>
                <Input
                  id="p-cat"
                  required
                  placeholder="Minuman"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-cost">Harga Modal (Rp) *</Label>
                <Input
                  id="p-cost"
                  type="number"
                  min={0}
                  required
                  value={form.cost_price}
                  onChange={(e) => setForm({ ...form, cost_price: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-sell">Harga Jual (Rp) *</Label>
                <Input
                  id="p-sell"
                  type="number"
                  min={0}
                  required
                  value={form.sell_price}
                  onChange={(e) => setForm({ ...form, sell_price: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-unit">Satuan *</Label>
                <Input
                  id="p-unit"
                  required
                  placeholder="pcs / botol / kg"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                />
              </div>

              {!editingId ? (
                <div className="space-y-1.5">
                  <Label htmlFor="p-stock">Stok Awal *</Label>
                  <Input
                    id="p-stock"
                    type="number"
                    min={0}
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="p-min">Stok Minimum *</Label>
                  <Input
                    id="p-min"
                    type="number"
                    min={0}
                    required
                    value={form.min_stock}
                    onChange={(e) => setForm({ ...form, min_stock: e.target.value })}
                  />
                </div>
              )}

              {!editingId && (
                <div className="space-y-1.5">
                  <Label htmlFor="p-min-new">Stok Minimum *</Label>
                  <Input
                    id="p-min-new"
                    type="number"
                    min={0}
                    required
                    value={form.min_stock}
                    onChange={(e) => setForm({ ...form, min_stock: e.target.value })}
                  />
                </div>
              )}

              <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Batal
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingId ? "Simpan Perubahan" : "Simpan Produk"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Cari nama produk, SKU, atau kategori..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {products.length === 0
                ? "Belum ada produk. Tambahkan produk pertama Anda."
                : "Tidak ada produk yang cocok dengan pencarian."}
            </p>
          ) : (
            <>
              <div className="max-h-[65vh] overflow-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="sticky-thead">
                    <tr className="text-xs text-slate-600">
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Produk</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Kategori</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Modal</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Harga Jual</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Margin</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Stok</th>
                      {canEdit && <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedProducts.map((p) => {
                    const margin =
                      p.sell_price > 0
                        ? ((p.sell_price - p.cost_price) / p.sell_price) * 100
                        : 0;
                    return (
                      <tr key={p.id}>
                        <td className="px-3 py-3">
                          <p className="font-medium text-slate-900">{p.name}</p>
                          {p.sku && <p className="font-mono text-xs text-slate-400">{p.sku}</p>}
                        </td>
                        <td className="px-3 py-3">
                          <Badge variant="secondary">{p.category}</Badge>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right text-slate-600">{formatIDR(p.cost_price)}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-slate-900">
                          {formatIDR(p.sell_price)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right text-emerald-700 font-medium">
                          {margin.toFixed(1)}%
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right">
                          <Badge
                            variant={
                              p.stock <= 0
                                ? "destructive"
                                : p.stock <= p.min_stock
                                ? "warning"
                                : "default"
                            }
                          >
                            {p.stock <= p.min_stock && (
                              <AlertTriangle className="mr-1 h-3 w-3" aria-hidden="true" />
                            )}
                            {p.stock <= 0
                              ? `0 ${p.unit} (Habis)`
                              : p.stock <= p.min_stock
                              ? `${p.stock} ${p.unit} (Menipis)`
                              : `${p.stock} ${p.unit}`}
                          </Badge>
                        </td>
                        {canEdit && (
                          <td className="px-3 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEdit(p)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                title="Edit produk"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(p.id, p.name)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                title="Hapus produk"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
              <TablePagination
                totalItems={filtered.length}
                currentPage={safePage}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
