"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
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

export default function OnboardingPage() {
  const [name, setName] = useState("");
  const [category, setCategory] = useState(BUSINESS_CATEGORIES[0]);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlError = params.get("error");
    if (urlError) {
      setError(urlError);
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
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
        setError(data.error ?? "Gagal membuat bisnis");
        return;
      }

      window.location.href = "/dashboard";
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex flex-col items-center text-center">
          <Image
            src="/logo-icon.png"
            alt="Usaha Pintar OS"
            width={512}
            height={512}
            className="h-14 w-14 rounded-2xl shadow-sm"
            priority
          />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Buat Bisnis Pertama Anda</h1>
          <p className="mt-1 text-sm text-slate-500">
            Anda dapat menambahkan lebih banyak cabang atau unit bisnis kapan saja.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Profil Bisnis</CardTitle>
            <CardDescription>Lengkapi informasi dasar usaha Anda</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="name">Nama Bisnis / Toko</Label>
                <Input
                  id="name"
                  required
                  placeholder="Contoh: Kopi Nusantara Pusat"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="category">Kategori Usaha</Label>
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

              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Menyiapkan Workspace..." : "Buat Bisnis & Masuk Dashboard"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
