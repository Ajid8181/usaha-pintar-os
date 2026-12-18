# Dokumentasi Deployment & Pemeliharaan — Usaha Pintar OS

## 1. Arsitektur & Keputusan Teknis

- **Frontend & Backend**: Next.js 16 (App Router, TypeScript, Tailwind CSS v4) dengan API Routes tervalidasi Zod.
- **Database & Auth**: Supabase PostgreSQL + Supabase Auth (`@supabase/ssr` cookie-based session).
- **Keamanan Multi-Tenant**:
  - Seluruh tabel bisnis (`businesses`, `business_members`, `products`, `stock_movements`, `customers`, `sales`, `sale_items`, `expenses`) mengaktifkan **Row Level Security (RLS)**.
  - Isolasi tenant ditegakkan via fungsi `SECURITY DEFINER`: `is_business_member(business_id)` dan `has_business_role(business_id, roles)`.
  - Cookie `upos_active_business_id` selalu divalidasi ulang terhadap `business_members` di sisi server sebelum digunakan.
  - `SUPABASE_SERVICE_ROLE_KEY` tidak pernah diekspos ke frontend.
- **Transaksi Atomik**:
  - Penjualan (`create_sale_atomic`), pembatalan/void (`void_sale_atomic`), dan penyesuaian stok (`adjust_stock_atomic`) menggunakan row-level locking (`FOR UPDATE`) di PostgreSQL sehingga stok dan laporan laba selalu konsisten.

---

## 2. Konfigurasi Supabase

1. Buat project baru di [Supabase Dashboard](https://supabase.com/dashboard).
2. Buka **SQL Editor** dan jalankan seluruh isi file:
   `supabase/migrations/20261211000001_initial_schema.sql`
3. Buka **Authentication → URL Configuration**:
   - **Site URL**: `https://<domain-vercel-anda>.vercel.app`
   - **Redirect URLs**: tambahkan `https://<domain-vercel-anda>.vercel.app/auth/callback` dan `http://localhost:3000/auth/callback`.
4. Ambil **Project URL** dan **anon public key** dari **Project Settings → API**.

---

## 3. Setup Repository GitHub

```bash
git init
git add .
git commit -m "feat: initial Usaha Pintar OS SaaS application"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```

---

## 4. Deploy ke Vercel

1. Hubungkan repository GitHub ke [Vercel Dashboard](https://vercel.com/new) atau gunakan Vercel CLI (`npx vercel --prod`).
2. Tambahkan **Environment Variables** di Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL` = URL project Supabase Anda
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = Anon key Supabase Anda
   - `NEXT_PUBLIC_APP_URL` = `https://<domain-vercel-anda>.vercel.app`
3. Jalankan deployment produksi dan verifikasi endpoint `/api/health` serta alur login/onboarding.

---

## 5. Cara Memperbarui Aplikasi

1. Lakukan perubahan kode di lokal.
2. Jalankan verifikasi sebelum push:
   ```bash
   npm test
   npm run lint
   npm run build
   ```
3. Jika ada perubahan skema database, buat file migration baru di `supabase/migrations/` dan jalankan di SQL Editor Supabase.
4. Commit dan push ke branch `main`:
   ```bash
   git add .
   git commit -m "chore: update fitur ..."
   git push origin main
   ```
   Vercel akan otomatis membangun dan men-deploy versi terbaru ke produksi.
