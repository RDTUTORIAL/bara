# BARA di Vercel

Satu proyek Vercel melayani semuanya dari satu alamat: `/` untuk pelanggan, `/staf` untuk staf dan `/api` untuk API. Database ada di Supabase, foto di Cloudflare R2, pembayaran di Midtrans Sandbox. Push ke `main` memicu deploy produksi.

## Cara kerja

- `npm run build:vercel` membangun API dan web. `api/index.js` meneruskan permintaan ke `apps/api/src/vercel.ts`.
- Alamat utama `bara.daniswara.cv`. `BARA_SITE_DOMAIN` harus sama persis dengan alamat ini. `vercel.json` mengalihkan `bara-jade.vercel.app` ke sana. Saat ganti domain, ubah keduanya lalu deploy ulang.
- `BARA_SITE_DOMAIN` hanya dipasang untuk Production. Deploy Preview tetap menjadi demo tanpa API.
- Vercel tidak punya proses yang menyala terus. Halaman pesanan membaca ulang setiap 10 detik, tanpa SSE. Tenggat pesanan dan status pembayaran diperiksa sesudah permintaan masuk, serta lewat jadwal 15 menit (`/api/cron`, dilindungi `CRON_SECRET`). Fitur Schedules Vercel masih beta.
- Batas badan permintaan Vercel 4,5 MB. Browser mengecilkan foto yang lebih besar sebelum mengunggah.
- Foto dibaca API dari R2 dan disajikan di `/media` pada domain situs, lalu disimpan CDN Vercel. Jangan pakai alamat `r2.dev`, karena jaringan Telkomsel memblokirnya. `R2_PUBLIC_URL` tidak dipakai di Vercel.
- Pembatas percobaan disimpan di memori tiap instance, jadi batasnya lebih longgar bila Vercel menjalankan beberapa instance.
- Alamat notifikasi Midtrans dikirim di setiap transaksi Snap. Dashboard Midtrans tidak perlu diubah.

## Variabel Production

`APP_ENV=vercel`, `BARA_SITE_DOMAIN`, `DATABASE_URL`, `BARA_FACTOR_KEY`, `CRON_SECRET` (minimal 32 karakter), `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `PAYMENTS_MODE`, `MIDTRANS_MERCHANT_ID`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_SECRET`. API menolak menyala bila ada yang salah. Ganti nilai, lalu deploy ulang.

Di Vercel, `DATABASE_URL` memakai transaction pooler port 6543. Migrasi dan skrip dari komputer operator memakai session pooler port 5432 dan `NODE_ENV=production`. Simpan salinan operator di luar repositori, misalnya `~/.local/state/bara/vercel.env` dengan mode 0600. `BARA_FACTOR_KEY` harus tetap sama, karena alamat sesi pembayaran dienkripsi dengannya.

## Migrasi dan pemilik pertama

Jalankan migrasi **sebelum** push kode yang memerlukannya.

```sh
cd apps/api
node --env-file=$HOME/.local/state/bara/vercel.env ../../node_modules/prisma/build/index.js migrate deploy
node --env-file=$HOME/.local/state/bara/vercel.env prisma/seed.mjs
node --env-file=$HOME/.local/state/bara/vercel.env dist/owner.js pemilik@domain.example
```

Perintah terakhir membuat pemilik dan mencetak sandi acak sekali. Isi `BARA_OWNER_PASSWORD` untuk memilih sandi sendiri. Akun staf lain dibuat dari halaman Tim. Semua tabel memakai RLS tanpa kebijakan, sehingga Data API Supabase tidak bisa membacanya.

## Akun

Situs tidak mengirim email dan tidak memakai autentikator. Pelanggan mendaftar dan langsung masuk. Sandi staf yang lupa diganti pemilik di halaman Tim. Sandi pemilik diganti dengan perintah `dist/owner.js` di atas.
