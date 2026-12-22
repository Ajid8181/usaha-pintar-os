"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Loader2,
  MessageCircle,
  Plus,
  Receipt,
  Wallet,
} from "lucide-react";
import { normalizeIndonesianPhone } from "@/lib/phone";
import { PAYMENT_LABELS } from "@/lib/pos-calc";
import { formatDateTimeID, formatIDR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Customer, CustomerDebtLog, Sale } from "@/types/database";

interface CustomerDetailClientProps {
  initialCustomer: Customer;
  sales: Sale[];
  initialDebtLogs: CustomerDebtLog[];
  businessName: string;
  businessTimezone: string;
  canManage: boolean;
  loyaltyEnabled: boolean;
  pointValue: number;
  amountPerPoint: number;
}

export function CustomerDetailClient({
  initialCustomer,
  sales,
  initialDebtLogs,
  businessName,
  businessTimezone,
  canManage,
  loyaltyEnabled,
  pointValue,
  amountPerPoint,
}: CustomerDetailClientProps) {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer>(initialCustomer);
  const [debtLogs, setDebtLogs] = useState<CustomerDebtLog[]>(initialDebtLogs);
  const [entryType, setEntryType] = useState<"debt" | "payment">("payment");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const completedSales = sales.filter((s) => s.status === "completed");
  const totalSpent = completedSales.reduce((sum, s) => sum + Number(s.total || 0), 0);
  const lastVisit = completedSales[0]?.sold_at ?? null;
  const debtBalance = Number(customer.debt_balance ?? 0);
  const loyaltyPoints = Number(customer.loyalty_points ?? 0);

  const waPhone = normalizeIndonesianPhone(customer.phone || "");
  const waReminderUrl = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(
        `Halo ${customer.name}, kami dari ${businessName} ingin mengingatkan catatan tagihan sebesar ${formatIDR(
          debtBalance
        )}. Terima kasih atas kerja samanya.`
      )}`
    : null;

  async function handleDebtSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError("Masukkan nominal yang lebih dari 0.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/customers/${customer.id}/debt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: entryType, amount: num, note }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Gagal mencatat hutang/pembayaran.");
        return;
      }
      setCustomer(data.customer);
      if (data.log) {
        setDebtLogs((prev) => [data.log, ...prev]);
      }
      setAmount("");
      setNote("");
      setSuccess(
        entryType === "debt"
          ? "Catatan hutang berhasil ditambahkan."
          : "Pembayaran hutang berhasil dicatat."
      );
      router.refresh();
    } catch {
      setError("Koneksi terganggu saat menyimpan catatan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Link
            href="/customers"
            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            aria-label="Kembali ke daftar pelanggan"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{customer.name}</h1>
            <p className="text-sm text-slate-500">
              {customer.phone || "Belum ada nomor HP"}
              {customer.email ? ` · ${customer.email}` : ""}
            </p>
          </div>
        </div>

        {debtBalance > 0 && waReminderUrl && (
          <a
            href={waReminderUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
            Ingatkan via WhatsApp
          </a>
        )}
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Belanja</CardDescription>
            <CardTitle className="text-xl font-extrabold tabular-nums">
              {formatIDR(totalSpent)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">{completedSales.length} transaksi selesai</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Kunjungan Terakhir</CardDescription>
            <CardTitle className="text-base font-bold">
              {lastVisit ? formatDateTimeID(lastVisit, businessTimezone) : "Belum pernah"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">{customer.address || "Alamat belum diisi"}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Award className="h-4 w-4 text-emerald-500" />
              Poin Loyalitas
            </CardDescription>
            <CardTitle className="text-xl font-extrabold text-emerald-700 tabular-nums">
              {loyaltyPoints} pts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              {loyaltyEnabled
                ? `1 poin / ${formatIDR(amountPerPoint)} · nilai ${formatIDR(pointValue)}`
                : "Loyalitas belum diaktifkan di Pengaturan"}
            </p>
          </CardContent>
        </Card>

        <Card className={debtBalance > 0 ? "border-amber-300" : ""}>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Wallet className={`h-4 w-4 ${debtBalance > 0 ? "text-amber-500" : "text-slate-400"}`} />
              Sisa Hutang / Piutang
            </CardDescription>
            <CardTitle
              className={`text-xl font-extrabold tabular-nums ${
                debtBalance > 0 ? "text-amber-700" : "text-emerald-700"
              }`}
            >
              {formatIDR(debtBalance)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              {debtBalance > 0 ? "Ada tagihan belum lunas" : "Lunas, tidak ada hutang"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Debt Form & History */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-12">
        {canManage && (
          <Card className="min-w-0 lg:col-span-5">
            <CardHeader>
              <CardTitle>Catat Hutang / Pembayaran</CardTitle>
              <CardDescription>
                Sisa hutang otomatis bertambah atau berkurang saat disimpan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleDebtSubmit} className="space-y-4">
                {error && (
                  <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {error}
                  </div>
                )}
                {success && (
                  <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                    {success}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEntryType("debt")}
                    className={`h-10 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      entryType === "debt"
                        ? "border-amber-500 bg-amber-50 text-amber-800"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    + Tambah Hutang
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntryType("payment")}
                    className={`h-10 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      entryType === "payment"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    ✓ Catat Bayar
                  </button>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="debt-amount">Nominal (Rp) *</Label>
                  <Input
                    id="debt-amount"
                    type="number"
                    min={1}
                    required
                    placeholder={entryType === "payment" && debtBalance > 0 ? String(debtBalance) : "50000"}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="debt-note">Catatan</Label>
                  <Input
                    id="debt-note"
                    placeholder="Contoh: Bayar transfer BCA / Bon kopi"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

                <Button type="submit" disabled={saving} className="w-full">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  {entryType === "debt" ? "Simpan Hutang" : "Simpan Pembayaran"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <Card className={`min-w-0 ${canManage ? "lg:col-span-7" : "lg:col-span-12"}`}>
          <CardHeader>
            <CardTitle>Riwayat Hutang & Pembayaran</CardTitle>
          </CardHeader>
          <CardContent>
            {debtLogs.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Belum ada catatan hutang atau pembayaran.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto">
                {debtLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant={log.type === "debt" ? "warning" : "default"}>
                          {log.type === "debt" ? "Hutang" : "Pembayaran"}
                        </Badge>
                        <span className="truncate text-xs text-slate-600">{log.note || "-"}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {formatDateTimeID(log.created_at, businessTimezone)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 tabular-nums font-bold ${
                        log.type === "debt" ? "text-amber-700" : "text-emerald-700"
                      }`}
                    >
                      {log.type === "debt" ? "+" : "-"}
                      {formatIDR(log.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Purchase History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-emerald-500" />
            Riwayat Belanja
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sales.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Pelanggan ini belum memiliki riwayat transaksi.
            </p>
          ) : (
            <div className="max-h-[55vh] overflow-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="sticky-thead">
                  <tr className="text-xs text-slate-600">
                    <th className="px-3 py-2.5 font-medium whitespace-nowrap">No. Struk</th>
                    <th className="px-3 py-2.5 font-medium whitespace-nowrap">Waktu</th>
                    <th className="px-3 py-2.5 font-medium whitespace-nowrap">Bayar</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Total</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sales.map((s) => (
                    <tr key={s.id}>
                      <td className="px-3 py-2.5 font-mono text-xs font-medium text-emerald-800 whitespace-nowrap">
                        {s.invoice_number}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                        {formatDateTimeID(s.sold_at, businessTimezone)}
                      </td>
                      <td className="px-3 py-2.5 text-xs uppercase text-slate-600 whitespace-nowrap">
                        {PAYMENT_LABELS[s.payment_method] ?? s.payment_method}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatIDR(s.total)}
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <Badge variant={s.status === "completed" ? "default" : "destructive"}>
                          {s.status === "completed" ? "Selesai" : "Dibatalkan"}
                        </Badge>
                      </td>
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
