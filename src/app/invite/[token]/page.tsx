"use client";

import { use, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Loader2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);

  async function handleAccept() {
    setLoading(true);
    setError(null);
    setNeedsAuth(false);
    try {
      const res = await fetch("/api/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setNeedsAuth(true);
        setError(data.error ?? "Silakan masuk atau daftar terlebih dahulu.");
        return;
      }
      if (!res.ok) {
        setError(data.error ?? "Tautan undangan tidak valid atau sudah kedaluwarsa.");
        return;
      }
      setAccepted(true);
      setTimeout(() => {
        window.location.assign("/dashboard");
      }, 1000);
    } catch {
      setError("Koneksi internet terganggu. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link href="/" className="flex items-center">
            <Image
              src="/logo.png"
              alt="Usaha Pintar OS"
              width={640}
              height={146}
              sizes="180px"
              className="h-10 w-auto object-contain"
              priority
            />
          </Link>
        </div>

        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              {accepted ? <CheckCircle2 className="h-6 w-6" /> : <Users className="h-6 w-6" />}
            </div>
            <CardTitle>
              {accepted ? "Berhasil Bergabung!" : "Undangan Bergabung Tim"}
            </CardTitle>
            <CardDescription>
              {accepted
                ? "Mengalihkan Anda ke dashboard usaha..."
                : "Klik tombol di bawah untuk menerima undangan bergabung ke usaha."}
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

            {!accepted && !needsAuth && (
              <Button className="w-full h-11" disabled={loading} onClick={handleAccept}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Memproses..." : "Terima Undangan"}
              </Button>
            )}

            {needsAuth && (
              <div className="grid gap-2 sm:grid-cols-2">
                <Link
                  href={`/login?next=/invite/${encodeURIComponent(token)}`}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  Masuk
                </Link>
                <Link
                  href={`/register?next=/invite/${encodeURIComponent(token)}`}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 hover:bg-slate-50"
                >
                  Daftar Akun Baru
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
