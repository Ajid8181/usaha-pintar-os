"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Loader2, Search, Trash2, UserPlus } from "lucide-react";
import { formatIDR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFeedback } from "@/components/ui/feedback-provider";
import { DEFAULT_PAGE_SIZE, TablePagination } from "@/components/ui/table-pagination";
import type { Customer } from "@/types/database";

interface CustomersManagerProps {
  initialCustomers: Customer[];
  canAddEdit: boolean;
  canDelete: boolean;
}

export function CustomersManager({
  initialCustomers,
  canAddEdit,
  canDelete,
}: CustomersManagerProps) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / DEFAULT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCustomers = filtered.slice(
    (safePage - 1) * DEFAULT_PAGE_SIZE,
    safePage * DEFAULT_PAGE_SIZE
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, address }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal menambah pelanggan");
        return;
      }

      setCustomers((prev) => [data.customer, ...prev]);
      setName("");
      setPhone("");
      setEmail("");
      setAddress("");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string, custName: string) {
    const ok = await confirm({
      title: `Hapus pelanggan "${custName}"?`,
      description: "Data pelanggan ini akan dihapus dari daftar aktif.",
      confirmLabel: "Ya, Hapus",
      destructive: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/customers/${id}`, { method: "DELETE" });
    if (res.ok) {
      setCustomers((prev) => prev.filter((c) => c.id !== id));
      toast.success(`Pelanggan "${custName}" berhasil dihapus.`);
      router.refresh();
    } else {
      toast.error("Gagal menghapus pelanggan.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manajemen Pelanggan</h1>
        <p className="text-sm text-slate-500">
          Kelola data pelanggan tetap untuk pencatatan transaksi kasir dan loyalitas
        </p>
      </div>

      {canAddEdit && (
        <Card>
          <CardHeader>
            <CardTitle>Tambah Pelanggan Baru</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {error && (
                <div className="sm:col-span-2 lg:col-span-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="c-name">Nama Pelanggan *</Label>
                <Input
                  id="c-name"
                  required
                  placeholder="Ibu Siti"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-phone">No. HP / WhatsApp</Label>
                <Input
                  id="c-phone"
                  placeholder="0812xxxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-email">Email</Label>
                <Input
                  id="c-email"
                  type="email"
                  placeholder="pelanggan@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="c-addr">Alamat</Label>
                <Input
                  id="c-addr"
                  placeholder="Alamat singkat"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  Simpan Pelanggan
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
              placeholder="Cari nama, telepon, atau email..."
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
              Belum ada data pelanggan.
            </p>
          ) : (
            <>
              <div className="max-h-[65vh] overflow-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[740px] text-left text-sm">
                  <thead className="sticky-thead">
                    <tr className="text-xs text-slate-600">
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Nama</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Telepon</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Email</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Poin</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Sisa Hutang</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedCustomers.map((c) => {
                      const debt = Number(c.debt_balance ?? 0);
                      const pts = Number(c.loyalty_points ?? 0);
                      return (
                        <tr key={c.id} className="hover:bg-emerald-50/30">
                          <td className="px-3 py-3 font-medium text-slate-900">
                            <Link href={`/customers/${c.id}`} className="hover:text-emerald-700 hover:underline">
                              {c.name}
                            </Link>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-slate-600">{c.phone || "-"}</td>
                          <td className="px-3 py-3 text-slate-600">{c.email || "-"}</td>
                          <td className="whitespace-nowrap px-3 py-3 text-right font-medium text-emerald-700 tabular-nums">
                            {pts} pts
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-right">
                            {debt > 0 ? (
                              <Badge variant="warning" className="tabular-nums">
                                {formatIDR(debt)}
                              </Badge>
                            ) : (
                              <span className="text-xs text-slate-400">Lunas</span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <Link
                                href={`/customers/${c.id}`}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                                title="Lihat detail pelanggan"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Detail
                              </Link>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(c.id, c.name)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                  title="Hapus pelanggan"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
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
