"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Loader2 } from "lucide-react";
import { formatDateTimeID, formatIDR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Sale } from "@/types/database";

interface SalesHistoryProps {
  initialSales: Sale[];
  canVoid: boolean;
}

export function SalesHistory({ initialSales, canVoid }: SalesHistoryProps) {
  const router = useRouter();
  const [sales, setSales] = useState<Sale[]>(initialSales);
  const [voidingId, setVoidingId] = useState<string | null>(null);

  async function handleVoid(sale: Sale) {
    if (!confirm(`Batalkan transaksi ${sale.invoice_number}? Stok produk akan dikembalikan.`)) {
      return;
    }

    setVoidingId(sale.id);
    try {
      const res = await fetch(`/api/sales/${sale.id}/void`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error ?? "Gagal membatalkan transaksi");
        return;
      }
      setSales((prev) =>
        prev.map((s) => (s.id === sale.id ? { ...s, status: "voided" } : s))
      );
      router.refresh();
    } finally {
      setVoidingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Riwayat Penjualan</h1>
        <p className="text-sm text-slate-500">
          Daftar seluruh transaksi penjualan dan pembatalan (void) yang mengembalikan stok
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Transaksi</CardTitle>
          <CardDescription>Menampilkan hingga 200 transaksi terakhir</CardDescription>
        </CardHeader>
        <CardContent>
          {sales.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Belum ada transaksi penjualan.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-3 font-medium">Invoice</th>
                    <th className="pb-3 font-medium">Tanggal</th>
                    <th className="pb-3 font-medium">Pelanggan</th>
                    <th className="pb-3 font-medium">Metode</th>
                    <th className="pb-3 font-medium text-right">Total</th>
                    <th className="pb-3 font-medium text-right">Laba Kotor</th>
                    <th className="pb-3 font-medium text-right">Status</th>
                    {canVoid && <th className="pb-3 font-medium text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sales.map((sale) => (
                    <tr key={sale.id}>
                      <td className="py-3 font-mono text-xs font-medium text-slate-900">
                        {sale.invoice_number}
                      </td>
                      <td className="py-3 text-slate-600">{formatDateTimeID(sale.sold_at)}</td>
                      <td className="py-3 text-slate-700">
                        {sale.customers?.name ?? "Pelanggan Umum"}
                      </td>
                      <td className="py-3 uppercase text-xs font-medium text-slate-600">
                        {sale.payment_method}
                      </td>
                      <td className="py-3 text-right font-semibold text-slate-900">
                        {formatIDR(sale.total)}
                      </td>
                      <td className="py-3 text-right font-medium text-emerald-700">
                        {formatIDR(sale.profit)}
                      </td>
                      <td className="py-3 text-right">
                        <Badge variant={sale.status === "completed" ? "default" : "destructive"}>
                          {sale.status === "completed" ? "Selesai" : "Dibatalkan"}
                        </Badge>
                      </td>
                      {canVoid && (
                        <td className="py-3 text-right">
                          {sale.status === "completed" && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={voidingId === sale.id}
                              onClick={() => handleVoid(sale)}
                            >
                              {voidingId === sale.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Ban className="h-3.5 w-3.5 text-rose-600" />
                              )}
                              Void
                            </Button>
                          )}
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
