import { NextResponse } from "next/server";
import { requireApiBusinessContext } from "@/lib/api-auth";
import { parseCsvRows } from "@/lib/csv";
import { toUserErrorMessage } from "@/lib/error-messages";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";
import { productSchema } from "@/lib/validators";

const MAX_IMPORT_ROWS = 200;

export async function POST(request: Request) {
  const rl = checkRateLimit(`prod-import:${getClientIp(request)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan impor produk. Silakan tunggu sebentar." },
      { status: 429 }
    );
  }

  const ctx = await requireApiBusinessContext(["owner", "admin", "manager"]);
  if ("error" in ctx) return ctx.error;

  const body = await request.json().catch(() => null);
  const csvText = typeof body?.csv === "string" ? body.csv : "";
  if (!csvText.trim()) {
    return NextResponse.json({ error: "File CSV kosong." }, { status: 400 });
  }

  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return NextResponse.json(
      { error: "CSV harus berisi baris header dan minimal 1 baris data produk." },
      { status: 400 }
    );
  }

  const dataRows = rows.slice(1, MAX_IMPORT_ROWS + 1);
  const header = rows[0].map((h) => h.toLowerCase().trim());

  const idx = (names: string[], fallback: number) => {
    const found = header.findIndex((h) => names.includes(h));
    return found >= 0 ? found : fallback;
  };

  const nameIdx = idx(["name", "nama", "nama produk", "produk"], 0);
  const skuIdx = idx(["sku", "kode"], 1);
  const catIdx = idx(["category", "kategori"], 2);
  const unitIdx = idx(["unit", "satuan"], 3);
  const costIdx = idx(["cost_price", "harga_modal", "modal", "hpp"], 4);
  const sellIdx = idx(["sell_price", "harga_jual", "harga"], 5);
  const stockIdx = idx(["stock", "stok"], 6);
  const minIdx = idx(["min_stock", "stok_minimum", "min_stok"], 7);

  const validProducts: Array<Record<string, unknown>> = [];
  const errors: string[] = [];

  dataRows.forEach((cols, i) => {
    const candidate = {
      name: cols[nameIdx] ?? "",
      sku: cols[skuIdx] ?? "",
      category: cols[catIdx] || "Umum",
      unit: cols[unitIdx] || "pcs",
      cost_price: cols[costIdx] || 0,
      sell_price: cols[sellIdx] || 0,
      stock: cols[stockIdx] || 0,
      min_stock: cols[minIdx] || 5,
      is_active: true,
    };

    const parsed = productSchema.safeParse(candidate);
    if (!parsed.success) {
      errors.push(`Baris ${i + 2}: ${parsed.error.issues[0]?.message ?? "data tidak valid"}`);
    } else {
      validProducts.push({
        business_id: ctx.businessId,
        ...parsed.data,
      });
    }
  });

  if (validProducts.length === 0) {
    return NextResponse.json(
      { error: "Tidak ada baris produk yang valid.", details: errors.slice(0, 5) },
      { status: 400 }
    );
  }

  const { data, error } = await ctx.supabase
    .from("products")
    .insert(validProducts)
    .select();

  if (error) {
    return NextResponse.json(
      { error: toUserErrorMessage(error, "Gagal mengimpor produk.") },
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      imported: data?.length ?? 0,
      skipped: errors.length,
      errors: errors.slice(0, 5),
      products: data ?? [],
    },
    { status: 201 }
  );
}
