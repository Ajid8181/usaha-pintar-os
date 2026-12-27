"use client";

import { useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const errParam = new URLSearchParams(window.location.search).get("error");
    return errParam === "auth_callback_failed"
      ? "Verifikasi login Google belum berhasil. Silakan coba lagi."
      : null;
  });
  const [loading, setLoading] = useState(false);

  const nextPath =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("next") ?? "/dashboard"
      : "/dashboard";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        // Generic message so we never leak whether an account exists
        setError("Email atau kata sandi tidak sesuai. Silakan periksa kembali.");
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const next = params.get("next") ?? "/dashboard";
      const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
      window.location.assign(safeNext);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk. Periksa koneksi internet Anda.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12">
      <div className="fixed right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md space-y-6 animate-pop-in">
        <div className="flex flex-col items-center text-center">
          <Link href="/" className="flex items-center">
            <BrandLogo className="h-10 w-auto object-contain" sizes="180px" priority />
          </Link>
          <p className="mt-2.5 text-sm text-slate-600">
            Masuk untuk memantau penjualan dan untung bersih usaha Anda
          </p>
        </div>

        <Card className="glass-card overflow-hidden">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl font-bold tracking-tight">Masuk ke Akun</CardTitle>
            <CardDescription>Pilih cara masuk tercepat untuk usaha Anda</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div
                role="alert"
                id="login-error"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            <GoogleAuthButton
              label="Masuk dengan Google"
              nextPath={nextPath}
              onError={setError}
              disabled={loading}
            />

            <div className="relative flex items-center py-0.5">
              <div className="flex-1 border-t border-slate-200" />
              <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                atau dengan email
              </span>
              <div className="flex-1 border-t border-slate-200" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "login-error" : undefined}
                  placeholder="nama@usahaanda.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Kata Sandi</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-emerald-700 hover:underline"
                  >
                    Lupa kata sandi?
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "login-error" : undefined}
                    placeholder="Masukkan kata sandi"
                    className="pr-11"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                    className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="btn-emerald-grad w-full h-11 rounded-xl border-0" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Memproses..." : "Masuk dengan Email"}
              </Button>
            </form>

            <p className="pt-1 text-center text-sm text-slate-600">
              Belum punya akun?{" "}
              <Link href="/register" className="font-semibold text-emerald-700 hover:underline">
                Daftar gratis sekarang
              </Link>
            </p>
          </CardContent>
        </Card>

        <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
          Data usaha Anda terlindungi & terpisah rapat antar cabang
        </p>
      </div>
    </div>
  );
}
