# Usaha Pintar OS

Platform SaaS manajemen bisnis UMKM Indonesia berbasis **Next.js**, **TypeScript**, **Tailwind CSS**, **Supabase PostgreSQL**, dan **Supabase Auth**.

## Fitur Utama

1. **Dashboard Bisnis**: Ringkasan omzet, laba bersih, pengeluaran, grafik arus kas 14 hari, peringatan stok menipis, dan transaksi terbaru.
2. **Kasir POS & Penjualan**: Transaksi atomik dengan row-level locking (`create_sale_atomic`) dan fitur pembatalan (`void_sale_atomic`) yang mengembalikan stok.
3. **Manajemen Produk & Stok**: Katalog SKU, HPP, harga jual, margin, serta riwayat pergerakan stok (`adjust_stock_atomic`).
4. **Pengeluaran & Pelanggan**: Pencatatan beban operasional dan database pelanggan.
5. **Laporan Keuangan & Analisis Keuntungan**: Laporan Laba Rugi dengan filter periode, ekspor CSV, dan peringkat profitabilitas produk.
6. **Multi-Bisnis & RBAC**: Dukungan banyak cabang/usaha dengan peran `owner`, `admin`, `manager`, `cashier`, dan `viewer` yang dilindungi Row Level Security (RLS).

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env.local` dan isi kredensial Supabase Anda.
2. Jalankan migration `supabase/migrations/20261211000001_initial_schema.sql` di Supabase SQL Editor.
3. Jalankan perintah berikut:

```bash
npm install
npm test
npm run lint
npm run build
npm run dev
```

Lihat panduan lengkap di [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
