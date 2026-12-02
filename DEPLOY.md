# Deploy ke Supabase + Vercel

Arsitektur:

```
Browser ──HTTPS──▶ Vercel (Next.js, region sin1 Singapura)
                        │  DATABASE_URL (transaction pooler, port 6543)
                        ▼
                   Supabase PostgreSQL (region Singapore)
```

Waktu: sekitar 30–40 menit. Semua langkah memakai paket gratis.

## 0. Persiapan

- Akun GitHub, lalu **fork** repo ini ke akun pribadi (bukan organisasi: Vercel Hobby tidak bisa
  deploy repo private milik organisasi).
- Akun [Supabase](https://supabase.com) dan [Vercel](https://vercel.com), login dengan GitHub.

## 1. Buat database di Supabase

1. **New project**. Nama bebas, buat **Database Password** (catat; hindari karakter `@ : / # ?`),
   Region **Southeast Asia (Singapore)**.
2. Tunggu project siap, buka **SQL Editor** → **New query**.
3. Salin isi `db/schema.sql`, tempel, **Run**. Harus muncul *Success*.
4. (Opsional) Ulangi dengan `db/seed-demo.sql` untuk akun demo.
5. Cek di **Table Editor**: tabel `businesses`, `users`, `incomes`, dan lainnya sudah ada.

## 2. Ambil connection string

1. Klik **Connect** di bagian atas dashboard project.
2. Pilih **Transaction pooler** (port **6543**). Bukan *Direct connection*: Vercel berjalan sebagai
   fungsi serverless yang membuka banyak koneksi singkat, dan pooler yang menampungnya.
3. Salin URL, ganti `[YOUR-PASSWORD]` dengan password database. Bentuknya:

```
postgresql://postgres.abcdefghijklmnop:PASSWORD@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres
```

## 3. Deploy ke Vercel

1. Vercel → **Add New… → Project** → **Import** repo fork Anda.
2. Framework terdeteksi **Next.js**. Jangan ubah build command.
3. Buka **Environment Variables**, isi:

| Nama | Nilai |
|---|---|
| `DATABASE_URL` | connection string dari langkah 2 |
| `SESSION_SECRET` | teks acak 64 karakter: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

4. **Deploy**. Tunggu sekitar 1–2 menit.
5. Buka `https://<nama-project>.vercel.app/api/health`. Hasil yang benar:

```json
{ "status": "ok", "env": { "DATABASE_URL": "terisi", "SESSION_SECRET": "terisi" }, "db": "ok (PostgreSQL 17..., 1 usaha terdaftar)" }
```

6. Coba dari HP: daftar → isi saldo awal → catat pemasukan dan pengeluaran → buka Laba rugi.

`vercel.json` menempatkan fungsi di region `sin1` (Singapura), dekat dengan database Supabase.

## 4. Preview deployment

1. Buat branch baru, ubah sesuatu (mis. teks di `app/page.js`), push, lalu buat Pull Request.
2. Vercel otomatis membuat URL preview untuk PR itu dan menulis komentar di PR.
3. Merge PR → production ikut ter-update.

## 5. Latihan membaca log

1. Vercel → **Settings → Environment Variables** → hapus `SESSION_SECRET` → **Redeploy**.
2. Buka `/api/health`: status `error` (503), `SESSION_SECRET: "KOSONG..."`.
3. Coba login, lalu buka **Logs** di Vercel: ada pesan `SESSION_SECRET belum diisi...`.
4. Isi kembali, **Redeploy**. Ingat: perubahan env var baru berlaku setelah redeploy.

## Masalah umum

| Gejala | Penyebab & solusi |
|---|---|
| `db: GAGAL: password authentication failed` | Password salah, atau `[YOUR-PASSWORD]` belum diganti |
| `db: GAGAL: ... ENOTFOUND` / timeout | Salah salin host. Ambil ulang dari tombol **Connect** |
| `Tenant or user not found` | Username pooler harus `postgres.<project-ref>`, bukan `postgres` saja |
| `relation "businesses" does not exist` | `db/schema.sql` belum dijalankan di SQL Editor |
| Web lambat sekali di request pertama | Supabase paket gratis di-*pause* bila tidak dipakai 1 minggu. Buka dashboard → **Restore** |
| Login selalu kembali ke halaman Masuk | `SESSION_SECRET` berubah atau kosong; isi lalu redeploy |
| Build gagal di Vercel | Buka **Deployments → (deployment) → Build Logs**, baca baris merah pertama |

## Batasan paket gratis

- **Vercel Hobby**: hanya untuk proyek pribadi/non-komersial.
- **Supabase Free**: 500 MB database, maksimal 2 project aktif, di-*pause* setelah 1 minggu tanpa aktivitas.
