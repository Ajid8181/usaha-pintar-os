"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  RefreshCw,
  Save,
  Sliders,
  Trash2,
  UserPlus,
} from "lucide-react";
import { ReceiptPreview } from "@/components/receipt-preview";
import { SettingsSecurityPanel } from "@/components/settings-security-panel";
import { normalizeIndonesianPhone } from "@/lib/phone";
import { ASSIGNABLE_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/rbac";
import {
  BUSINESS_CATEGORY_OPTIONS,
  CONFIGURABLE_PAYMENT_METHODS,
  DAY_SCHEDULE,
  TIMEZONE_OPTIONS,
  mergeLoyaltySettings,
  mergeOperatingHours,
  mergePaymentSettings,
  mergeReceiptSettings,
  type ConfigurablePaymentKey,
  type DayKey,
} from "@/lib/settings-types";
import { formatDateID } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { Business, BusinessMember, BusinessRole, Profile } from "@/types/database";

interface SettingsManagerProps {
  profile: Profile | null;
  currentUserId: string;
  userEmail: string;
  business: Business;
  role: BusinessRole;
  initialMembers: BusinessMember[];
  canManageBusiness: boolean;
  canManageMembers: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function splitBusinessCategory(category: string): { selected: string; custom: string } {
  const isPreset = (BUSINESS_CATEGORY_OPTIONS as readonly string[]).includes(category);
  if (isPreset && category !== "Lainnya") {
    return { selected: category, custom: "" };
  }
  if (category === "Lainnya") {
    return { selected: "Lainnya", custom: "" };
  }
  return { selected: "Lainnya", custom: category };
}

export function SettingsManager({
  profile,
  currentUserId,
  userEmail,
  business,
  role,
  initialMembers,
  canManageBusiness,
  canManageMembers,
}: SettingsManagerProps) {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  function showToast(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  }

  // ===== 1. Profile State =====
  const initialProfileSnapshot = useMemo(
    () => ({
      fullName: profile?.full_name ?? "",
      phone: profile?.phone ?? "",
      avatarUrl: profile?.avatar_url ?? null,
    }),
    [profile]
  );
  const [fullName, setFullName] = useState(initialProfileSnapshot.fullName);
  const [userPhone, setUserPhone] = useState(initialProfileSnapshot.phone);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialProfileSnapshot.avatarUrl);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const isProfileDirty =
    fullName.trim() !== initialProfileSnapshot.fullName.trim() ||
    normalizeIndonesianPhone(userPhone) !== normalizeIndonesianPhone(initialProfileSnapshot.phone) ||
    avatarUrl !== initialProfileSnapshot.avatarUrl;

  // ===== 2. Business Profile State =====
  const initialCat = useMemo(() => splitBusinessCategory(business.category), [business.category]);
  const [bizName, setBizName] = useState(business.name);
  const [bizCatSelect, setBizCatSelect] = useState(initialCat.selected);
  const [bizCatCustom, setBizCatCustom] = useState(initialCat.custom);
  const [bizPhone, setBizPhone] = useState(business.phone);
  const [bizAddress, setBizAddress] = useState(business.address);
  const [bizLogoUrl, setBizLogoUrl] = useState<string | null>(business.logo_url ?? null);
  const [bizTimezone, setBizTimezone] = useState(business.timezone || "Asia/Jakarta");
  const [operatingHours, setOperatingHours] = useState(() =>
    mergeOperatingHours(business.operating_hours)
  );
  const [logoUploading, setLogoUploading] = useState(false);
  const [bizSaving, setBizSaving] = useState(false);
  const [bizMsg, setBizMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // ===== 3. Operational Settings State =====
  const [receiptSettings, setReceiptSettings] = useState(() =>
    mergeReceiptSettings(business.receipt_settings)
  );
  const [taxEnabled, setTaxEnabled] = useState(Boolean(business.tax_enabled));
  const [taxLabel, setTaxLabel] = useState(business.tax_label || "Pajak");
  const [taxPercent, setTaxPercent] = useState(String(business.tax_percent ?? 0));
  const [lowStockThreshold, setLowStockThreshold] = useState(
    String(business.low_stock_threshold ?? 5)
  );
  const [paymentSettings, setPaymentSettings] = useState(() =>
    mergePaymentSettings(business.payment_settings)
  );
  const [loyaltySettings, setLoyaltySettings] = useState(() =>
    mergeLoyaltySettings(business.loyalty_settings)
  );
  const [opsSaving, setOpsSaving] = useState(false);
  const [opsMsg, setOpsMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Warn user before leaving page with unsaved profile changes
  useEffect(() => {
    if (!isProfileDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isProfileDirty]);

  // Members & Invitations state
  const [members, setMembers] = useState<BusinessMember[]>(initialMembers);
  const [pendingInvites, setPendingInvites] = useState<
    Array<{ id: string; email: string; role: BusinessRole; token: string; expires_at: string }>
  >([]);
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Exclude<BusinessRole, "owner">>("cashier");
  const [inviting, setInviting] = useState(false);
  const [memberMsg, setMemberMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (!canManageMembers) return;
    let active = true;
    fetch("/api/invitations")
      .then((r) => r.json())
      .then((json) => {
        if (active && Array.isArray(json.invitations)) {
          setPendingInvites(json.invitations);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [canManageMembers]);

  async function handleUploadImage(kind: "avatar" | "logo", file: File) {
    if (kind === "avatar") setAvatarUploading(true);
    else setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);
      if (kind === "logo") fd.append("businessId", business.id);

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        showToast("err", data.error ?? "Gagal mengunggah gambar.");
        return;
      }
      if (kind === "avatar") {
        setAvatarUrl(data.url);
        showToast("ok", "Foto profil siap disimpan. Klik Simpan Profil.");
      } else {
        setBizLogoUrl(data.url);
        showToast("ok", "Logo usaha siap disimpan. Klik Simpan Profil Bisnis.");
      }
    } catch {
      showToast("err", "Koneksi terganggu saat mengunggah gambar.");
    } finally {
      if (kind === "avatar") setAvatarUploading(false);
      else setLogoUploading(false);
    }
  }

  async function handleRemoveImage(kind: "avatar" | "logo") {
    const currentUrl = kind === "avatar" ? avatarUrl : bizLogoUrl;
    if (!currentUrl) return;
    if (kind === "avatar") setAvatarUploading(true);
    else setLogoUploading(true);

    try {
      const res = await fetch("/api/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          url: currentUrl,
          ...(kind === "logo" ? { businessId: business.id } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(
          "err",
          data.error ??
            (kind === "avatar"
              ? "Gagal menghapus foto profil."
              : "Gagal menghapus foto/logo usaha.")
        );
        return;
      }

      if (kind === "avatar") {
        setAvatarUrl(null);
        showToast("ok", "Foto profil berhasil dihapus.");
      } else {
        setBizLogoUrl(null);
        showToast("ok", "Foto/logo usaha berhasil dihapus.");
      }
      router.refresh();
    } catch {
      showToast("err", "Koneksi terganggu saat menghapus gambar.");
    } finally {
      if (kind === "avatar") setAvatarUploading(false);
      else setLogoUploading(false);
    }
  }

  async function handleSaveProfile(e?: React.FormEvent) {
    e?.preventDefault();
    if (profileSaving || !isProfileDirty) return;
    setProfileSaving(true);
    setProfileMsg(null);
    const normalizedPhone = normalizeIndonesianPhone(userPhone);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: normalizedPhone,
          avatar_url: avatarUrl,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error ?? "Gagal menyimpan profil akun. Silakan coba lagi.";
        setProfileMsg({ type: "err", text: msg });
        showToast("err", msg);
        return;
      }
      setUserPhone(data.profile?.phone ?? normalizedPhone);
      setProfileMsg({ type: "ok", text: "Profil akun berhasil disimpan." });
      showToast("ok", "Profil akun berhasil disimpan.");
      setMembers((prev) =>
        prev.map((m) =>
          m.user_id === currentUserId
            ? {
                ...m,
                profiles: {
                  id: currentUserId,
                  full_name: data.profile?.full_name || fullName.trim(),
                  email: m.profiles?.email || userEmail,
                  phone: data.profile?.phone ?? normalizedPhone,
                },
              }
            : m
        )
      );
      router.refresh();
    } catch {
      const msg = "Koneksi internet sedang terganggu. Silakan coba lagi.";
      setProfileMsg({ type: "err", text: msg });
      showToast("err", msg);
    } finally {
      setProfileSaving(false);
    }
  }

  async function saveBusinessPayload(
    extra: Record<string, unknown>,
    setMsg: (m: { type: "ok" | "err"; text: string } | null) => void,
    setBusy: (b: boolean) => void,
    okText: string
  ) {
    setBusy(true);
    setMsg(null);
    const effectiveCategory =
      bizCatSelect === "Lainnya" ? bizCatCustom.trim() || "Lainnya" : bizCatSelect;
    const normalizedPhone = normalizeIndonesianPhone(bizPhone);
    try {
      const res = await fetch("/api/businesses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: business.id,
          name: bizName.trim(),
          category: effectiveCategory,
          phone: normalizedPhone,
          address: bizAddress.trim(),
          ...extra,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error ?? "Gagal menyimpan pengaturan usaha. Silakan coba lagi.";
        setMsg({ type: "err", text: msg });
        showToast("err", msg);
        return;
      }
      setBizPhone(data.business?.phone ?? normalizedPhone);
      setMsg({ type: "ok", text: okText });
      showToast("ok", okText);
      router.refresh();
    } catch {
      const msg = "Koneksi internet sedang terganggu. Silakan coba lagi.";
      setMsg({ type: "err", text: msg });
      showToast("err", msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveBusiness(e?: React.FormEvent) {
    e?.preventDefault();
    if (bizSaving || !canManageBusiness) return;
    await saveBusinessPayload(
      {
        logo_url: bizLogoUrl,
        timezone: bizTimezone,
        operating_hours: operatingHours,
      },
      setBizMsg,
      setBizSaving,
      "Profil bisnis berhasil diperbarui."
    );
  }

  async function handleSaveOperational(e?: React.FormEvent) {
    e?.preventDefault();
    if (opsSaving || !canManageBusiness) return;
    await saveBusinessPayload(
      {
        receipt_settings: receiptSettings,
        tax_enabled: taxEnabled,
        tax_label: taxLabel.trim() || "Pajak",
        tax_percent: Math.min(100, Math.max(0, Number(taxPercent) || 0)),
        low_stock_threshold: Math.max(0, Math.round(Number(lowStockThreshold) || 0)),
        payment_settings: paymentSettings,
        loyalty_settings: loyaltySettings,
      },
      setOpsMsg,
      setOpsSaving,
      "Pengaturan operasional berhasil disimpan."
    );
  }

  function togglePaymentMethod(key: ConfigurablePaymentKey) {
    setPaymentSettings((prev) => {
      const exists = prev.enabled_methods.includes(key);
      if (exists && prev.enabled_methods.length <= 1) {
        return prev; // Keep at least 1 method active
      }
      const next = exists
        ? prev.enabled_methods.filter((m) => m !== key)
        : [...prev.enabled_methods, key];
      return { ...prev, enabled_methods: next };
    });
  }

  async function handleInviteMember(e: React.FormEvent) {
    e.preventDefault();
    setInviting(true);
    setMemberMsg(null);
    setLastInviteUrl(null);
    try {
      const res = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMemberMsg({ type: "err", text: data.error ?? "Gagal membuat undangan." });
        showToast("err", data.error ?? "Gagal membuat undangan.");
        return;
      }
      setInviteEmail("");
      setLastInviteUrl(data.inviteUrl ?? null);
      if (data.invitation) {
        setPendingInvites((prev) => [
          data.invitation,
          ...prev.filter((p) => p.email !== data.invitation.email),
        ]);
      }
      setMemberMsg({
        type: "ok",
        text: "Tautan undangan dibuat (berlaku 7 hari). Salin atau kirim lewat WhatsApp.",
      });
      showToast("ok", "Tautan undangan berhasil dibuat!");
    } finally {
      setInviting(false);
    }
  }

  async function handleResendInvite(id: string) {
    const res = await fetch(`/api/invitations/${id}`, { method: "PATCH" });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.inviteUrl) {
      setLastInviteUrl(data.inviteUrl);
      setPendingInvites((prev) =>
        prev.map((inv) => (inv.id === id ? data.invitation : inv))
      );
      showToast("ok", "Masa berlaku undangan diperpanjang 7 hari.");
    }
  }

  async function handleRevokeInvite(id: string) {
    const res = await fetch(`/api/invitations/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPendingInvites((prev) => prev.filter((inv) => inv.id !== id));
      showToast("ok", "Undangan dibatalkan.");
    }
  }

  async function handleRoleChange(memberId: string, newRole: string) {
    const res = await fetch(`/api/members/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    });
    if (res.ok) {
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, role: newRole as BusinessRole } : m))
      );
      showToast("ok", "Peran anggota berhasil diperbarui.");
      router.refresh();
    } else {
      showToast("err", "Gagal mengubah peran anggota.");
    }
  }

  async function handleRemoveMember(memberId: string) {
    const res = await fetch(`/api/members/${memberId}`, { method: "DELETE" });
    if (res.ok) {
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      showToast("ok", "Anggota telah dikeluarkan dari usaha.");
      router.refresh();
    } else {
      showToast("err", "Gagal mengeluarkan anggota.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          role={toast.type === "err" ? "alert" : "status"}
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.type === "err"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-600 text-white"
          }`}
        >
          {toast.type === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{toast.text}</span>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pengaturan Akun, Bisnis & Tim
        </h1>
        <p className="text-sm text-slate-600">
          Peran Anda saat ini di {business.name}: <strong>{ROLE_LABELS[role]}</strong>
          {!canManageBusiness && " (mode baca-saja untuk pengaturan usaha)"}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Account Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Profil Saya</CardTitle>
            <CardDescription>{userEmail}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {profileMsg && (
                <div
                  role={profileMsg.type === "err" ? "alert" : "status"}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                    profileMsg.type === "err"
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800"
                  }`}
                >
                  <span>{profileMsg.text}</span>
                  {profileMsg.type === "err" && (
                    <button
                      type="button"
                      onClick={() => handleSaveProfile()}
                      className="shrink-0 font-semibold underline cursor-pointer"
                    >
                      Coba Lagi
                    </button>
                  )}
                </div>
              )}

              {/* Avatar square crop preview & upload */}
              <div className="flex items-center gap-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-emerald-100 flex items-center justify-center">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt="Foto profil"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-lg font-bold text-emerald-800">
                      {getInitials(fullName || userEmail)}
                    </span>
                  )}
                </div>
                <div className="space-y-1.5">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadImage("avatar", f);
                      e.target.value = "";
                    }}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={avatarUploading}
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      {avatarUploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Camera className="h-3.5 w-3.5" />
                      )}
                      {avatarUrl ? "Ganti Foto" : "Unggah Foto"}
                    </Button>
                    {avatarUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={avatarUploading}
                        onClick={() => handleRemoveImage("avatar")}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus Foto
                      </Button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Format PNG/JPG/WebP, maks 2 MB (otomatis dipotong persegi).
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="u-name">Nama Lengkap</Label>
                <Input
                  id="u-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="u-phone">No. HP / WhatsApp</Label>
                <Input
                  id="u-phone"
                  type="tel"
                  placeholder="081234567890"
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value)}
                />
                <p className="text-[11px] text-slate-500">
                  Otomatis disimpan sebagai format internasional (628xx) untuk keperluan pemulihan
                  & informasi akun.
                </p>
              </div>

              <Button type="submit" disabled={profileSaving || !isProfileDirty}>
                {profileSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {isProfileDirty ? "Simpan Profil" : "Tidak Ada Perubahan"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 2. Business Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Profil Bisnis Aktif</CardTitle>
            <CardDescription>
              {canManageBusiness
                ? "Logo, kategori, kontak, jam buka, dan zona waktu usaha"
                : "Hanya Pemilik atau Admin yang dapat mengubah profil usaha"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveBusiness} className="space-y-4">
              {bizMsg && (
                <div
                  role={bizMsg.type === "err" ? "alert" : "status"}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                    bizMsg.type === "err"
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800"
                  }`}
                >
                  <span>{bizMsg.text}</span>
                  {bizMsg.type === "err" && (
                    <button
                      type="button"
                      onClick={() => handleSaveBusiness()}
                      className="shrink-0 font-semibold underline cursor-pointer"
                    >
                      Coba Lagi
                    </button>
                  )}
                </div>
              )}

              {/* Business Logo Upload */}
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center">
                  {bizLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={bizLogoUrl}
                      alt="Logo usaha"
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <span className="text-xs font-bold text-slate-500">
                      {getInitials(bizName)}
                    </span>
                  )}
                </div>
                {canManageBusiness && (
                  <div className="space-y-1">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadImage("logo", f);
                        e.target.value = "";
                      }}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={logoUploading}
                        onClick={() => logoInputRef.current?.click()}
                      >
                        {logoUploading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Camera className="h-3.5 w-3.5" />
                        )}
                        {bizLogoUrl ? "Ganti Logo Usaha" : "Unggah Logo Usaha"}
                      </Button>
                      {bizLogoUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={logoUploading}
                          onClick={() => handleRemoveImage("logo")}
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus Logo
                        </Button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Tampil di sidebar dan struk transaksi.
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="b-name">Nama Usaha</Label>
                <Input
                  id="b-name"
                  required
                  disabled={!canManageBusiness}
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="b-cat">Kategori Usaha</Label>
                  <Select
                    id="b-cat"
                    disabled={!canManageBusiness}
                    value={bizCatSelect}
                    onChange={(e) => setBizCatSelect(e.target.value)}
                  >
                    {BUSINESS_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="b-phone">Telepon / WhatsApp Usaha</Label>
                  <Input
                    id="b-phone"
                    type="tel"
                    disabled={!canManageBusiness}
                    placeholder="081234567890"
                    value={bizPhone}
                    onChange={(e) => setBizPhone(e.target.value)}
                  />
                </div>
              </div>

              {bizCatSelect === "Lainnya" && (
                <div className="space-y-1.5">
                  <Label htmlFor="b-cat-custom">Sebutkan Kategori Usaha</Label>
                  <Input
                    id="b-cat-custom"
                    disabled={!canManageBusiness}
                    placeholder="Contoh: Laundry, Bengkel, Florist"
                    value={bizCatCustom}
                    onChange={(e) => setBizCatCustom(e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="b-addr">Alamat Lengkap</Label>
                <Input
                  id="b-addr"
                  disabled={!canManageBusiness}
                  value={bizAddress}
                  onChange={(e) => setBizAddress(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="b-tz">Zona Waktu (Batas Hari Laporan)</Label>
                <Select
                  id="b-tz"
                  disabled={!canManageBusiness}
                  value={bizTimezone}
                  onChange={(e) => setBizTimezone(e.target.value)}
                >
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Operating Hours */}
              <div className="space-y-2">
                <Label>Jam Operasional</Label>
                <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {DAY_SCHEDULE.map(({ key, label }) => {
                    const day = operatingHours[key as DayKey];
                    return (
                      <div
                        key={key}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <span className="w-16 font-medium text-slate-700">{label}</span>
                        <label className="flex items-center gap-1.5 text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={!canManageBusiness}
                            checked={day.closed}
                            onChange={(e) =>
                              setOperatingHours((prev) => ({
                                ...prev,
                                [key]: { ...day, closed: e.target.checked },
                              }))
                            }
                            className="accent-emerald-600"
                          />
                          Tutup
                        </label>
                        {!day.closed && (
                          <div className="flex items-center gap-1">
                            <Input
                              type="time"
                              disabled={!canManageBusiness}
                              value={day.open}
                              onChange={(e) =>
                                setOperatingHours((prev) => ({
                                  ...prev,
                                  [key]: { ...day, open: e.target.value },
                                }))
                              }
                              className="h-7 w-[92px] px-2 text-xs"
                            />
                            <span className="text-slate-400">–</span>
                            <Input
                              type="time"
                              disabled={!canManageBusiness}
                              value={day.close}
                              onChange={(e) =>
                                setOperatingHours((prev) => ({
                                  ...prev,
                                  [key]: { ...day, close: e.target.value },
                                }))
                              }
                              className="h-7 w-[92px] px-2 text-xs"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {canManageBusiness && (
                <Button type="submit" disabled={bizSaving}>
                  {bizSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Simpan Profil Bisnis
                </Button>
              )}
            </form>
          </CardContent>
        </Card>
      </div>

      {/* 3. Operational Settings (Owner/Admin editable, others read-only) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-emerald-600" />
            Pengaturan Operasional
          </CardTitle>
          <CardDescription>
            {canManageBusiness
              ? "Atur tampilan struk, pajak/service, batas stok menipis, metode bayar, dan poin loyalitas."
              : "Mode baca-saja — hanya Pemilik atau Admin yang dapat mengubah pengaturan operasional."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveOperational} className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              {opsMsg && (
                <div
                  role={opsMsg.type === "err" ? "alert" : "status"}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                    opsMsg.type === "err"
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800"
                  }`}
                >
                  <span>{opsMsg.text}</span>
                </div>
              )}

              {/* Struk Settings */}
              <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Struk Penjualan</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="r-width">Lebar Printer Thermal</Label>
                    <Select
                      id="r-width"
                      disabled={!canManageBusiness}
                      value={receiptSettings.width}
                      onChange={(e) =>
                        setReceiptSettings((prev) => ({
                          ...prev,
                          width: e.target.value === "80mm" ? "80mm" : "58mm",
                        }))
                      }
                    >
                      <option value="58mm">58 mm (Kecil)</option>
                      <option value="80mm">80 mm (Lebar)</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="r-footer">Teks Footer Struk</Label>
                    <Input
                      id="r-footer"
                      disabled={!canManageBusiness}
                      value={receiptSettings.footer_text}
                      onChange={(e) =>
                        setReceiptSettings((prev) => ({ ...prev, footer_text: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-slate-700">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canManageBusiness}
                      checked={receiptSettings.show_logo}
                      onChange={(e) =>
                        setReceiptSettings((prev) => ({ ...prev, show_logo: e.target.checked }))
                      }
                      className="accent-emerald-600"
                    />
                    Tampilkan Logo
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canManageBusiness}
                      checked={receiptSettings.show_cashier}
                      onChange={(e) =>
                        setReceiptSettings((prev) => ({ ...prev, show_cashier: e.target.checked }))
                      }
                      className="accent-emerald-600"
                    />
                    Tampilkan Nama Kasir
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canManageBusiness}
                      checked={receiptSettings.show_customer}
                      onChange={(e) =>
                        setReceiptSettings((prev) => ({ ...prev, show_customer: e.target.checked }))
                      }
                      className="accent-emerald-600"
                    />
                    Tampilkan Nama Pelanggan
                  </label>
                </div>
              </div>

              {/* Tax / Service Charge & Stock Threshold */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">Pajak / Service Charge</h3>
                    <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canManageBusiness}
                        checked={taxEnabled}
                        onChange={(e) => setTaxEnabled(e.target.checked)}
                        className="accent-emerald-600"
                      />
                      Aktif
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <Label htmlFor="t-label">Label</Label>
                      <Input
                        id="t-label"
                        disabled={!canManageBusiness}
                        value={taxLabel}
                        onChange={(e) => setTaxLabel(e.target.value)}
                        placeholder="Pajak / Service"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="t-pct">Persen (%)</Label>
                      <Input
                        id="t-pct"
                        type="number"
                        min={0}
                        max={100}
                        step="0.5"
                        disabled={!canManageBusiness}
                        value={taxPercent}
                        onChange={(e) => setTaxPercent(e.target.value)}
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Tampil sebagai baris terpisah di struk. Bersifat estimasi — bukan nasihat pajak resmi.
                  </p>
                </div>

                <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <h3 className="text-sm font-semibold text-slate-900">Batas Stok Menipis Global</h3>
                  <div className="space-y-1">
                    <Label htmlFor="low-stock">Default Peringatan (pcs)</Label>
                    <Input
                      id="low-stock"
                      type="number"
                      min={0}
                      disabled={!canManageBusiness}
                      value={lowStockThreshold}
                      onChange={(e) => setLowStockThreshold(e.target.value)}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Bisa ditimpa per produk melalui kolom Stok Minimum di menu Produk.
                  </p>
                </div>
              </div>

              {/* Payment Methods & Info */}
              <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Metode Pembayaran Aktif</h3>
                <div className="flex flex-wrap gap-3 text-xs text-slate-700">
                  {CONFIGURABLE_PAYMENT_METHODS.map((m) => (
                    <label key={m.key} className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canManageBusiness}
                        checked={paymentSettings.enabled_methods.includes(m.key)}
                        onChange={() => togglePaymentMethod(m.key)}
                        className="accent-emerald-600"
                      />
                      {m.label}
                    </label>
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-3 pt-1">
                  <div className="space-y-1">
                    <Label htmlFor="pay-bank">Nama Bank / QRIS</Label>
                    <Input
                      id="pay-bank"
                      disabled={!canManageBusiness}
                      placeholder="BCA / Mandiri / QRIS"
                      value={paymentSettings.bank_name}
                      onChange={(e) =>
                        setPaymentSettings((prev) => ({ ...prev, bank_name: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="pay-num">No. Rekening</Label>
                    <Input
                      id="pay-num"
                      disabled={!canManageBusiness}
                      placeholder="1234567890"
                      value={paymentSettings.account_number}
                      onChange={(e) =>
                        setPaymentSettings((prev) => ({ ...prev, account_number: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="pay-name">Atas Nama</Label>
                    <Input
                      id="pay-name"
                      disabled={!canManageBusiness}
                      placeholder="Nama pemilik rekening"
                      value={paymentSettings.account_name}
                      onChange={(e) =>
                        setPaymentSettings((prev) => ({ ...prev, account_name: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Loyalty Points */}
              <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Poin Loyalitas Pelanggan</h3>
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canManageBusiness}
                      checked={loyaltySettings.enabled}
                      onChange={(e) =>
                        setLoyaltySettings((prev) => ({ ...prev, enabled: e.target.checked }))
                      }
                      className="accent-emerald-600"
                    />
                    Aktif
                  </label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="loy-earn">1 Poin Setiap Belanja (Rp)</Label>
                    <Input
                      id="loy-earn"
                      type="number"
                      min={100}
                      disabled={!canManageBusiness}
                      value={loyaltySettings.amount_per_point}
                      onChange={(e) =>
                        setLoyaltySettings((prev) => ({
                          ...prev,
                          amount_per_point: Number(e.target.value) || 0,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="loy-val">Nilai Tukar 1 Poin (Rp)</Label>
                    <Input
                      id="loy-val"
                      type="number"
                      min={0}
                      disabled={!canManageBusiness}
                      value={loyaltySettings.point_value}
                      onChange={(e) =>
                        setLoyaltySettings((prev) => ({
                          ...prev,
                          point_value: Number(e.target.value) || 0,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              {canManageBusiness && (
                <Button type="submit" disabled={opsSaving}>
                  {opsSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Simpan Pengaturan Operasional
                </Button>
              )}
            </div>

            {/* Live Receipt Preview */}
            <div>
              <ReceiptPreview
                businessName={bizName}
                businessAddress={bizAddress}
                businessPhone={bizPhone}
                logoUrl={bizLogoUrl}
                receiptSettings={receiptSettings}
                taxEnabled={taxEnabled}
                taxLabel={taxLabel}
                taxPercent={Number(taxPercent) || 0}
                paymentSettings={paymentSettings}
              />
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 4. Team & RBAC */}
      <Card>
        <CardHeader>
          <CardTitle>Anggota Tim & Kontrol Akses (RBAC)</CardTitle>
          <CardDescription>
            Undang pengguna yang sudah terdaftar di Usaha Pintar OS untuk berkolaborasi di{" "}
            <strong>{business.name}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {canManageMembers && (
            <form
              onSubmit={handleInviteMember}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-end"
            >
              {memberMsg && (
                <div
                  className={`sm:hidden rounded-lg px-3 py-2 text-xs ${
                    memberMsg.type === "ok"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {memberMsg.text}
                </div>
              )}
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="inv-email">Email Pengguna</Label>
                <Input
                  id="inv-email"
                  type="email"
                  required
                  placeholder="kasir@usahaanda.id"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>
              <div className="w-full space-y-1.5 sm:w-44">
                <Label htmlFor="inv-role">Peran (Role)</Label>
                <Select
                  id="inv-role"
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as Exclude<BusinessRole, "owner">)
                  }
                >
                  {ASSIGNABLE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </Select>
              </div>
              <Button type="submit" disabled={inviting}>
                {inviting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                Buat Undangan
              </Button>
            </form>
          )}

          {lastInviteUrl && (
            <div className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-emerald-900">Tautan Undangan (7 hari)</p>
                <p className="truncate font-mono text-[11px] text-emerald-800">{lastInviteUrl}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard?.writeText(lastInviteUrl);
                    showToast("ok", "Tautan undangan disalin.");
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Salin
                </Button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Anda diundang bergabung ke ${business.name} di Usaha Pintar OS. Buka tautan ini (berlaku 7 hari): ${lastInviteUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-600">
                  <th className="px-2 pb-3 font-medium">Anggota</th>
                  <th className="px-2 pb-3 font-medium">Email</th>
                  <th className="px-2 pb-3 font-medium">Status</th>
                  <th className="px-2 pb-3 font-medium">Bergabung</th>
                  <th className="px-2 pb-3 font-medium">Role</th>
                  {canManageMembers && <th className="px-2 pb-3 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => {
                  const isSelf = m.user_id === currentUserId;
                  const memberName =
                    m.profiles?.full_name?.trim() ||
                    (m.role === "owner" ? "Pemilik" : "Anggota");
                  const memberEmail = m.profiles?.email || (isSelf ? userEmail : "-");
                  return (
                    <tr key={m.id}>
                      <td className="px-2 py-3 font-medium text-slate-900">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800"
                          >
                            {getInitials(memberName)}
                          </span>
                          <span>{memberName}</span>
                          {isSelf && <Badge variant="info">Anda</Badge>}
                        </div>
                      </td>
                      <td className="px-2 py-3 text-slate-600">{memberEmail}</td>
                      <td className="px-2 py-3">
                        <Badge variant="default">Aktif</Badge>
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-xs text-slate-500">
                        {formatDateID(m.created_at, bizTimezone)}
                      </td>
                      <td className="px-2 py-3">
                        {canManageMembers && m.role !== "owner" && !isSelf ? (
                          <Select
                            className="h-8 w-36 text-xs"
                            value={m.role}
                            onChange={(e) => handleRoleChange(m.id, e.target.value)}
                          >
                            {ASSIGNABLE_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <Badge variant={m.role === "owner" ? "default" : "secondary"}>
                            {ROLE_LABELS[m.role]}
                          </Badge>
                        )}
                      </td>
                      {canManageMembers && (
                        <td className="px-2 py-3 text-right">
                          {m.role !== "owner" && !isSelf && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m.id)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              title="Keluarkan anggota"
                              aria-label="Keluarkan anggota"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
                {pendingInvites.map((inv) => (
                  <tr key={inv.id} className="bg-amber-50/40">
                    <td className="px-2 py-3 text-slate-500 italic">Menunggu konfirmasi</td>
                    <td className="px-2 py-3 text-slate-700">{inv.email}</td>
                    <td className="px-2 py-3">
                      <Badge variant="warning">Pending</Badge>
                    </td>
                    <td className="whitespace-nowrap px-2 py-3 text-xs text-slate-500">
                      s/d {formatDateID(inv.expires_at, bizTimezone)}
                    </td>
                    <td className="px-2 py-3">
                      <Badge variant="secondary">{ROLE_LABELS[inv.role]}</Badge>
                    </td>
                    {canManageMembers && (
                      <td className="px-2 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleResendInvite(inv.id)}
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title="Perpanjang & kirim ulang"
                            aria-label="Kirim ulang undangan"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRevokeInvite(inv.id)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            title="Batalkan undangan"
                            aria-label="Batalkan undangan"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Role Reference */}
          <div className="grid gap-2 rounded-xl bg-slate-50 p-4 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(ROLE_LABELS) as BusinessRole[]).map((r) => (
              <div key={r}>
                <p className="font-semibold text-slate-800">{ROLE_LABELS[r]}</p>
                <p>{ROLE_DESCRIPTIONS[r]}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Security, Audit Logs, Privacy/Backup & Danger Zone */}
      <SettingsSecurityPanel
        business={business}
        userEmail={userEmail}
        role={role}
        currentUserId={currentUserId}
        members={members}
        canManageBusiness={canManageBusiness}
        onToast={showToast}
      />
    </div>
  );
}
