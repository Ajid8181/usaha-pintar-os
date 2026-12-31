import { NextResponse } from "next/server";
import { toUserErrorMessage } from "@/lib/error-messages";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, isUuid, verifyImageMagicBytes } from "@/lib/security";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2MB
const SAFE_RECEIPT_PATH =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[a-z0-9._-]+\.(png|jpg|webp)$/i;

/**
 * Serves private receipt images via short-lived signed URLs after verifying
 * user membership & role for the target business folder.
 */
export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Layanan database belum dikonfigurasi." }, { status: 503 });
  }

  const rl = checkRateLimit(`upload-get:${getClientIp(request)}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Terlalu banyak permintaan." }, { status: 429 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket");
  const objectPath = (searchParams.get("path") ?? "").trim();

  if (bucket !== "receipts" || !SAFE_RECEIPT_PATH.test(objectPath) || objectPath.includes("..")) {
    return NextResponse.json({ error: "Tautan berkas tidak valid." }, { status: 400 });
  }

  const businessId = objectPath.split("/")[0] ?? "";
  if (!isUuid(businessId)) {
    return NextResponse.json({ error: "ID bisnis tidak valid." }, { status: 400 });
  }

  const { data: membership } = await supabase
    .from("business_members")
    .select("role")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership || !["owner", "admin", "manager"].includes(membership.role as string)) {
    return NextResponse.json({ error: "Akses ditolak ke berkas nota ini." }, { status: 403 });
  }

  const { data, error } = await supabase.storage
    .from("receipts")
    .createSignedUrl(objectPath, 300);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: "Berkas nota tidak ditemukan." }, { status: 404 });
  }

  const res = NextResponse.redirect(data.signedUrl, 302);
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Layanan database belum dikonfigurasi." }, { status: 503 });
  }

  const rl = checkRateLimit(`upload:${getClientIp(request)}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak unggahan file. Silakan tunggu sebentar." },
      { status: 429 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Sesi login Anda berakhir. Silakan masuk kembali." },
      { status: 401 }
    );
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Data unggahan tidak valid." }, { status: 400 });
  }

  const kind = formData.get("kind");
  const file = formData.get("file");
  const businessId = formData.get("businessId");

  if (kind !== "avatar" && kind !== "logo" && kind !== "receipt" && kind !== "product") {
    return NextResponse.json({ error: "Jenis file tidak dikenali." }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Pilih file gambar terlebih dahulu." }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Format gambar harus PNG, JPG, atau WebP." },
      { status: 400 }
    );
  }

  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json(
      { error: "Ukuran gambar maksimal 2 MB." },
      { status: 400 }
    );
  }

  const buffer = await file.arrayBuffer();
  if (!verifyImageMagicBytes(buffer, file.type)) {
    return NextResponse.json(
      { error: "Isi berkas tidak sesuai dengan format gambar PNG, JPG, atau WebP." },
      { status: 400 }
    );
  }

  let bucket = "media";
  let objectPath = "";
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";

  if (kind === "avatar") {
    objectPath = `avatars/${user.id}/avatar-${Date.now()}.${ext}`;
  } else if (kind === "receipt") {
    if (!isUuid(businessId)) {
      return NextResponse.json({ error: "ID bisnis tidak valid." }, { status: 400 });
    }
    const { data: membership } = await supabase
      .from("business_members")
      .select("role")
      .eq("business_id", businessId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!membership || !["owner", "admin", "manager"].includes(membership.role as string)) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mengunggah nota." },
        { status: 403 }
      );
    }
    bucket = "receipts";
    objectPath = `${businessId}/receipt-${Date.now()}.${ext}`;
  } else if (kind === "product") {
    if (!isUuid(businessId)) {
      return NextResponse.json({ error: "ID bisnis tidak valid." }, { status: 400 });
    }
    const { data: membership } = await supabase
      .from("business_members")
      .select("role")
      .eq("business_id", businessId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!membership || !["owner", "admin", "manager"].includes(membership.role as string)) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mengunggah foto produk." },
        { status: 403 }
      );
    }
    objectPath = `products/${businessId}/product-${Date.now()}.${ext}`;
  } else {
    if (!isUuid(businessId)) {
      return NextResponse.json({ error: "ID bisnis tidak valid." }, { status: 400 });
    }
    const { data: membership } = await supabase
      .from("business_members")
      .select("role")
      .eq("business_id", businessId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!membership || !["owner", "admin"].includes(membership.role as string)) {
      return NextResponse.json(
        { error: "Hanya Pemilik atau Admin yang dapat mengubah logo usaha." },
        { status: 403 }
      );
    }
    objectPath = `logos/${businessId}/logo-${Date.now()}.${ext}`;
  }

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(objectPath, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json(
      {
        error: toUserErrorMessage(
          uploadError,
          "Gagal mengunggah gambar. Pastikan bucket penyimpanan sudah dibuat di Supabase."
        ),
      },
      { status: 400 }
    );
  }

  if (bucket === "receipts") {
    const privateUrl = `/api/upload?bucket=receipts&path=${encodeURIComponent(objectPath)}`;
    return NextResponse.json({ url: privateUrl }, { status: 201 });
  }

  const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  return NextResponse.json({ url: publicUrlData.publicUrl }, { status: 201 });
}

export async function DELETE(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Layanan database belum dikonfigurasi." }, { status: 503 });
  }

  const rl = checkRateLimit(`upload-del:${getClientIp(request)}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Terlalu banyak permintaan." }, { status: 429 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Sesi login Anda berakhir. Silakan masuk kembali." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const kind = body?.kind;
  const businessId = body?.businessId;
  const url = typeof body?.url === "string" ? body.url : "";

  if (kind !== "avatar" && kind !== "logo" && kind !== "receipt" && kind !== "product") {
    return NextResponse.json({ error: "Jenis file tidak dikenali." }, { status: 400 });
  }

  const publicMarker = "/storage/v1/object/public/media/";
  const pubIdx = url.indexOf(publicMarker);
  const mediaObjectPath =
    pubIdx >= 0 ? url.slice(pubIdx + publicMarker.length).split("?")[0] : "";

  let privateReceiptPath = "";
  if (url.startsWith("/api/upload?")) {
    const qs = new URLSearchParams(url.slice("/api/upload?".length));
    if (qs.get("bucket") === "receipts") {
      privateReceiptPath = (qs.get("path") ?? "").trim();
    }
  }

  if (kind === "avatar") {
    if (mediaObjectPath && !mediaObjectPath.startsWith(`avatars/${user.id}/`)) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin menghapus file ini." },
        { status: 403 }
      );
    }
    const { error: dbErr } = await supabase
      .from("profiles")
      .update({ avatar_url: null })
      .eq("id", user.id);

    if (dbErr) {
      return NextResponse.json(
        { error: toUserErrorMessage(dbErr, "Gagal menghapus foto profil.") },
        { status: 400 }
      );
    }

    if (mediaObjectPath) {
      await supabase.storage.from("media").remove([mediaObjectPath]).catch(() => {});
    }
    return NextResponse.json({ ok: true });
  }

  if (!isUuid(businessId)) {
    return NextResponse.json({ error: "ID bisnis tidak valid." }, { status: 400 });
  }

  const { data: membership } = await supabase
    .from("business_members")
    .select("role")
    .eq("business_id", businessId)
    .eq("user_id", user.id)
    .maybeSingle();

  const allowedRoles = kind === "logo" ? ["owner", "admin"] : ["owner", "admin", "manager"];
  if (!membership || !allowedRoles.includes(membership.role as string)) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin untuk menghapus file ini." },
      { status: 403 }
    );
  }

  if (kind === "logo") {
    if (mediaObjectPath && !mediaObjectPath.startsWith(`logos/${businessId}/`)) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin menghapus file ini." },
        { status: 403 }
      );
    }
    const { error: dbErr } = await supabase
      .from("businesses")
      .update({ logo_url: null })
      .eq("id", businessId);

    if (dbErr) {
      return NextResponse.json(
        { error: toUserErrorMessage(dbErr, "Gagal menghapus logo usaha.") },
        { status: 400 }
      );
    }
    if (mediaObjectPath) {
      await supabase.storage.from("media").remove([mediaObjectPath]).catch(() => {});
    }
    return NextResponse.json({ ok: true });
  }

  if (kind === "receipt") {
    if (privateReceiptPath) {
      if (!SAFE_RECEIPT_PATH.test(privateReceiptPath) || !privateReceiptPath.startsWith(`${businessId}/`)) {
        return NextResponse.json(
          { error: "Anda tidak memiliki izin menghapus nota ini." },
          { status: 403 }
        );
      }
      await supabase.storage.from("receipts").remove([privateReceiptPath]).catch(() => {});
      return NextResponse.json({ ok: true });
    }
    if (mediaObjectPath) {
      if (!mediaObjectPath.startsWith(`receipts/${businessId}/`)) {
        return NextResponse.json(
          { error: "Anda tidak memiliki izin menghapus nota ini." },
          { status: 403 }
        );
      }
      await supabase.storage.from("media").remove([mediaObjectPath]).catch(() => {});
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "URL nota tidak valid." }, { status: 400 });
  }

  // kind === "product"
  if (!mediaObjectPath || !mediaObjectPath.startsWith(`products/${businessId}/`)) {
    return NextResponse.json(
      { error: "URL foto produk tidak valid atau tidak diizinkan." },
      { status: 403 }
    );
  }
  await supabase.storage.from("media").remove([mediaObjectPath]).catch(() => {});
  return NextResponse.json({ ok: true });
}
