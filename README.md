# BARA

Situs demo pizza kayu bakar di Canggu. Beranda memuat empat pizza, peracik di /racik, cerita pembuatan, peta bahan dan lokasi. Pemesanan, pembayaran dan pelacakan berlangsung di peramban sebagai simulasi.

## Menjalankan aplikasi

Gunakan Node.js 22.13+ dan npm. Versi yang dipakai untuk verifikasi adalah Node.js 26.8.2.

```sh
npm install
npm run dev
```

## Pengujian

```sh
npm test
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
