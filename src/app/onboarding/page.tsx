"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight, CheckCircle2, Loader2, PackagePlus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

const BUSINESS_CATEGORIES = [
  "Retail / Toko Kelontong",
  "Kuliner / F&B / Kedai Kopi",
  "Fashion & Pakaian",
  "Jasa & Layanan",
  "Grosir & Distribusi",
  "Kesehatan & Kecantikan",
  "Lainnya",
];

function getInitialError(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("error");
}

function getDraft(key: string): string {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export default function OnboardingPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(() => getDraft("upos_draft_business_name"));
  const [category, setCategory] = useState(BUSINESS_CATEGORIES[0]);
  const [phone, setPhone] = useState(() => getDraft("upos_draft_business_phone"));
  const [address, setAddress] = useState("");
  const [createdBusinessName, setCreatedBusinessName] = useState("");

  // Step 2: first product
  const [prodName, setProdName] = useState("");
  const [prodCost, setProdCost] = useState("0");
  const [prodSell, setProdSell] = useState("");
  const [prodStock, setProdStock] = useState("10");

  const [error, setError] = useState<string | null>(() => getInitialError());
  const [loading, setLoading] = useState(false);

  async function handleCreateBusiness(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, category, phone, address }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Gagal membuat usaha. Silakan coba lagi.");
        return;
      }

      try {
        sessionStorage.removeItem("upos_draft_business_name");
        sessionStorage.removeItem("upos_draft_business_phone");
      } catch {
        // Ignore
      }

      setCreatedBusinessName(data.business?.name ?? name);
      setStep(2);
    } catch {
      setError("Koneksi internet terganggu. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAddFirstProduct(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: prodName.trim(),
          category: "Umum",
          unit: "pcs",
          cost_price: Number(prodCost) || 0,
          sell_price: Number(prodSell) || 0,
          stock: Number(prodStock) || 0,
          min_stock: 5,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Gagal menyimpan produk.");
        return;
      }
      setStep(3);
    } catch {
      setError("Koneksi internet terganggu. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLoadSampleProducts() {
    setError(null);
    setLoading(true);
    const samples = [
      { name: "[CONTOH] Kopi Susu Gula Aren", category: "Minuman", unit: "cup", cost_price: 8000, sell_price: 18000, stock: 25, min_stock: 5 },
      { name: "[CONTOH] Teh Manis Dingin", category: "Minuman", unit: "cup", cost_price: 2000, sell_price: 6000, stock: 40, min_stock: 10 },
      { name: "[CONTOH] Roti Bakar Cokelat", category: "Makanan", unit: "porsi", cost_price: 7000, sell_price: 15000, stock: 15, min_stock: 5 },
    ];

    try {
      for (const sample of samples) {
        await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sample),
        });
      }
      setStep(3);
    } catch {
      setError("Gagal memuat produk contoh.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex flex-col items-center text-center">
          <Image
            src="/logo-icon.png"
            alt="Usaha Pintar OS"
            width={512}
            height={512}
            sizes="56px"
            className="h-14 w-14 rounded-2xl shadow-sm"
            priority
          />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            {step === 1 && "Buat Usaha Pertama Anda"}
            {step === 2 && "Tambah Produk Pertama"}
            {step === 3 && "Usaha Siap Dipakai!"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Langkah {step} dari 3 — kurang dari 5 menit sampai penjualan pertama
          </p>

          <div className="mt-4 flex items-center gap-2">
            {[1, 2, 3].map((s) => (
              <span
                key={s}
                className={`h-2 rounded-full transition-all ${
                  s === step
                    ? "w-8 bg-emerald-600"
                    : s < step
                    ? "w-4 bg-emerald-400"
                    : "w-4 bg-slate-200"
                }`}
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Profil Usaha</CardTitle>
              <CardDescription>Lengkapi info dasar toko atau warung Anda</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateBusiness} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                  >
                    {error}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="name">Nama Usaha / Toko</Label>
                  <Input
                    id="name"
                    required
                    placeholder="Contoh: Kopi Nusantara Pusat"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="category">Jenis Usaha</Label>
                  <Select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {BUSINESS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Nomor Telepon / WhatsApp (Opsional)</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="0812xxxxxxxx"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="address">Alamat (Opsional)</Label>
                  <Input
                    id="address"
                    placeholder="Jl. Merdeka No. 10, Jakarta"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>

                <Button type="submit" className="w-full h-11" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? "Menyimpan..." : "Lanjut ke Produk Pertama"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PackagePlus className="h-5 w-5 text-emerald-600" />
                Produk untuk {createdBusinessName}
              </CardTitle>
              <CardDescription>
                Masukkan 1 barang jualan dulu agar langsung bisa dicoba di kasir, atau pakai produk contoh.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleAddFirstProduct} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="prodName">Nama Produk</Label>
                  <Input
                    id="prodName"
                    required
                    placeholder="Contoh: Kopi Hitam Panas"
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="prodCost">Harga Modal (Rp)</Label>
                    <Input
                      id="prodCost"
                      type="number"
                      min={0}
                      value={prodCost}
                      onChange={(e) => setProdCost(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prodSell">Harga Jual (Rp)</Label>
                    <Input
                      id="prodSell"
                      type="number"
                      required
                      min={0}
                      placeholder="10000"
                      value={prodSell}
                      onChange={(e) => setProdSell(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prodStock">Stok Awal</Label>
                  <Input
                    id="prodStock"
                    type="number"
                    min={0}
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                  />
                </div>

                <Button type="submit" className="w-full h-11" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simpan Produk & Lanjut
                </Button>
              </form>

              <div className="relative py-1 text-center text-xs text-slate-500">atau</div>

              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading}
                  onClick={handleLoadSampleProducts}
                >
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  Muat 3 Produk Contoh
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={loading}
                  onClick={() => setStep(3)}
                >
                  Lewati Dulu
                </Button>
              </div>
              <p className="text-center text-xs text-slate-500">
                Produk bertanda <strong>[CONTOH]</strong> bisa Anda hapus sekali klik di menu Produk.
              </p>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <CardContent className="py-8 text-center space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-slate-900">
                  Semua Siap untuk Penjualan Pertama!
                </h2>
                <p className="text-sm text-slate-600">
                  Buka Kasir untuk mencatat transaksi pertama Anda, atau lihat Ringkasan usaha.
                </p>
              </div>
              <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <Button
                  className="h-11"
                  onClick={() => window.location.assign("/pos")}
                >
                  Buka Kasir Sekarang
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => window.location.assign("/dashboard")}
                >
                  Ke Ringkasan Usaha
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
