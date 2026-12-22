"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Download,
  History,
  KeyRound,
  Loader2,
  LogOut,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toUserErrorMessage } from "@/lib/error-messages";
import { formatDateTimeID } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { Business, BusinessMember, BusinessRole } from "@/types/database";

interface AuditLogRow {
  id: string;
  actor_name: string;
  action: string;
  entity_type: string;
  created_at: string;
}

interface BackupPreview {
  products: unknown[];
  customers: unknown[];
  expenses: unknown[];
  raw: Record<string, unknown>;
}

const ACTION_LABELS: Record<string, string> = {
  "business.update": "Ubah profil/pengaturan usaha",
  "business.delete": "Hapus usaha",
  "business.ownership_transfer": "Transfer kepemilikan",
  "product.price_change": "Ubah harga produk",
  "product.delete": "Hapus produk",
  "sale.void": "Batalkan transaksi",
  "expense.delete": "Hapus pengeluaran",
  "customer.delete": "Hapus pelanggan",
  "member.invite": "Undang anggota tim",
  "member.invite_revoke": "Batalkan undangan",
  "member.invite_accept": "Anggota bergabung",
  "member.role_change": "Ubah peran anggota",
  "member.remove": "Keluarkan anggota",
  "data.export": "Ekspor data usaha",
  "data.restore": "Pulihkan backup JSON",
};

interface SettingsSecurityPanelProps {
  business: Business;
  userEmail: string;
  role: BusinessRole;
  currentUserId: string;
  members: BusinessMember[];
  canManageBusiness: boolean;
  onToast: (type: "ok" | "err", text: string) => void;
}

export function SettingsSecurityPanel({
  business,
  userEmail,
  role,
  currentUserId,
  members,
  canManageBusiness,
  onToast,
}: SettingsSecurityPanelProps) {
  const router = useRouter();
  const isOwner = role === "owner";
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  // Password change state
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  // Email change state
  const [newEmail, setNewEmail] = useState("");
  const [emailSaving, setEmailSaving] = useState(false);

  // 2FA TOTP state
  const [totpFactorId, setTotpFactorId] = useState<string | null>(null);
  const [totpQr, setTotpQr] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [totpBusy, setTotpBusy] = useState(false);
  const [hasVerified2FA, setHasVerified2FA] = useState(false);

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [auditFilter, setAuditFilter] = useState("all");
  const [auditLoading, setAuditLoading] = useState(false);

  // Backup restore state
  const [backupPreview, setBackupPreview] = useState<BackupPreview | null>(null);
  const [restoring, setRestoring] = useState(false);

  // Danger zone state
  const [transferTarget, setTransferTarget] = useState("");
  const [transferConfirm, setTransferConfirm] = useState("");
  const [transferBusy, setTransferBusy] = useState(false);
  const [deleteBizConfirm, setDeleteBizConfirm] = useState("");
  const [deleteBizBusy, setDeleteBizBusy] = useState(false);
  const [deletionRequest, setDeletionRequest] = useState<{ scheduled_for: string } | null>(null);
  const [deleteAccConfirm, setDeleteAccConfirm] = useState("");
  const [deleteAccReason, setDeleteAccReason] = useState("");
  const [deleteAccBusy, setDeleteAccBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSecurityData() {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.mfa.listFactors();
        if (active && data?.totp) {
          const verified = data.totp.find((f) => f.status === "verified");
          setHasVerified2FA(Boolean(verified));
          if (verified) setTotpFactorId(verified.id);
        }
      } catch {
        // Ignore if MFA API unavailable
      }
      try {
        const res = await fetch("/api/account/delete-request");
        const json = await res.json().catch(() => ({}));
        if (active && json.request) setDeletionRequest(json.request);
      } catch {
        // Ignore
      }
    }
    loadSecurityData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!canManageBusiness) return;
    let active = true;
    async function loadLogs() {
      setAuditLoading(true);
      try {
        const res = await fetch(
          `/api/audit-logs?action=${encodeURIComponent(auditFilter)}`
        );
        const json = await res.json().catch(() => ({}));
        if (active && Array.isArray(json.logs)) {
          setAuditLogs(json.logs);
        }
      } finally {
        if (active) setAuditLoading(false);
      }
    }
    loadLogs();
    return () => {
      active = false;
    };
  }, [canManageBusiness, auditFilter]);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      onToast("err", "Kata sandi baru minimal 8 karakter.");
      return;
    }
    setPwSaving(true);
    try {
      const supabase = createClient();
      const { error: reauthErr } = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: oldPassword,
      });
      if (reauthErr) {
        onToast("err", "Kata sandi lama tidak sesuai.");
        return;
      }
      const { error: updErr } = await supabase.auth.updateUser({ password: newPassword });
      if (updErr) {
        onToast("err", toUserErrorMessage(updErr, "Gagal mengganti kata sandi."));
        return;
      }
      setOldPassword("");
      setNewPassword("");
      onToast("ok", "Kata sandi berhasil diperbarui.");
    } finally {
      setPwSaving(false);
    }
  }

  async function handleChangeEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setEmailSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ email: newEmail.trim() });
      if (error) {
        onToast("err", toUserErrorMessage(error, "Gagal mengajukan perubahan email."));
        return;
      }
      setNewEmail("");
      onToast("ok", "Tautan verifikasi sudah dikirim ke email baru Anda.");
    } finally {
      setEmailSaving(false);
    }
  }

  async function handleStart2FA() {
    setTotpBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });
      if (error || !data) {
        onToast("err", toUserErrorMessage(error, "Gagal mengaktifkan 2FA."));
        return;
      }
      setTotpFactorId(data.id);
      setTotpQr(data.totp.qr_code);
      setTotpSecret(data.totp.secret);
    } finally {
      setTotpBusy(false);
    }
  }

  async function handleVerify2FA(e: React.FormEvent) {
    e.preventDefault();
    if (!totpFactorId || totpCode.length !== 6) return;
    setTotpBusy(true);
    try {
      const supabase = createClient();
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
        factorId: totpFactorId,
      });
      if (chErr || !challenge) {
        onToast("err", "Gagal memverifikasi kode 2FA.");
        return;
      }
      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId: totpFactorId,
        challengeId: challenge.id,
        code: totpCode,
      });
      if (verErr) {
        onToast("err", "Kode 2FA tidak cocok. Coba lagi.");
        return;
      }
      setHasVerified2FA(true);
      setTotpQr(null);
      setTotpSecret(null);
      setTotpCode("");
      onToast("ok", "Autentikasi dua faktor (2FA) berhasil diaktifkan.");
    } finally {
      setTotpBusy(false);
    }
  }

  async function handleDisable2FA() {
    if (!totpFactorId) return;
    setTotpBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.unenroll({ factorId: totpFactorId });
      if (error) {
        onToast("err", toUserErrorMessage(error, "Gagal menonaktifkan 2FA."));
        return;
      }
      setHasVerified2FA(false);
      setTotpFactorId(null);
      onToast("ok", "2FA berhasil dinonaktifkan.");
    } finally {
      setTotpBusy(false);
    }
  }

  async function handleBackupFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      setBackupPreview({
        products: Array.isArray(parsed.products) ? parsed.products : [],
        customers: Array.isArray(parsed.customers) ? parsed.customers : [],
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
        raw: parsed,
      });
    } catch {
      onToast("err", "File JSON tidak dapat dibaca.");
    } finally {
      e.target.value = "";
    }
  }

  async function handleConfirmRestore() {
    if (!backupPreview) return;
    setRestoring(true);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(backupPreview.raw),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast("err", data.error ?? "Gagal memulihkan backup.");
        return;
      }
      setBackupPreview(null);
      onToast(
        "ok",
        `Backup dipulihkan: ${data.restored.products} produk, ${data.restored.customers} pelanggan, ${data.restored.expenses} pengeluaran.`
      );
      router.refresh();
    } finally {
      setRestoring(false);
    }
  }

  async function handleTransferOwnership(e: React.FormEvent) {
    e.preventDefault();
    setTransferBusy(true);
    try {
      const res = await fetch("/api/businesses/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetMemberId: transferTarget,
          confirmBusinessName: transferConfirm,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast("err", data.error ?? "Gagal mentransfer kepemilikan.");
        return;
      }
      onToast("ok", "Kepemilikan berhasil ditransfer. Peran Anda sekarang Admin.");
      setTransferConfirm("");
      router.refresh();
    } finally {
      setTransferBusy(false);
    }
  }

  async function handleDeleteBusiness(e: React.FormEvent) {
    e.preventDefault();
    setDeleteBizBusy(true);
    try {
      const res = await fetch("/api/businesses", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: business.id, confirmName: deleteBizConfirm }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast("err", data.error ?? "Gagal menghapus usaha.");
        return;
      }
      window.location.assign("/dashboard");
    } finally {
      setDeleteBizBusy(false);
    }
  }

  async function handleRequestAccountDeletion(e: React.FormEvent) {
    e.preventDefault();
    setDeleteAccBusy(true);
    try {
      const res = await fetch("/api/account/delete-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmText: deleteAccConfirm, reason: deleteAccReason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast("err", data.error ?? "Gagal mengajukan penghapusan akun.");
        return;
      }
      setDeletionRequest(data.request);
      setDeleteAccConfirm("");
      setDeleteAccReason("");
      onToast("ok", "Permintaan penghapusan akun dijadwalkan (masa tenggang 14 hari).");
    } finally {
      setDeleteAccBusy(false);
    }
  }

  async function handleCancelAccountDeletion() {
    setDeleteAccBusy(true);
    try {
      const res = await fetch("/api/account/delete-request", { method: "DELETE" });
      if (res.ok) {
        setDeletionRequest(null);
        onToast("ok", "Permintaan penghapusan akun dibatalkan.");
      }
    } finally {
      setDeleteAccBusy(false);
    }
  }

  const eligibleTransferTargets = members.filter(
    (m) => m.user_id !== currentUserId && m.role !== "owner"
  );

  return (
    <div className="space-y-6">
      {/* KEAMANAN AKUN */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-600" />
            Keamanan Akun
          </CardTitle>
          <CardDescription>
            Ganti kata sandi, ubah email login, aktifkan 2FA, dan kelola sesi perangkat Anda.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Ganti Password */}
            <form
              onSubmit={handleChangePassword}
              className="space-y-3 rounded-xl border border-slate-200 p-4"
            >
              <h3 className="text-sm font-semibold text-slate-900">Ganti Kata Sandi</h3>
              <div className="space-y-1">
                <Label htmlFor="sec-old-pw">Kata Sandi Lama</Label>
                <Input
                  id="sec-old-pw"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sec-new-pw">Kata Sandi Baru (min. 8 karakter)</Label>
                <Input
                  id="sec-new-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm" disabled={pwSaving}>
                {pwSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Perbarui Kata Sandi
              </Button>
            </form>

            {/* Ganti Email */}
            <form
              onSubmit={handleChangeEmail}
              className="space-y-3 rounded-xl border border-slate-200 p-4"
            >
              <h3 className="text-sm font-semibold text-slate-900">Ganti Email Login</h3>
              <p className="text-xs text-slate-600">
                Email saat ini: <strong>{userEmail}</strong>
              </p>
              <div className="space-y-1">
                <Label htmlFor="sec-new-email">Email Baru</Label>
                <Input
                  id="sec-new-email"
                  type="email"
                  required
                  placeholder="emailbaru@usahaanda.id"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm" variant="outline" disabled={emailSaving}>
                {emailSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Kirim Verifikasi ke Email Baru
              </Button>
            </form>
          </div>

          {/* 2FA TOTP */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Autentikasi Dua Faktor (2FA TOTP)
                </h3>
                <Badge variant={hasVerified2FA ? "default" : "secondary"}>
                  {hasVerified2FA ? "Aktif" : "Belum Aktif"}
                </Badge>
              </div>
              {hasVerified2FA ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={totpBusy}
                  onClick={handleDisable2FA}
                >
                  Nonaktifkan 2FA
                </Button>
              ) : (
                !totpQr && (
                  <Button type="button" size="sm" disabled={totpBusy} onClick={handleStart2FA}>
                    Aktifkan 2FA
                  </Button>
                )
              )}
            </div>
            {totpQr && (
              <form
                onSubmit={handleVerify2FA}
                className="flex flex-col gap-4 rounded-lg bg-slate-50 p-4 sm:flex-row sm:items-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={totpQr}
                  alt="QR Code 2FA"
                  className="h-32 w-32 rounded border border-slate-200 bg-white p-1"
                />
                <div className="space-y-2 flex-1">
                  <p className="text-xs text-slate-600">
                    Scan QR ini dengan Google Authenticator / Authy, lalu masukkan 6 digit kodenya.
                  </p>
                  {totpSecret && (
                    <p className="font-mono text-[11px] text-slate-700 break-all">
                      Kode manual: {totpSecret}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Input
                      maxLength={6}
                      placeholder="123456"
                      className="w-32 font-mono"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                    />
                    <Button type="submit" size="sm" disabled={totpBusy || totpCode.length !== 6}>
                      Verifikasi & Aktifkan
                    </Button>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Logout Sessions */}
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">Keluar dari Semua Perangkat</p>
              <p className="text-xs text-slate-600">
                Mencabut semua sesi login aktif di HP maupun komputer lain.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                const supabase = createClient();
                await supabase.auth.signOut({ scope: "global" });
                window.location.assign("/login");
              }}
            >
              <LogOut className="h-4 w-4" />
              Keluar Semua Sesi
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* RIWAYAT AKTIVITAS / AUDIT LOG */}
      {canManageBusiness && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <History className="h-4 w-4 text-emerald-600" />
                Riwayat Aktivitas Tim (Audit Log)
              </CardTitle>
              <CardDescription>
                Catatan perubahan penting seperti harga produk, pembatalan transaksi, dan hak akses.
              </CardDescription>
            </div>
            <Select
              className="h-9 w-full sm:w-56 text-xs"
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
            >
              <option value="all">Semua Aktivitas</option>
              <option value="member.role_change">Perubahan Peran</option>
              <option value="sale.void">Pembatalan Transaksi</option>
              <option value="product.price_change">Perubahan Harga Produk</option>
              <option value="business.update">Perubahan Pengaturan</option>
            </Select>
          </CardHeader>
          <CardContent>
            {auditLoading ? (
              <p className="py-6 text-center text-xs text-slate-500">Memuat riwayat...</p>
            ) : auditLogs.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Belum ada catatan aktivitas yang sesuai filter.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600">
                      <th className="px-2 pb-2 font-medium">Waktu</th>
                      <th className="px-2 pb-2 font-medium">Pelaku</th>
                      <th className="px-2 pb-2 font-medium">Aktivitas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="whitespace-nowrap px-2 py-2.5 text-slate-500">
                          {formatDateTimeID(log.created_at, business.timezone || "Asia/Jakarta")}
                        </td>
                        <td className="px-2 py-2.5 font-medium text-slate-900">
                          {log.actor_name}
                        </td>
                        <td className="px-2 py-2.5 text-slate-700">
                          {ACTION_LABELS[log.action] ?? log.action}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* PRIVASI & DATA */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-600" />
            Privasi & Ekspor / Pulihkan Data
          </CardTitle>
          <CardDescription>
            Unduh salinan data Anda kapan saja sesuai hak portabilitas data (UU PDP).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {canManageBusiness ? (
            <>
              <div className="flex flex-wrap gap-2">
                <a
                  href="/api/export"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Backup Lengkap (JSON)
                </a>
                {[
                  { id: "products", label: "CSV Produk" },
                  { id: "sales", label: "CSV Penjualan" },
                  { id: "expenses", label: "CSV Pengeluaran" },
                  { id: "customers", label: "CSV Pelanggan" },
                ].map((item) => (
                  <a
                    key={item.id}
                    href={`/api/export?format=csv&entity=${item.id}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {item.label}
                  </a>
                ))}
              </div>

              {isOwner && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Pulihkan dari Backup JSON
                      </p>
                      <p className="text-xs text-slate-600">
                        Khusus Pemilik. Anda dapat melihat pratinjau isi file sebelum memulihkan.
                      </p>
                    </div>
                    <input
                      ref={backupInputRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={handleBackupFile}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => backupInputRef.current?.click()}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Pilih File JSON
                    </Button>
                  </div>
                  {backupPreview && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-2">
                      <p className="font-semibold">Pratinjau isi backup:</p>
                      <p>
                        {backupPreview.products.length} produk · {backupPreview.customers.length}{" "}
                        pelanggan · {backupPreview.expenses.length} pengeluaran
                      </p>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={restoring}
                          onClick={handleConfirmRestore}
                        >
                          {restoring && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Konfirmasi Pulihkan
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setBackupPreview(null)}
                        >
                          Batal
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <Badge variant="secondary">Ekspor & pemulihan data khusus Pemilik / Admin</Badge>
          )}
        </CardContent>
      </Card>

      {/* ZONA BERBAHAYA */}
      <Card className="border-rose-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-rose-700">
            <AlertTriangle className="h-4 w-4" />
            Zona Berbahaya
          </CardTitle>
          <CardDescription>
            Tindakan di bawah bersifat permanen atau berdampak besar pada akses usaha/akun Anda.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {isOwner && (
            <>
              {/* Transfer Ownership */}
              <form
                onSubmit={handleTransferOwnership}
                className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4"
              >
                <p className="text-sm font-semibold text-slate-900">Transfer Kepemilikan Usaha</p>
                <p className="text-xs text-slate-600">
                  Pemilik baru akan memegang kendali penuh, dan peran Anda otomatis turun menjadi Admin.
                </p>
                {eligibleTransferTargets.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Undang minimal 1 anggota lain terlebih dahulu untuk mentransfer kepemilikan.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Select
                      required
                      value={transferTarget}
                      onChange={(e) => setTransferTarget(e.target.value)}
                    >
                      <option value="">Pilih anggota tujuan...</option>
                      {eligibleTransferTargets.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.profiles?.full_name || m.profiles?.email || "Anggota"}
                        </option>
                      ))}
                    </Select>
                    <Input
                      required
                      placeholder={`Ketik "${business.name}"`}
                      value={transferConfirm}
                      onChange={(e) => setTransferConfirm(e.target.value)}
                    />
                    <Button type="submit" variant="outline" disabled={transferBusy}>
                      {transferBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Transfer Kepemilikan
                    </Button>
                  </div>
                )}
              </form>

              {/* Delete Business */}
              <form
                onSubmit={handleDeleteBusiness}
                className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/50 p-4"
              >
                <p className="text-sm font-semibold text-rose-800">
                  Hapus Usaha &ldquo;{business.name}&rdquo;
                </p>
                <p className="text-xs text-rose-700">
                  Seluruh produk, transaksi, pelanggan, dan laporan usaha ini akan dihapus permanen.
                  Usaha lain di akun Anda tidak ikut terhapus.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    required
                    placeholder={`Ketik "${business.name}" untuk konfirmasi`}
                    value={deleteBizConfirm}
                    onChange={(e) => setDeleteBizConfirm(e.target.value)}
                    className="bg-white"
                  />
                  <Button
                    type="submit"
                    variant="destructive"
                    disabled={
                      deleteBizBusy ||
                      deleteBizConfirm.trim().toLowerCase() !== business.name.trim().toLowerCase()
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                    Hapus Usaha
                  </Button>
                </div>
              </form>
            </>
          )}

          {/* Delete Account (UU PDP) */}
          <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
            <p className="text-sm font-semibold text-rose-800">
              Hapus Akun & Data Pribadi (UU PDP)
            </p>
            <p className="text-xs text-rose-700">
              Permintaan penghapusan memiliki masa tenggang <strong>14 hari</strong> sebelum data
              pribadi dihapus permanen. Anda dapat membatalkannya kapan saja selama masa tenggang.
            </p>
            {deletionRequest ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs">
                <span>
                  Akun dijadwalkan dihapus pada{" "}
                  <strong>{formatDateTimeID(deletionRequest.scheduled_for)}</strong>.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={deleteAccBusy}
                  onClick={handleCancelAccountDeletion}
                >
                  Batalkan Penghapusan
                </Button>
              </div>
            ) : (
              <form onSubmit={handleRequestAccountDeletion} className="space-y-2">
                <Input
                  placeholder="Alasan (opsional)"
                  value={deleteAccReason}
                  onChange={(e) => setDeleteAccReason(e.target.value)}
                  className="bg-white"
                />
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    required
                    placeholder='Ketik "HAPUS AKUN" untuk konfirmasi'
                    value={deleteAccConfirm}
                    onChange={(e) => setDeleteAccConfirm(e.target.value)}
                    className="bg-white"
                  />
                  <Button
                    type="submit"
                    variant="destructive"
                    disabled={
                      deleteAccBusy || deleteAccConfirm.trim().toUpperCase() !== "HAPUS AKUN"
                    }
                  >
                    Ajukan Hapus Akun
                  </Button>
                </div>
              </form>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
