"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { toUserErrorMessage } from "@/lib/error-messages";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (active) {
          setHasSession(Boolean(session));
        }
      } catch {
        if (active) {
          setHasSession(false);
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }
    check();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (password.length < 8) {
      setError("Kata sandi minimal 8 karakter agar akun lebih aman.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(toUserErrorMessage(updateError, "Gagal memperbarui kata sandi. Silakan coba lagi."));
        return;
      }

      setSuccessMsg("Kata sandi berhasil diperbarui. Mengalihkan ke dashboard...");
      setTimeout(() => {
        window.location.assign("/dashboard");
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memperbarui kata sandi."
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
            Atur ulang kata sandi akun Usaha Pintar OS Anda
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Buat Kata Sandi Baru</CardTitle>
            <CardDescription>
              Gunakan minimal 6 karakter untuk keamanan akun Anda
            </CardDescription>
          </CardHeader>
          <CardContent>
            {checkingSession ? (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                Memverifikasi tautan reset...
              </div>
            ) : !hasSession ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
                  Tautan reset kata sandi tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru.
                </div>
                <Link
                  href="/forgot-password"
                  className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  Minta Tautan Reset Baru
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                    {error}
                  </div>
                )}
                {successMsg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
                    {successMsg}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="password">Kata Sandi Baru</Label>
                  <Input
                    id="password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Minimal 8 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">Konfirmasi Kata Sandi Baru</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Ulangi kata sandi baru"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={loading || Boolean(successMsg)}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
