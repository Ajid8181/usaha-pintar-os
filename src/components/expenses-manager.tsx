"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { formatDateID, formatIDR, toISODateString } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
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
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [expenseDate, setExpenseDate] = useState(toISODateString());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          description,
          amount: Number(amount),
          payment_method: paymentMethod,
          expense_date: expenseDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal mencatat pengeluaran");
        return;
      }

      setExpenses((prev) => [data.expense, ...prev]);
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
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Pengeluaran Bisnis</h1>
          <p className="text-sm text-slate-500">
            Catat biaya operasional untuk menghitung laba bersih yang akurat
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-right">
          <p className="text-xs text-slate-500">Total Tercatat</p>
          <p className="text-lg font-bold text-rose-600">{formatIDR(totalExpenses)}</p>
        </div>
      </div>

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>Catat Pengeluaran Baru</CardTitle>
            <CardDescription>Masukkan detail beban operasional atau pembelian</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {error && (
                <div className="sm:col-span-2 lg:col-span-5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="e-cat">Kategori</Label>
                <Select
                  id="e-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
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

              <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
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
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-3 font-medium">Tanggal</th>
                    <th className="pb-3 font-medium">Kategori</th>
                    <th className="pb-3 font-medium">Keterangan</th>
                    <th className="pb-3 font-medium">Metode</th>
                    <th className="pb-3 font-medium text-right">Nominal</th>
                    {canManage && <th className="pb-3 font-medium text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {expenses.map((exp) => (
                    <tr key={exp.id}>
                      <td className="py-3 text-slate-600">{formatDateID(exp.expense_date)}</td>
                      <td className="py-3">
                        <Badge variant="secondary">{exp.category}</Badge>
                      </td>
                      <td className="py-3 text-slate-800">{exp.description || "-"}</td>
                      <td className="py-3 uppercase text-xs font-medium text-slate-500">
                        {exp.payment_method}
                      </td>
                      <td className="py-3 text-right font-semibold text-rose-600">
                        {formatIDR(exp.amount)}
                      </td>
                      {canManage && (
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(exp.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Hapus pengeluaran"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
