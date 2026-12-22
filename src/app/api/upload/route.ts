import { NextResponse } from "next/server";
import { toUserErrorMessage } from "@/lib/error-messages";
import { isUuid } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

export async function POST(request: Request) {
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

  if (kind !== "avatar" && kind !== "logo") {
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

  let objectPath = "";
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";

  if (kind === "avatar") {
    objectPath = `avatars/${user.id}/avatar-${Date.now()}.${ext}`;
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

  const buffer = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from("media")
    .upload(objectPath, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json(
      {
        error: toUserErrorMessage(
          uploadError,
          "Gagal mengunggah gambar. Pastikan bucket penyimpanan media sudah dibuat di Supabase."
        ),
      },
      { status: 400 }
    );
  }

  const { data: publicUrlData } = supabase.storage.from("media").getPublicUrl(objectPath);

  return NextResponse.json({ url: publicUrlData.publicUrl }, { status: 201 });
}
