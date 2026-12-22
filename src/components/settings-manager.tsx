"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, LogOut, Save, Shield, Trash2, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ASSIGNABLE_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/rbac";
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

  // Profile state
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [userPhone, setUserPhone] = useState(profile?.phone ?? "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // Business state
  const [bizName, setBizName] = useState(business.name);
  const [bizCategory, setBizCategory] = useState(business.category);
  const [bizPhone, setBizPhone] = useState(business.phone);
  const [bizAddress, setBizAddress] = useState(business.address);
  const [bizSaving, setBizSaving] = useState(false);
  const [bizMsg, setBizMsg] = useState<string | null>(null);

  // Members state
  const [members, setMembers] = useState<BusinessMember[]>(initialMembers);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Exclude<BusinessRole, "owner">>("cashier");
  const [inviting, setInviting] = useState(false);
  const [memberMsg, setMemberMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, phone: userPhone }),
      });
      const data = await res.json();
      setProfileMsg(res.ok ? "Profil akun berhasil disimpan." : data.error ?? "Gagal menyimpan");
      if (res.ok) router.refresh();
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleSaveBusiness(e: React.FormEvent) {
    e.preventDefault();
    setBizSaving(true);
    setBizMsg(null);
    try {
      const res = await fetch("/api/businesses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: business.id,
          name: bizName,
          category: bizCategory,
          phone: bizPhone,
          address: bizAddress,
        }),
      });
      const data = await res.json();
      setBizMsg(res.ok ? "Profil bisnis berhasil diperbarui." : data.error ?? "Gagal memperbarui");
      if (res.ok) router.refresh();
    } finally {
      setBizSaving(false);
    }
  }

  async function handleInviteMember(e: React.FormEvent) {
    e.preventDefault();
    setInviting(true);
    setMemberMsg(null);
    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMemberMsg({ type: "err", text: data.error ?? "Gagal mengundang anggota" });
        return;
      }
      setInviteEmail("");
      setMemberMsg({ type: "ok", text: "Anggota tim berhasil ditambahkan." });
      const refreshed = await fetch("/api/members").then((r) => r.json());
      if (refreshed.members) setMembers(refreshed.members);
      router.refresh();
    } finally {
      setInviting(false);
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
      router.refresh();
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!confirm("Keluarkan anggota ini dari bisnis?")) return;
    const res = await fetch(`/api/members/${memberId}`, { method: "DELETE" });
    if (res.ok) {
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pengaturan Akun, Bisnis & Tim
        </h1>
        <p className="text-sm text-slate-500">
          Peran Anda saat ini di {business.name}: <strong>{ROLE_LABELS[role]}</strong>
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Pengaturan Akun Saya</CardTitle>
            <CardDescription>{userEmail}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {profileMsg && (
                <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
                  {profileMsg}
                </p>
              )}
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
                <Label htmlFor="u-phone">No. HP</Label>
                <Input
                  id="u-phone"
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={profileSaving}>
                {profileSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Simpan Profil
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Business Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Profil Bisnis Aktif</CardTitle>
            <CardDescription>
              {canManageBusiness
                ? "Ubah detail bisnis Anda"
                : "Hanya Owner atau Admin yang dapat mengubah profil bisnis"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveBusiness} className="space-y-4">
              {bizMsg && (
                <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
                  {bizMsg}
                </p>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="b-name">Nama Bisnis</Label>
                <Input
                  id="b-name"
                  required
                  disabled={!canManageBusiness}
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="b-cat">Kategori</Label>
                  <Input
                    id="b-cat"
                    required
                    disabled={!canManageBusiness}
                    value={bizCategory}
                    onChange={(e) => setBizCategory(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="b-phone">Telepon</Label>
                  <Input
                    id="b-phone"
                    disabled={!canManageBusiness}
                    value={bizPhone}
                    onChange={(e) => setBizPhone(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="b-addr">Alamat</Label>
                <Input
                  id="b-addr"
                  disabled={!canManageBusiness}
                  value={bizAddress}
                  onChange={(e) => setBizAddress(e.target.value)}
                />
              </div>
              {canManageBusiness && (
                <Button type="submit" disabled={bizSaving}>
                  {bizSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Simpan Bisnis
                </Button>
              )}
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Team & RBAC */}
      <Card>
        <CardHeader>
          <CardTitle>Tim & Hak Akses (RBAC)</CardTitle>
          <CardDescription>
            Undang pengguna yang sudah terdaftar di Usaha Pintar OS untuk bergabung ke bisnis ini
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {canManageMembers && (
            <form onSubmit={handleInviteMember} className="grid gap-3 sm:grid-cols-4">
              {memberMsg && (
                <div
                  className={`sm:col-span-4 rounded-lg px-3 py-2 text-xs ${
                    memberMsg.type === "ok"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  {memberMsg.text}
                </div>
              )}
              <div className="sm:col-span-2">
                <Input
                  type="email"
                  required
                  placeholder="Email anggota terdaftar..."
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>
              <div>
                <Select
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
                Undang Anggota
              </Button>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-3 font-medium">Anggota</th>
                  <th className="pb-3 font-medium">Email</th>
                  <th className="pb-3 font-medium">Role</th>
                  {canManageMembers && <th className="pb-3 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => {
                  const isSelf = m.user_id === currentUserId;
                  return (
                    <tr key={m.id}>
                      <td className="py-3 font-medium text-slate-900">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{m.profiles?.full_name || (isSelf ? userEmail : "Pengguna")}</span>
                          {isSelf && <Badge variant="info">Anda</Badge>}
                        </div>
                      </td>
                      <td className="py-3 text-slate-600">{m.profiles?.email || (isSelf ? userEmail : "-")}</td>
                      <td className="py-3">
                        {canManageMembers && m.role !== "owner" ? (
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
                        <td className="py-3 text-right">
                          {m.role !== "owner" && !isSelf && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Keluarkan anggota"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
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

      {/* Privacy, Data Export & Session Security (UU PDP No. 27/2022) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-600" />
            Privasi, Data & Keamanan Akun
          </CardTitle>
          <CardDescription>
            Kelola salinan data usaha Anda dan sesi login sesuai UU Pelindungan Data Pribadi.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">Unduh Salinan Data Usaha</p>
              <p className="text-xs text-slate-600">
                Ekspor profil, produk, pelanggan, penjualan, dan pengeluaran dalam format JSON.
              </p>
            </div>
            {canManageBusiness ? (
              <a
                href="/api/export"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 hover:bg-slate-100"
              >
                <Download className="h-4 w-4" />
                Ekspor JSON
              </a>
            ) : (
              <Badge variant="secondary">Khusus Pemilik / Admin</Badge>
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">Keluar dari Semua Perangkat</p>
              <p className="text-xs text-slate-600">
                Gunakan jika HP Anda hilang atau pernah masuk di perangkat orang lain.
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

          <p className="text-xs text-slate-600">
            Ingin mengajukan penghapusan akun & data pribadi? Silakan baca prosedur di halaman{" "}
            <a href="/privacy" className="font-semibold text-emerald-700 hover:underline">
              Kebijakan Privasi
            </a>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
