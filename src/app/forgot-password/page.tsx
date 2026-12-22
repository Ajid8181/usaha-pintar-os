"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toUserErrorMessage } from "@/lib/error-messages";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (resetError) {
        setError(toUserErrorMessage(resetError, "Gagal mengirim tautan reset. Silakan coba lagi."));
        return;
      }

      setSuccessMsg(
        "Jika email tersebut terdaftar, tautan untuk mengatur ulang kata sandi telah dikirim. Silakan cek kotak masuk atau folder spam Anda."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengirim tautan reset kata sandi."
      );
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
          <p className="mt-2 text-sm text-slate-500">
            Pulihkan akses ke akun Usaha Pintar OS Anda
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Lupa Kata Sandi</CardTitle>
            <CardDescription>
              Masukkan email terdaftar untuk menerima tautan reset kata sandi
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                >
                  {error}
                </div>
              )}
              {successMsg && (
                <div
                  role="status"
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
                >
                  {successMsg}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="nama@usahaanda.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Mengirim..." : "Kirim Tautan Reset"}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-600">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali ke halaman Masuk
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
