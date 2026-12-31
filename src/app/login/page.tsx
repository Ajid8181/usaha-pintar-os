"use client";

import { useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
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
      ? "Verifikasi masuk dengan Google belum berhasil. Silakan coba lagi."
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
      setError(err instanceof Error ? err.message : "Gagal masuk. Periksa koneksi internet kamu.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="public-page-shell relative flex min-h-screen items-center justify-center px-4 py-12">
      <div className="fixed right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link href="/" className="flex min-h-[44px] items-center" aria-label="Beranda Usaha Pintar OS">
            <BrandLogo className="h-9 w-auto object-contain" sizes="180px" priority />
          </Link>
          <p className="mt-2 text-sm" style={{ color: "var(--pub-muted)" }}>
            Masuk untuk memantau penjualan dan untung bersih usahamu
          </p>
        </div>

        <Card className="pub-card overflow-hidden shadow-none">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl font-bold tracking-[-0.02em]" style={{ color: "var(--pub-ink)" }}>
              Masuk ke Akun
            </CardTitle>
            <CardDescription style={{ color: "var(--pub-muted)" }}>
              Pilih cara masuk untuk usahamu
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div
                role="alert"
                id="login-error"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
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
              <div className="flex-1 border-t" style={{ borderColor: "var(--pub-divider)" }} />
              <span className="px-3 text-xs" style={{ color: "var(--pub-muted)" }}>
                atau dengan email
              </span>
              <div className="flex-1 border-t" style={{ borderColor: "var(--pub-divider)" }} />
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
                  placeholder="Contoh: budi@warungmaju.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="password">Kata Sandi</Label>
                  <Link href="/forgot-password" className="pub-link text-xs font-medium">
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
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button type="submit" className="pub-btn-primary w-full gap-2 cursor-pointer" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {loading ? "Memproses..." : "Masuk"}
              </button>
            </form>

            <p className="pt-1 text-center text-sm" style={{ color: "var(--pub-muted)" }}>
              Belum punya akun?{" "}
              <Link href="/register" className="pub-link font-semibold">
                Daftar gratis
              </Link>
            </p>
          </CardContent>
        </Card>

        <p
          className="flex items-center justify-center gap-1.5 text-center text-xs"
          style={{ color: "var(--pub-muted)" }}
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" style={{ color: "var(--pub-link)" }} aria-hidden="true" />
          Data setiap usaha dipisahkan berdasarkan usaha aktif dan peran anggota
        </p>
      </div>
    </div>
  );
}
