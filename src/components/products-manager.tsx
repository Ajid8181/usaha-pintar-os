"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ChefHat, Download, Edit2, ImagePlus, Loader2, PackagePlus, Plus, Printer, Search, Trash2, Upload, X } from "lucide-react";
import { buildCsvContent } from "@/lib/csv";
import { formatIDR } from "@/lib/utils";
import { ProductRecipeModal } from "@/components/product-recipe-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFeedback } from "@/components/ui/feedback-provider";
import { DEFAULT_PAGE_SIZE, TablePagination } from "@/components/ui/table-pagination";
import type { Product, ProductType, ProductVariant } from "@/types/database";

interface ProductsManagerProps {
  initialProducts: Product[];
  canEdit: boolean;
  businessId: string;
}

const UNIT_PRESETS = ["pcs", "kg", "liter", "porsi", "cup", "gram", "ml", "botol", "box"];

const emptyForm = {
  sku: "",
  barcode: "",
  name: "",
  category: "Umum",
  unit: "pcs",
  product_type: "sellable" as ProductType,
  cost_price: "0",
  sell_price: "0",
  wholesale_price: "",
  wholesale_min_qty: "10",
  stock: "0",
  min_stock: "5",
  image_url: null as string | null,
  variants: [] as ProductVariant[],
};

export function ProductsManager({ initialProducts, canEdit, businessId }: ProductsManagerProps) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [recipeProduct, setRecipeProduct] = useState<Product | null>(null);
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);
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
      barcode: product.barcode ?? "",
      name: product.name,
      category: product.category,
      unit: product.unit,
      product_type: product.product_type ?? "sellable",
      cost_price: String(product.cost_price),
      sell_price: String(product.sell_price),
      wholesale_price: product.wholesale_price != null ? String(product.wholesale_price) : "",
      wholesale_min_qty: String(product.wholesale_min_qty ?? 10),
      stock: String(product.stock),
      min_stock: String(product.min_stock),
      image_url: product.image_url ?? null,
      variants: Array.isArray(product.variants) ? product.variants : [],
    });
    setError(null);
    setShowForm(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("kind", "product");
      fd.append("businessId", businessId);
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        setError(data.error ?? "Gagal mengunggah foto produk.");
        return;
      }
      setForm((prev) => ({ ...prev, image_url: data.url }));
    } catch {
      setError("Koneksi terganggu saat mengunggah foto.");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  function addVariant() {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { id: `var-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: "", price_diff: 0, stock: null },
      ],
    }));
  }

  function updateVariant(idx: number, patch: Partial<ProductVariant>) {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    }));
  }

  function removeVariant(idx: number) {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload = {
        sku: form.sku,
        barcode: form.barcode,
        name: form.name,
        category: form.category,
        unit: form.unit,
        product_type: form.product_type,
        cost_price: Number(form.cost_price),
        sell_price: Number(form.sell_price),
        wholesale_price: form.wholesale_price ? Number(form.wholesale_price) : null,
        wholesale_min_qty: Number(form.wholesale_min_qty) || 1,
        stock: Number(form.stock),
        min_stock: Number(form.min_stock),
        image_url: form.image_url,
        variants: form.variants.filter((v) => v.name.trim().length > 0),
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
    const ok = await confirm({
      title: `Hapus produk "${name}"?`,
      description: "Produk yang dihapus tidak dapat muncul di Kasir lagi.",
      confirmLabel: "Ya, Hapus",
      destructive: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      toast.success(`Produk "${name}" berhasil dihapus.`);
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Gagal menghapus produk.");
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
                  list="unit-presets"
                  required
                  placeholder="pcs / kg / liter / cup"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                />
                <datalist id="unit-presets">
                  {UNIT_PRESETS.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-type">Tipe Produk</Label>
                <select
                  id="p-type"
                  value={form.product_type}
                  onChange={(e) => setForm({ ...form, product_type: e.target.value as ProductType })}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
                >
                  <option value="sellable">Produk Jualan (tampil di Kasir)</option>
                  <option value="ingredient">Bahan Baku (disembunyikan di Kasir)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-barcode">Barcode</Label>
                <Input
                  id="p-barcode"
                  placeholder="8991234567890"
                  value={form.barcode}
                  onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-wholesale">Harga Grosir (opsional)</Label>
                <Input
                  id="p-wholesale"
                  type="number"
                  min={0}
                  placeholder="Kosongkan jika tidak ada"
                  value={form.wholesale_price}
                  onChange={(e) => setForm({ ...form, wholesale_price: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-wmin">Min. Qty Grosir</Label>
                <Input
                  id="p-wmin"
                  type="number"
                  min={1}
                  value={form.wholesale_min_qty}
                  onChange={(e) => setForm({ ...form, wholesale_min_qty: e.target.value })}
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                {form.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.image_url}
                    alt="Foto produk"
                    className="h-12 w-12 rounded-lg object-cover border border-slate-200"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed border-slate-300 text-slate-400">
                    <ImagePlus className="h-5 w-5" />
                  </div>
                )}
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  {uploadingImage ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5 text-emerald-600" />}
                  {form.image_url ? "Ganti Foto Produk" : "Upload Foto Produk"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                  />
                </label>
                {form.image_url && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, image_url: null })}
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Hapus foto
                  </button>
                )}
              </div>

              {/* Variants Section */}
              <div className="sm:col-span-2 lg:col-span-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">Varian Produk (Opsional — mis. S / M / L)</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addVariant}>
                    <Plus className="h-3.5 w-3.5" />
                    Tambah Varian
                  </Button>
                </div>
                {form.variants.map((v, idx) => (
                  <div key={v.id} className="grid grid-cols-12 items-center gap-2">
                    <Input
                      className="col-span-5"
                      placeholder="Nama varian (mis. Large)"
                      value={v.name}
                      onChange={(e) => updateVariant(idx, { name: e.target.value })}
                    />
                    <Input
                      className="col-span-3"
                      type="number"
                      placeholder="Selisih harga"
                      value={v.price_diff}
                      onChange={(e) => updateVariant(idx, { price_diff: Number(e.target.value) || 0 })}
                    />
                    <Input
                      className="col-span-3"
                      type="number"
                      min={0}
                      placeholder="Stok (opsional)"
                      value={v.stock ?? ""}
                      onChange={(e) =>
                        updateVariant(idx, {
                          stock: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                    />
                    <button
                      type="button"
                      onClick={() => removeVariant(idx)}
                      className="col-span-1 flex h-9 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600"
                      aria-label="Hapus varian"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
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
              {/* Mobile card list */}
              <div className="space-y-2.5 sm:hidden">
                {paginatedProducts.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2"
                  >
                    <div className="flex items-start gap-2.5">
                      {p.image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="h-11 w-11 shrink-0 rounded-lg object-cover border border-slate-200"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">{p.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {p.category}{p.product_type === "ingredient" ? " · Bahan Baku" : ""}
                        </p>
                        <p className="mt-0.5 text-sm font-bold text-emerald-700 tabular-nums">
                          {formatIDR(p.sell_price)}
                        </p>
                      </div>
                      <Badge
                        className="shrink-0"
                        variant={
                          p.stock <= 0 ? "destructive" : p.stock <= p.min_stock ? "warning" : "default"
                        }
                      >
                        {p.stock <= 0 ? "Habis" : `${p.stock} ${p.unit}`}
                      </Badge>
                    </div>
                    {canEdit && (
                      <div className="flex items-center justify-end gap-1 border-t border-slate-200/70 pt-2">
                        {p.product_type !== "ingredient" && (
                          <button
                            type="button"
                            onClick={() => setRecipeProduct(p)}
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                            aria-label="Atur resep"
                          >
                            <ChefHat className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setBarcodeProduct(p)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
                          aria-label="Cetak label barcode"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
                          aria-label="Edit produk"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id, p.name)}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          aria-label="Hapus produk"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden max-h-[65vh] overflow-auto rounded-lg border border-slate-200 sm:block">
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
                          <div className="flex items-center gap-2.5">
                            {p.image_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={p.image_url}
                                alt={p.name}
                                className="h-9 w-9 shrink-0 rounded-lg object-cover border border-slate-200"
                              />
                            ) : null}
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 flex items-center gap-1.5 flex-wrap">
                                <span>{p.name}</span>
                                {p.product_type === "ingredient" && (
                                  <Badge variant="info">Bahan Baku</Badge>
                                )}
                              </p>
                              <p className="font-mono text-[11px] text-slate-400">
                                {p.barcode || p.sku || ""}
                              </p>
                            </div>
                          </div>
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
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {p.product_type !== "ingredient" && (
                                <button
                                  type="button"
                                  onClick={() => setRecipeProduct(p)}
                                  className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                                  title="Atur resep / bahan baku (BOM)"
                                  aria-label="Atur resep"
                                >
                                  <ChefHat className="h-4 w-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setBarcodeProduct(p)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                                title="Cetak label barcode"
                                aria-label="Cetak label barcode"
                              >
                                <Printer className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEdit(p)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                                title="Edit produk"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(p.id, p.name)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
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

      <ProductRecipeModal
        product={recipeProduct}
        allProducts={products}
        onClose={() => setRecipeProduct(null)}
        onSaved={(pid, newCost) => {
          setProducts((prev) =>
            prev.map((p) => (p.id === pid ? { ...p, cost_price: newCost } : p))
          );
          router.refresh();
        }}
      />

      {barcodeProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs print:bg-white print:p-0"
          onClick={() => setBarcodeProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cetak label barcode"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-2xl print:border-0 print:shadow-none"
          >
            <p className="text-sm font-bold text-slate-900">{barcodeProduct.name}</p>
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4">
              <div className="mx-auto flex h-14 max-w-[200px] items-stretch justify-center gap-[2px]" aria-hidden="true">
                {(barcodeProduct.barcode || barcodeProduct.sku || barcodeProduct.id.slice(0, 8))
                  .split("")
                  .map((ch, i) => (
                    <span
                      key={i}
                      className="bg-black"
                      style={{ width: `${(ch.charCodeAt(0) % 3) + 1.5}px` }}
                    />
                  ))}
              </div>
              <p className="mt-2 font-mono text-xs tracking-widest text-slate-900">
                {barcodeProduct.barcode || barcodeProduct.sku || barcodeProduct.id.slice(0, 8).toUpperCase()}
              </p>
              <p className="mt-1 text-base font-extrabold text-slate-900 tabular-nums">
                {formatIDR(barcodeProduct.sell_price)}
              </p>
            </div>
            <div className="flex justify-center gap-2 print:hidden">
              <Button variant="outline" onClick={() => setBarcodeProduct(null)}>
                Tutup
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Cetak Label
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
