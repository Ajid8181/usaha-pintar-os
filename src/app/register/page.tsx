"use client";

import { useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { toUserErrorMessage } from "@/lib/error-messages";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function getPasswordStrength(pw: string): { label: string; score: number; color: string } {
  if (!pw) return { label: "", score: 0, color: "bg-slate-200" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[0-9]/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (score <= 1) return { label: "Lemah, tambahkan panjang kata sandi", score: 1, color: "bg-rose-500" };
  if (score === 2) return { label: "Cukup", score: 2, color: "bg-amber-500" };
  if (score === 3) return { label: "Kuat", score: 3, color: "bg-emerald-500" };
  return { label: "Sangat kuat", score: 4, color: "bg-emerald-600" };
}

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const strength = getPasswordStrength(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (password.length < 8) {
      setError("Kata sandi minimal 8 karakter supaya akun kamu lebih aman.");
      return;
    }

    if (!acceptedTerms) {
      setError("Centang persetujuan Kebijakan Privasi serta Syarat dan Ketentuan dulu.");
      return;
    }

    setLoading(true);

    try {
      if (businessName.trim()) {
        try {
          sessionStorage.setItem("upos_draft_business_name", businessName.trim());
          if (phone.trim()) {
            sessionStorage.setItem("upos_draft_business_phone", phone.trim());
          }
        } catch {
          // Ignore storage unavailability
        }
      }

      const params = new URLSearchParams(window.location.search);
      const next = params.get("next") ?? "/onboarding";
      const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/onboarding";

      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });

      if (signUpError) {
        setError(toUserErrorMessage(signUpError, "Pendaftaran belum berhasil. Silakan coba lagi."));
        return;
      }

      if (data.session) {
        window.location.assign(safeNext);
      } else {
        setSuccessMsg(
          "Pendaftaran berhasil. Silakan cek kotak masuk atau folder spam email kamu untuk verifikasi sebelum masuk."
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mendaftar. Periksa koneksi internet kamu.");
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
            Buat akun gratis dan mulai catat usahamu hari ini
          </p>
        </div>

        <Card className="pub-card overflow-hidden shadow-none">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl font-bold tracking-[-0.02em]" style={{ color: "var(--pub-ink)" }}>
              Daftar Akun Baru
            </CardTitle>
            <CardDescription style={{ color: "var(--pub-muted)" }}>
              Cukup 1 menit untuk mulai menggunakan aplikasi
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div
                role="alert"
                id="register-error"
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

            <GoogleAuthButton
              label="Daftar dengan Google"
              nextPath="/onboarding"
              onError={setError}
              disabled={loading}
            />

            <div className="relative flex items-center py-0.5">
              <div className="flex-1 border-t" style={{ borderColor: "var(--pub-divider)" }} />
              <span className="px-3 text-xs" style={{ color: "var(--pub-muted)" }}>
                atau daftar dengan email
              </span>
              <div className="flex-1 border-t" style={{ borderColor: "var(--pub-divider)" }} />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fullName">Nama Lengkap</Label>
                <Input
                  id="fullName"
                  required
                  autoComplete="name"
                  placeholder="Contoh: Budi Santoso"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="businessName">Nama Usaha / Warung (Opsional)</Label>
                <Input
                  id="businessName"
                  placeholder="Contoh: Warung Maju Jaya"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone">Nomor WhatsApp (Opsional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="Contoh: 081234567890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="Contoh: budi@warungmaju.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Kata Sandi</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    aria-describedby="password-strength-hint"
                    placeholder="Minimal 8 karakter"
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
                {password && (
                  <div id="password-strength-hint" className="space-y-1 pt-1">
                    <div className="grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 rounded-full transition-colors ${
                            strength.score >= level ? strength.color : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs" style={{ color: "var(--pub-muted)" }}>
                      {strength.label}
                    </p>
                  </div>
                )}
              </div>

              <label
                htmlFor="accept-terms"
                className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg py-1 text-xs leading-relaxed select-none"
                style={{ color: "var(--pub-muted)" }}
              >
                <input
                  id="accept-terms"
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer rounded border-slate-300 accent-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
                  required
                />
                <span className="pt-0.5">
                  Saya menyetujui{" "}
                  <Link href="/terms" className="pub-link font-semibold">
                    Syarat dan Ketentuan
                  </Link>{" "}
                  serta pemrosesan data sesuai{" "}
                  <Link href="/privacy" className="pub-link font-semibold">
                    Kebijakan Privasi
                  </Link>{" "}
                  Usaha Pintar OS.
                </span>
              </label>

              <button type="submit" className="pub-btn-primary w-full gap-2 cursor-pointer" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {loading ? "Mendaftarkan..." : "Daftar gratis"}
              </button>
            </form>

            <p className="pt-1 text-center text-sm" style={{ color: "var(--pub-muted)" }}>
              Sudah punya akun?{" "}
              <Link href="/login" className="pub-link font-semibold">
                Masuk
              </Link>
            </p>
          </CardContent>
        </Card>

        <p
          className="flex items-center justify-center gap-1.5 text-center text-xs"
          style={{ color: "var(--pub-muted)" }}
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" style={{ color: "var(--pub-link)" }} aria-hidden="true" />
          Gratis untuk mulai. Tanpa kartu kredit.
        </p>
      </div>
    </div>
  );
}
