# BARA

Situs pizza kayu bakar di Canggu. Fase 1 menambahkan API lokal NestJS dan katalog PostgreSQL. Website masih memakai data demo. Pemesanan, pembayaran dan pelacakan tetap berupa simulasi di browser.

## Menjalankan aplikasi

Gunakan Node.js 24.11+ pada seri 24 atau Node.js 26 dan npm. Jalankan semua perintah dari root proyek. Web dapat berjalan sendiri tanpa Docker.

```sh
npm install
npm run dev
```

## API dan PostgreSQL lokal

Pastikan Docker dengan Compose v2 atau lebih baru aktif. Setelah instalasi npm, buka terminal kedua.

```sh
npm run db:setup
npm run start:api
```

`db:setup` menjalankan PostgreSQL 17 di `127.0.0.1:54329`, menerapkan migrasi Prisma, membangun API dan mengisi data contoh. Saat pertama dijalankan, skrip membuat `apps/api/.env` dari [templat](apps/api/.env.example) dengan sandi acak. File ini diabaikan Git. Simpan bersama volume lokal. Mengganti sandi di file saja tidak mengubah sandi di volume yang sudah ada.

Konfigurasi API hanya mengizinkan lingkungan `development` dengan database `bara` atau `test` dengan `bara_test`, host `127.0.0.1`, pengguna `bara` dan `PAYMENTS_MODE=disabled`. Biarkan variabel tersebut serta `DATABASE_URL` dari proyek lain tidak aktif di terminal. Jika port bentrok, ganti `API_PORT` atau port pada URL lokal di `apps/api/.env`, kemudian jalankan kembali dua perintah di atas.

Setiap lokasi checkout memiliki nama proyek Compose sendiri. Jika menjalankan dua salinan sekaligus, beri keduanya port PostgreSQL dan API yang berbeda. Sebelum memindahkan checkout, catat nama proyek dari `docker compose ls`. Untuk memakai kembali volume setelah pindah, pertahankan file konfigurasi dan tetapkan `BARA_DB_PROJECT` ke nama lama di file tersebut. Instalasi awal dengan volume `bara-local_postgres_data` memakai `BARA_DB_PROJECT=bara-local`. Jangan bagikan nama proyek yang sama antara dua instalasi aktif.

| Pemeriksaan | Hasil |
| --- | --- |
| [Proses API](http://127.0.0.1:3000/health/live) | HTTP 200 selama proses melayani permintaan |
| [Kesiapan database](http://127.0.0.1:3000/health/ready) | HTTP 200 bila API dapat membaca tabel pengaturan gerai. HTTP 503 bila koneksi atau migrasi belum siap. |

Gerai dimulai dalam keadaan dijeda. Seed mengambil empat menu, racikan, varian, pilihan dan enam zona dari [data demo](src/order.ts). Mengulanginya menambahkan baris yang belum ada dan mempertahankan harga yang diubah. Belum ada endpoint publik untuk katalog, akun atau transaksi.

| Perintah | Fungsi |
| --- | --- |
| `npm run db:up` | Nyalakan kembali database, tunggu sampai sehat |
| `npm run db:down` | Hentikan database tanpa menghapus volume |
| `npm run db:migrate` | Terapkan migrasi tertunda |
| `npm run db:seed` | Bangun API dan isi data lokal secara atomik |
| `npm run build:api` | Hasilkan Prisma Client dan kompilasi API setelah perubahan |

Untuk berhenti, tekan Ctrl+C di terminal API dan web, lalu jalankan `npm run db:down`. Untuk mengecek pemulihan, biarkan API hidup saat menjalankan `db:down` dan `db:up`. Kesiapan harus kembali dari 503 ke 200 tanpa restart API.

Lihat [peta jalan produksi](docs/production/ROADMAP.md) untuk batas setiap fase. Skema lokal menggunakan [Prisma dengan NestJS](https://docs.nestjs.com/recipes/prisma) dan [seed eksplisit](https://www.prisma.io/docs/orm/prisma-migrate/workflows/seeding). Lockfile membatasi dependensi `effect` milik `@prisma/config` karena [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw). Tinjau kembali saat memperbarui Prisma.

## Pengujian

Gunakan `npm ci` untuk instalasi bersih dengan lockfile. Tes integrasi membutuhkan Docker serta Compose dengan opsi `--wait`. Tes membuat proyek Compose dengan nama, kredensial, port dan volume sementara sendiri. Hanya volume tes itu yang dihapus saat selesai.

```sh
npm run typecheck
npm test
npm run test:api
npm run test:integration
npm audit --audit-level=high
npm run build
npm run preview -- --host 127.0.0.1
```

Biarkan server pratinjau berjalan. Di terminal kedua, pasang Chromium dan FFmpeg Playwright untuk pengujian dan perekaman.

```sh
npx playwright install chromium
export BARA_URL=http://127.0.0.1:4173
npm run test:browser
npm run test:experience
npm run test:revision
npm run test:performance
```

Variabel `CHROMIUM_PATH` dapat menunjuk ke instalasi Chromium lokal. Pengujian peramban memakai server pengembangan di port 5173 jika `BARA_URL` kosong. Gunakan `BARA_CAPTURES` untuk menyimpan hasil pemeriksaan visual di direktori tersendiri.

## Rekaman v2

Setelah build, skrip ini membuka server pratinjau sendiri. Jalankan satu per satu untuk merekam perjalanan halaman, sampel posisi tiap 2%, dan pemeriksaan jalur 3D.

```sh
npm run record:parity -- v2
node scripts/recon/pins.mjs v2
node scripts/recon/depth.mjs
node scripts/recon/sheet.mjs v2
```

Perintah terakhir juga membaca pengukuran acuan dan v1 di `docs/parity`. Mode `before` memerlukan build asli v1. Rekaman tambahan untuk alur pesanan dapat dibuat dengan variabel `BARA_ORDER_VIDEO=docs/build/video/v2` saat menjalankan `npm run test:revision`. Uji 3D terpisah menyembunyikan identitas perender di konteks Playwright agar SwiftShader bisa mengompilasi shader. Aplikasi biasa menggunakan cadangan foto pada perender tersebut.

## Rekaman v1

Perintah berikut memperbarui rekaman dan gambar di `docs/build` serta `docs/reference`. Akses jaringan hanya diperlukan untuk halaman acuan. Pengamatan memakai pratinjau publik tanpa membuka materi berbayar.

```sh
npm run record -- build
npm run record -- reference
npm run record -- reference desktop controls
npm run record -- reference mobile controls
```

Tambahkan `desktop` atau `mobile` setelah mode untuk merekam satu ukuran. `DENSE_FRAMES=1` menambahkan sampel setiap 2% jarak lokal di setiap panggung tertahan. Sampel standar memakai 5% jarak halaman dan 2% di area tertahan.

Pasangan cuplikan dapat dibuat ulang dengan perintah `node scripts/recon/compare.mjs` setelah kedua set rekaman tersedia. Perintah ini memakai FFmpeg dan ImageMagick dari PATH.

## Bahan laporan

- [Draf BAB I–V dalam Word](docs/tugas/Laporan-BARA.docx) dan [PDF](docs/tugas/Laporan-BARA.pdf). Lengkapi identitas, bukti kerja di Figma dan hasil uji peserta sebelum pengumpulan.
- [Demo klik luring](docs/tugas/Demo-BARA.html). Buka berkas lokal di peramban, lalu pilih Pesan Margherita. Data dan pilihan pada demo sudah terisi.
- [Paket Figma](docs/tugas/BARA-Figma.zip). Ekstrak dan baca `BACA-DULU.txt` untuk membuat frame dari cuplikan layar dan mengimpor diagram.
- [Laporan revisi v2](docs/REVISION_REPORT.md)
- [Perbandingan v1, v2 dan acuan](docs/PARITY.md)
- [Lembar merek](docs/BRAND.md)
- [Enam putaran evaluasi](docs/CRITIQUE.md)
- [Catatan desain dan alur pemesanan](docs/DESIGN_NOTES.md)
- [Studi gerak acuan](docs/REFERENCE_ANALYSIS.md)
- [Daftar gambar dan prompt](assets/IMAGE_PROMPTS.md)
- [Verifikasi dan perbandingan](docs/VERIFICATION.md)
