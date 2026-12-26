"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, ClipboardList, Loader2, Save, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFeedback } from "@/components/ui/feedback-provider";
import { Input } from "@/components/ui/input";
import type { Product } from "@/types/database";

interface StockOpnameClientProps {
  initialProducts: Product[];
}

export function StockOpnameClient({ initialProducts }: StockOpnameClientProps) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [countedMap, setCountedMap] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const p of initialProducts) {
      map[p.id] = String(p.stock);
    }
    return map;
  });
  const [note, setNote] = useState("Stok opname massal");
  const [saving, setSaving] = useState(false);

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || (p.sku ?? "").toLowerCase().includes(q);
  });

  const changedItems = products
    .map((p) => {
      const raw = countedMap[p.id];
      const next = raw === "" || raw === undefined ? p.stock : Math.max(0, Math.floor(Number(raw)));
      return { product: p, nextStock: Number.isFinite(next) ? next : p.stock, diff: (Number.isFinite(next) ? next : p.stock) - p.stock };
    })
    .filter((item) => item.diff !== 0);

  async function handleSaveAll() {
    if (changedItems.length === 0) {
      toast.info("Tidak ada perubahan stok untuk disimpan.");
      return;
    }
    setSaving(true);
    let okCount = 0;
    let failCount = 0;
    const updatedMap = new Map<string, Product>();

    for (const item of changedItems) {
      try {
        const res = await fetch("/api/stock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            product_id: item.product.id,
            type: "adjustment",
            quantity: item.nextStock,
            note: note.trim() || "Stok opname massal",
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.product) {
          okCount += 1;
          updatedMap.set(item.product.id, data.product);
        } else {
          failCount += 1;
        }
      } catch {
        failCount += 1;
      }
    }

    if (updatedMap.size > 0) {
      setProducts((prev) => prev.map((p) => updatedMap.get(p.id) ?? p));
    }

    setSaving(false);
    if (failCount === 0) {
      toast.success(`${okCount} produk berhasil disesuaikan.`);
    } else {
      toast.error(`${okCount} berhasil, ${failCount} gagal disesuaikan.`);
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Link
            href="/stock"
            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            aria-label="Kembali ke stok barang"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
              <ClipboardList className="h-6 w-6 text-emerald-500" />
              Stok Opname Massal
            </h1>
            <p className="text-sm text-slate-600">
              Masukkan hasil hitung fisik beberapa produk sekaligus, lalu simpan dalam satu klik.
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={handleSaveAll}
          disabled={saving || changedItems.length === 0}
          className="shrink-0"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Simpan {changedItems.length > 0 ? `${changedItems.length} Perubahan` : "Opname"}
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Daftar Hitung Fisik</CardTitle>
            <CardDescription>
              {changedItems.length > 0
                ? `${changedItems.length} produk memiliki selisih dari stok sistem.`
                : "Semua angka masih sama dengan stok sistem."}
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              placeholder="Catatan opname..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="sm:w-52"
            />
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                className="pl-9 sm:w-56"
                placeholder="Cari produk..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="max-h-[65vh] overflow-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[580px] text-left text-sm">
              <thead className="sticky-thead">
                <tr className="text-xs text-slate-600">
                  <th className="px-3 py-2.5 font-medium">Produk</th>
                  <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Stok Sistem</th>
                  <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Stok Fisik</th>
                  <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Selisih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const raw = countedMap[p.id] ?? String(p.stock);
                  const num = raw === "" ? p.stock : Math.max(0, Math.floor(Number(raw)));
                  const diff = (Number.isFinite(num) ? num : p.stock) - p.stock;
                  return (
                    <tr key={p.id} className={diff !== 0 ? "bg-amber-50/40" : ""}>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-slate-900">{p.name}</p>
                        {p.sku && <p className="font-mono text-[11px] text-slate-400">{p.sku}</p>}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-600 whitespace-nowrap">
                        {p.stock} {p.unit}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <Input
                          type="number"
                          min={0}
                          value={raw}
                          onChange={(e) =>
                            setCountedMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          className="ml-auto h-9 w-24 text-right tabular-nums"
                          aria-label={`Stok fisik ${p.name}`}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap">
                        {diff === 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Sesuai
                          </span>
                        ) : (
                          <span className={diff > 0 ? "text-emerald-700" : "text-rose-600"}>
                            {diff > 0 ? `+${diff}` : diff} {p.unit}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
