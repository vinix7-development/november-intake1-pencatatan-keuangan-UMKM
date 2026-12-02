# Aplikasi Pencatatan Keuangan untuk Bisnis UMKM

Web untuk mencatat pemasukan dan pengeluaran UMKM, mengatur anggaran, melihat laba rugi, dan
mendapat rekomendasi. Dibangun dengan **Next.js + PostgreSQL**, siap di-deploy ke **Vercel + Supabase**.

## Isi repo

| Path | Isi |
|---|---|
| `app/` | Halaman dan server action (Next.js App Router) |
| `lib/` | Koneksi database, sesi login, perhitungan keuangan |
| `db/schema.sql` | Skema PostgreSQL (tabel, view laba rugi & saldo, RLS untuk Supabase) |
| `db/seed-demo.sql` | Data contoh, akun `demo@umkm.test` / `demo1234` (opsional) |
| `docs/PRD.md` | Kebutuhan produk |
| `docs/erd-one-to-many.png`, `docs/screenshot/` | ERD dan tangkapan layar prototipe |
| `prototype/index.html` | Prototipe tampilan awal (tanpa database) |
| `Dockerfile`, `docker-compose.yml` | Menjalankan web + database di laptop |
| `DEPLOY.md` | Panduan deploy ke Supabase + Vercel |

## Menjalankan di laptop

**Cara 1: Docker (paling mudah)**

```bash
docker compose up --build
```

Buka http://localhost:3000, cek http://localhost:3000/api/health. Masuk dengan akun demo atau daftar baru.

**Cara 2: Node.js 20+ dengan database dari Docker**

```bash
docker compose up -d db
cp .env.example .env.local     # isi SESSION_SECRET
npm install
npm run dev
```

## Fitur

- Halaman utama, daftar, masuk, keluar. Pendaftaran membuat usaha, pemilik, akun Kas/Rekening,
  dan kategori bawaan dalam satu transaksi database.
- Pemasukan dan pengeluaran per bulan, tambah kategori, hapus transaksi.
- Anggaran bulanan dengan peringatan di 80% dan di atas 100%.
- Laporan laba rugi per bulan dan ekspor CSV.
- Rekomendasi otomatis sesuai PRD bagian 6.
- Pengaturan saldo awal dan akun tambahan (mis. e-wallet).
- `/api/health` untuk mengecek koneksi database dan env var setelah deploy.

## Keamanan yang sudah diterapkan

- Password disimpan sebagai hash bcrypt.
- Cookie login ditandatangani (HMAC) dengan `SESSION_SECRET`, `HttpOnly`, `SameSite=Lax`.
- Maksimal 5 login gagal per email dalam 15 menit.
- Semua query difilter `business_id` dari sesi; foreign key komposit menolak data lintas usaha.
- RLS menyala di semua tabel supaya API publik Supabase tidak bisa membaca data.

Tabel `recommendations` disiapkan untuk riwayat rekomendasi (fase 2). Saat ini halaman
Rekomendasi menghitung langsung dari data transaksi.
