"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toUserErrorMessage } from "@/lib/error-messages";
import { createClient } from "@/lib/supabase/client";

interface GoogleAuthButtonProps {
  label?: string;
  nextPath?: string;
  onError?: (message: string | null) => void;
  disabled?: boolean;
}

export function GoogleAuthButton({
  label = "Lanjutkan dengan Google",
  nextPath = "/dashboard",
  onError,
  disabled = false,
}: GoogleAuthButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handleGoogleSignIn() {
    if (loading || disabled) return;
    onError?.(null);
    setLoading(true);

    try {
      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        onError?.(
          toUserErrorMessage(
            error,
            "Login Google belum dapat digunakan. Pastikan provider Google sudah diaktifkan di Supabase."
          )
        );
        setLoading(false);
      }
    } catch {
      onError?.("Koneksi internet terganggu saat membuka login Google.");
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={loading || disabled}
      className="press-scale flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-emerald-400/60 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-emerald-600" aria-hidden="true" />
      ) : (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
          />
          <path
            fill="#34A853"
            d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
          />
          <path
            fill="#EA4335"
            d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
          />
        </svg>
      )}
      <span>{loading ? "Menghubungkan ke Google..." : label}</span>
    </button>
  );
}
