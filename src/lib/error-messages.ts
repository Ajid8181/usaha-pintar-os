interface ErrorLike {
  code?: string | null;
  message?: string | null;
  details?: string | null;
}

/**
 * Convert raw Supabase / PostgREST / PostgreSQL error objects into warm,
 * human-readable Indonesian messages while logging technical details server-side.
 * Never expose raw technical strings like PGRST116 or SQL constraints to users.
 */
export function toUserErrorMessage(
  error: ErrorLike | string | null | undefined,
  fallback = "Terjadi kendala saat memproses permintaan. Silakan coba lagi."
): string {
  if (!error) return fallback;

  const code = typeof error === "string" ? "" : error.code ?? "";
  const rawMessage = typeof error === "string" ? error : error.message ?? "";
  const msg = rawMessage.toLowerCase();

  // Log raw technical detail only to server/console logs
  if (rawMessage || code) {
    console.error("[app-error]", { code: code || undefined, message: rawMessage });
  }

  // Known friendly Indonesian domain messages raised intentionally by RPCs
  if (
    msg.includes("minimal ") ||
    msg.includes("tidak mencukupi") ||
    msg.includes("tidak ditemukan") ||
    msg.includes("belum terdaftar") ||
    msg.includes("tidak boleh melebihi") ||
    msg.includes("sudah dibatalkan") ||
    msg.includes("hanya owner") ||
    msg.includes("tidak memiliki izin") ||
    msg.includes("tidak valid")
  ) {
    // Strip internal prefixes like "Forbidden: " or "Unauthorized: "
    return rawMessage.replace(/^(Forbidden|Unauthorized):\s*/i, "").trim() || fallback;
  }

  // PostgREST PGRST116: .single() received 0 or >1 rows
  if (code === "PGRST116" || msg.includes("coerce the result to a single json object")) {
    return "Data belum tersedia atau sedang disinkronkan. Silakan coba lagi sebentar.";
  }

  // PostgreSQL unique violation
  if (code === "23505" || msg.includes("duplicate key value")) {
    return "Data yang sama sudah tercatat sebelumnya.";
  }

  // PostgreSQL foreign key violation
  if (code === "23503" || msg.includes("foreign key constraint")) {
    return "Data masih terhubung dengan catatan lain sehingga tidak dapat diubah atau dihapus.";
  }

  // Permission / RLS denied
  if (code === "42501" || msg.includes("permission denied") || msg.includes("row-level security")) {
    return "Anda tidak memiliki izin untuk melakukan tindakan ini.";
  }

  // Auth / session issues
  if (msg.includes("jwt") || msg.includes("not authenticated") || msg.includes("unauthorized")) {
    return "Sesi login Anda telah berakhir. Silakan masuk kembali.";
  }

  // Auth rate limit
  if (msg.includes("rate limit") || msg.includes("too many requests")) {
    return "Terlalu banyak percobaan. Silakan tunggu beberapa saat lalu coba lagi.";
  }

  // Already registered email on signup
  if (msg.includes("already registered") || msg.includes("already exists")) {
    return "Jika email tersebut belum terdaftar, tautan verifikasi akan dikirim. Silakan cek kotak masuk Anda.";
  }

  // Network / connection
  if (msg.includes("fetch failed") || msg.includes("network")) {
    return "Koneksi internet sedang terganggu. Periksa jaringan Anda lalu coba lagi.";
  }

  return fallback;
}
