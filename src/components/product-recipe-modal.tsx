"use client";

import { useEffect, useState } from "react";
import { ChefHat, Loader2, Plus, Trash2, X } from "lucide-react";
import { formatIDR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Product } from "@/types/database";

interface RecipeRow {
  ingredient_id: string;
  quantity: string;
}

interface ProductRecipeModalProps {
  product: Product | null;
  allProducts: Product[];
  onClose: () => void;
  onSaved: (productId: string, newCostPrice: number) => void;
}

export function ProductRecipeModal({
  product,
  allProducts,
  onClose,
  onSaved,
}: ProductRecipeModalProps) {
  const [rows, setRows] = useState<RecipeRow[]>([]);
  const [loadedForId, setLoadedForId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loading = Boolean(product && loadedForId !== product.id);

  const ingredientOptions = allProducts.filter(
    (p) => p.id !== product?.id && (p.product_type === "ingredient" || p.id !== product?.id)
  );

  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    fetch(`/api/products/${product.id}/recipe`)
      .then((res) => res.json().then((d) => ({ ok: res.ok, d })))
      .then(({ ok, d }) => {
        if (cancelled) return;
        if (!ok) {
          setError(d.error ?? "Gagal memuat resep produk.");
          setRows([]);
          setLoadedForId(product.id);
          return;
        }
        const items = Array.isArray(d.items) ? d.items : [];
        setError(null);
        setRows(
          items.map((it: { ingredient_id: string; quantity: number }) => ({
            ingredient_id: it.ingredient_id,
            quantity: String(it.quantity),
          }))
        );
        setLoadedForId(product.id);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Koneksi terganggu saat memuat resep.");
          setLoadedForId(product.id);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [product]);

  if (!product) return null;

  const estimatedHpp = rows.reduce((sum, r) => {
    const ing = allProducts.find((p) => p.id === r.ingredient_id);
    const qty = Number(r.quantity) || 0;
    return sum + Number(ing?.cost_price ?? 0) * qty;
  }, 0);

  function addRow() {
    const firstIng = ingredientOptions.find((p) => p.product_type === "ingredient") ?? ingredientOptions[0];
    if (!firstIng) return;
    setRows((prev) => [...prev, { ingredient_id: firstIng.id, quantity: "1" }]);
  }

  function updateRow(idx: number, patch: Partial<RecipeRow>) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  function removeRow(idx: number) {
    setRows((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSave() {
    if (!product) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        items: rows
          .filter((r) => r.ingredient_id && Number(r.quantity) > 0)
          .map((r) => ({ ingredient_id: r.ingredient_id, quantity: Number(r.quantity) })),
      };
      const res = await fetch(`/api/products/${product.id}/recipe`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Gagal menyimpan resep.");
        return;
      }
      onSaved(product.id, Number(data.estimated_cost ?? estimatedHpp));
      onClose();
    } catch {
      setError("Koneksi terganggu saat menyimpan resep.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Resep ${product.name}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <ChefHat className="h-5 w-5 text-emerald-600" />
              Resep / Bahan Baku (BOM)
            </h2>
            <p className="text-xs text-slate-500">
              {product.name} — stok bahan otomatis berkurang saat terjual di Kasir.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup resep"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-8 text-center text-sm text-slate-500">
            <Loader2 className="mx-auto h-5 w-5 animate-spin text-emerald-600" />
            <p className="mt-2">Memuat resep...</p>
          </div>
        ) : (
          <div className="space-y-3">
            {rows.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-500">
                Belum ada bahan dalam resep ini. Klik &quot;Tambah Bahan&quot; untuk mulai.
              </p>
            ) : (
              rows.map((row, idx) => {
                const selectedIng = allProducts.find((p) => p.id === row.ingredient_id);
                return (
                  <div key={idx} className="grid grid-cols-12 items-end gap-2">
                    <div className="col-span-7 space-y-1">
                      <Label className="text-xs">Bahan Baku</Label>
                      <select
                        value={row.ingredient_id}
                        onChange={(e) => updateRow(idx, { ingredient_id: e.target.value })}
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
                      >
                        {ingredientOptions.map((ing) => (
                          <option key={ing.id} value={ing.id}>
                            {ing.name} ({ing.unit}){ing.product_type === "ingredient" ? " [Bahan]" : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-3 space-y-1">
                      <Label className="text-xs">Qty ({selectedIng?.unit ?? "pcs"})</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={row.quantity}
                        onChange={(e) => updateRow(idx, { quantity: e.target.value })}
                      />
                    </div>
                    <div className="col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Hapus bahan"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}

            <Button type="button" variant="outline" size="sm" onClick={addRow} disabled={ingredientOptions.length === 0}>
              <Plus className="h-4 w-4" />
              Tambah Bahan
            </Button>

            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm">
              <span className="font-medium text-emerald-900">Estimasi HPP dari Resep</span>
              <span className="font-bold text-emerald-800 tabular-nums">{formatIDR(estimatedHpp)}</span>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="button" onClick={handleSave} disabled={saving || loading}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Simpan Resep & Perbarui HPP
          </Button>
        </div>
      </div>
    </div>
  );
}
