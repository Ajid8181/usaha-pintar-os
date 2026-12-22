"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { isInventoryPurchaseExpense } from "@/lib/finance";
import { formatDateID, formatIDR, toISODateString } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { DEFAULT_PAGE_SIZE, TablePagination } from "@/components/ui/table-pagination";
import type { Expense, PaymentMethod } from "@/types/database";

interface ExpensesManagerProps {
  initialExpenses: Expense[];
  canManage: boolean;
}

const EXPENSE_CATEGORIES = [
  "Bahan Baku & Stok",
  "Sewa Tempat",
  "Listrik, Air & Internet",
  "Gaji & Upah",
  "Operasional & Kemasan",
  "Pemasaran & Iklan",
  "Transportasi & Pengiriman",
  "Lainnya",
];

export function ExpensesManager({ initialExpenses, canManage }: ExpensesManagerProps) {
  const router = useRouter();
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [page, setPage] = useState(1);
  const [expenseType, setExpenseType] = useState<"operating" | "inventory">("inventory");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [expenseDate, setExpenseDate] = useState(toISODateString());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const operatingTotal = expenses
    .filter((e) => !isInventoryPurchaseExpense(e))
    .reduce((sum, e) => sum + Number(e.amount), 0);
  const inventoryTotal = expenses
    .filter((e) => isInventoryPurchaseExpense(e))
    .reduce((sum, e) => sum + Number(e.amount), 0);

  const totalPages = Math.max(1, Math.ceil(expenses.length / DEFAULT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedExpenses = expenses.slice(
    (safePage - 1) * DEFAULT_PAGE_SIZE,
    safePage * DEFAULT_PAGE_SIZE
  );

  function handleCategoryChange(nextCategory: string) {
    setCategory(nextCategory);
    if (nextCategory === "Bahan Baku & Stok") {
      setExpenseType("inventory");
    } else {
      setExpenseType("operating");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const isInv = expenseType === "inventory";
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          description,
          amount: Number(amount),
          payment_method: paymentMethod,
          expense_date: expenseDate,
          is_inventory_purchase: isInv,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal mencatat pengeluaran");
        return;
      }

      setExpenses((prev) => [
        { ...data.expense, is_inventory_purchase: data.expense.is_inventory_purchase ?? isInv },
        ...prev,
      ]);
      setDescription("");
      setAmount("");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus catatan pengeluaran ini?")) return;
    const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" });
    if (res.ok) {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Pengeluaran Bisnis</h1>
          <p className="text-sm text-slate-600">
            Pisahkan beban operasional dan pembelian stok agar untung bersih tidak terhitung dua kali.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-right">
            <p className="text-xs text-slate-500">Beban Operasional</p>
            <p className="text-base font-bold text-rose-600">{formatIDR(operatingTotal)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-right">
            <p className="text-xs text-slate-500">Pembelian Stok (Arus Kas)</p>
            <p className="text-base font-bold text-slate-800">{formatIDR(inventoryTotal)}</p>
          </div>
        </div>
      </div>

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>Catat Pengeluaran Baru</CardTitle>
            <CardDescription>
              Pilih jenis pengeluaran dengan tepat agar laporan untung bersih tetap akurat.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
                >
                  {error}
                </div>
              )}

              {/* Clear Expense Type Choice */}
              <div className="space-y-2">
                <Label>Jenis Pengeluaran</Label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm transition ${
                      expenseType === "operating"
                        ? "border-emerald-500 bg-emerald-50/70"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="expenseType"
                      value="operating"
                      checked={expenseType === "operating"}
                      onChange={() => setExpenseType("operating")}
                      className="mt-1 accent-emerald-600"
                    />
                    <span>
                      <strong className="block text-slate-900">Beban Operasional</strong>
                      <span className="text-xs text-slate-600">
                        Biaya rutin seperti listrik, sewa, atau gaji — mengurangi Untung Bersih.
                      </span>
                    </span>
                  </label>
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm transition ${
                      expenseType === "inventory"
                        ? "border-emerald-500 bg-emerald-50/70"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="expenseType"
                      value="inventory"
                      checked={expenseType === "inventory"}
                      onChange={() => setExpenseType("inventory")}
                      className="mt-1 accent-emerald-600"
                    />
                    <span>
                      <strong className="block text-slate-900">Pembelian Persediaan / Stok</strong>
                      <span className="text-xs text-slate-600">
                        Hanya tercatat di arus kas dan tidak mengurangi Untung Bersih agar tidak dobel dengan HPP.
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="space-y-1.5">
                  <Label htmlFor="e-cat">Kategori</Label>
                  <Select
                    id="e-cat"
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="e-amt">Nominal (Rp) *</Label>
                  <Input
                    id="e-amt"
                    type="number"
                    min={1}
                    required
                    placeholder="50000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="e-date">Tanggal *</Label>
                  <Input
                    id="e-date"
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="e-pay">Pembayaran</Label>
                  <Select
                    id="e-pay"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  >
                    <option value="cash">Tunai</option>
                    <option value="transfer">Transfer</option>
                    <option value="qris">QRIS</option>
                    <option value="debit">Debit</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="e-desc">Keterangan</Label>
                  <Input
                    id="e-desc"
                    placeholder="Contoh: Beli kemasan cup"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Simpan Pengeluaran
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Pengeluaran</CardTitle>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Belum ada catatan pengeluaran.
            </p>
          ) : (
            <>
              <div className="max-h-[65vh] overflow-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="sticky-thead">
                    <tr className="text-xs text-slate-600">
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Tanggal</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Kategori</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Jenis</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Keterangan</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Metode</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Nominal</th>
                      {canManage && <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedExpenses.map((exp) => {
                    const isInv = isInventoryPurchaseExpense(exp);
                    return (
                      <tr key={exp.id}>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                          {formatDateID(exp.expense_date)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <Badge variant="secondary">{exp.category}</Badge>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <Badge variant={isInv ? "info" : "warning"}>
                            {isInv ? "Pembelian Stok" : "Operasional"}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 text-slate-800">{exp.description || "-"}</td>
                        <td className="whitespace-nowrap px-3 py-3 uppercase text-xs font-medium text-slate-500">
                          {exp.payment_method}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-rose-600">
                          {formatIDR(exp.amount)}
                        </td>
                        {canManage && (
                          <td className="px-3 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDelete(exp.id)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              title="Hapus pengeluaran"
                              aria-label="Hapus pengeluaran"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
              <TablePagination
                totalItems={expenses.length}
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
