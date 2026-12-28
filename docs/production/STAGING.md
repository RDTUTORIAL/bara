# Staging BARA di satu VPS

Latihan ini hanya untuk identitas fiktif. Sebelum membuka akses eksternal, siapkan pengiriman surat terverifikasi dan retensi data. Gunakan VPS khusus staging dengan Docker Compose v2 atau lebih baru. Pakai data simulasi saja. Jangan hubungkan database, kredensial, atau layanan surat produksi. Jalankan perintah dari root repositori dalam shell bersih. Variabel shell dapat menimpa berkas env.

## Domain dan web

Ganti `stage.example.org` dengan domain staging yang dikuasai. Gunakan nama domain saja, tanpa protokol, port, path, atau wildcard.

- Arahkan DNS `api.stage.example.org` ke VPS. Buka TCP 80 dan 443 untuk Caddy. Batasi akses administrasi ke operator. Jangan publikasikan port 3000 atau 5432.
- Buat satu proyek Vercel dari root repositori dengan output `dist`. Pasang `VITE_STAGE_DOMAIN=stage.example.org` saat build dan gunakan `npm run build:staging`. Simpan semua rahasia di VPS.
- Pasang domain `stage.example.org` di Vercel dan ikuti petunjuk DNS proyek. Pelanggan membuka `/`, staf membuka `/staf`.

Pelanggan dan staf berbagi satu origin. Cookie, token CSRF dan sesi keduanya tetap terpisah, dan API memeriksa peran di setiap permintaan staf. Risikonya, celah skrip di halaman pelanggan juga bisa menyentuh sesi staf pada browser yang sama. Jangan tambahkan skrip pihak ketiga ke halaman ini.

## Konfigurasi privat

Salin `infrastructure/staging/env.example` sekali ke `/etc/bara/staging.env` di luar repositori. Batasi direktori ke mode 0700 dan berkas ke 0600 milik operator. Isi dengan pengelola rahasia. Buat nilai acak terpisah untuk sandi database dan kunci faktor, masing-masing 32 byte dalam 64 digit heksadesimal huruf kecil. Simpan kunci faktor agar tetap sama saat mengganti container. Jangan mencetak konfigurasi lengkap ke log.

Biarkan `PAYMENTS_MODE=disabled` untuk pengujian biasa. Untuk simulasi Midtrans gunakan `sandbox` dan isi ketiga variabel MIDTRANS dengan kredensial sandbox khusus staging. Jangan masukkan rahasia ke Vercel, argumen build, atau variabel VITE.

Untuk surat sungguhan isi `BARA_SMTP_URL` dengan `smtps://pengguna:sandi@host:465` atau `smtp://pengguna:sandi@host:587` dan `BARA_MAIL_FROM` dengan alamat pengirim pada domain yang sudah diverifikasi di penyedia. Karakter khusus pada pengguna atau sandi harus dikodekan sebagai URL. Port 587 mewajibkan STARTTLS. API menolak menyala bila isinya tidak lengkap. Pasang SPF, DKIM dan DMARC sesuai petunjuk penyedia. Bila `BARA_SMTP_URL` kosong, surat masuk ke volume `inbox`. Kegagalan kirim surat pelanggan hanya tercatat di log tanpa alamat, dan pelanggan bisa meminta ulang.

### Foto menu di Cloudflare R2

1. Buat bucket khusus staging dan pasang domain publik sendiri, misalnya `media.stage.example.org`.
2. Buat token API R2 dengan izin baca dan tulis objek hanya untuk bucket itu.
3. Isi `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` dan `R2_PUBLIC_URL=https://media.stage.example.org`.

API menolak menyala bila hanya sebagian yang terisi. Bila semuanya kosong, foto masuk ke volume `inbox` bersama surat dan disajikan API di `/media`. Isi variabel ini sebelum mengunggah foto pertama, karena alamat foto lama tidak ikut berpindah.

### PostgreSQL di Supabase

Belum aktif. `apps/api/src/config.ts` baru menerima database di dalam Compose, jadi aturan alamatnya harus diperluas lebih dulu. Saat itu, pakai session pooler port 5432 atau koneksi langsung. Transaction pooler port 6543 tidak mendukung `LISTEN/NOTIFY` yang dipakai pembaruan pesanan. Matikan Data API Supabase, karena tabel BARA tidak memakai RLS dan hanya boleh dibaca lewat API ini.

## Urutan manual

Hentikan proses bila satu langkah gagal. Periksa cadangan volume database sebelum migrasi ulang. Gunakan proyek Compose staging terpisah dari pengembangan lokal.

```sh
stage_compose() {
  docker compose --env-file /etc/bara/staging.env -f infrastructure/staging/compose.yaml "$@"
}
stage_compose config --quiet
stage_compose build api
stage_compose up -d --wait db
stage_compose run --rm --no-deps api npm run db:migrate
stage_compose run --rm --no-deps api npm run db:seed
stage_compose up -d api caddy
stage_compose ps
```

PostgreSQL 17 menjalankan `infrastructure/init.sql` hanya pada volume kosong. Skrip membuat pengguna aplikasi `bara` untuk `bara_staging` di `db:5432`. Mengubah sandi di berkas env saja tidak mengubah sandi pada volume lama. Jalankan seed saat menyiapkan katalog simulasi. Lewati langkah seed pada pembaruan biasa agar katalog tidak tertimpa.

Tanpa SMTP, volume `inbox` menyimpan surat uji privat di `/home/node/.local/state/bara` dalam container API. Hanya operator berwenang yang boleh membacanya. Jangan pasang volume ini di Caddy atau menyalin isi surat ke log. Untuk pemilik simulasi pertama, jalankan `stage_compose exec api node apps/api/dist/owner.js owner@example.org`. Buka undangan dalam terminal privat memakai `stage_compose exec api node apps/api/dist/inbox.js`. Kode QR dan kunci autentikator tampil di halaman aktivasi selama undangan masih berlaku, sehingga siapa pun yang memegang tautan bisa mengaktifkan akun. Kirim hanya ke kotak surat pribadi staf.

Pertahankan volume database, inbox, dan sertifikat saat menghentikan stack dengan `stage_compose down` tanpa opsi penghapusan volume.

## Pemeriksaan

Caddy otomatis mengurus sertifikat HTTPS publik dan pengalihan HTTP untuk host API. Periksa sertifikat, akses dari web, penolakan origin asing, cookie aman, dan penerimaan peristiwa SSE tanpa menunggu koneksi ditutup. Pastikan hanya Caddy yang memiliki port publik dan host lain tidak mencapai API.

## Uji HTTPS lokal

Jalankan `npm run test:staging` dari root dengan Docker Compose yang mendukung `!override`, curl dan Chromium Playwright. Gunakan `CHROMIUM_PATH` jika perlu. Skrip membangun dua situs, menjalankan migrasi dan seed di PostgreSQL terpisah, serta menguji API, undangan simulasi dan penerimaan heartbeat SSE di Chromium setelah muat ulang. Caddy menggantikan host statis untuk pengujian dan hanya membuka port HTTPS acak di loopback. Curl memeriksa sertifikat API dengan CA lokal. Hanya konteks Chromium sementara yang mengabaikan galat CA. Tidak ada perubahan pada DNS atau sertifikat sistem.

Periksa `stage.bara.test` dan `api.stage.bara.test` melalui tes ini. Nama tersebut hanya berlaku di dalam tes. Skrip menghapus proyek Docker sementara sesudah pengujian. Tes lokal tidak menguji DNS publik, konfigurasi Vercel yang terpasang, penerbitan sertifikat publik atau callback Midtrans. Untuk uji pembayaran ikuti [panduan sandbox](../../README.md#fase-5--midtrans-sandbox) dengan alamat API staging.

Caddy meneruskan aliran [text/event-stream](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#streaming) secara langsung. Pertahankan satu lapisan proxy di depan API agar alamat klien dan HTTPS dikenali. Jika API bermasalah, jeda layanan lewat layar gerai, periksa `stage_compose ps`, pulihkan versi terakhir yang kompatibel dengan skema dan periksa kembali status pesanan sebelum membuka gerai.
