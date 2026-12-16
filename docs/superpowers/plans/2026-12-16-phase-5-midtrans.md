# Fase 5 · Pembayaran Midtrans Sandbox

**Goal** — Buka satu sesi Snap per pesanan dan cocokkan dana lewat API terverifikasi hingga pengembalian penuh.

**Architecture** — NestJS memakai fetch ke host sandbox tetap. PostgreSQL mencatat niat dan pekerjaan sebelum jaringan. Pekerja dengan masa sewa singkat memeriksa status di luar transaksi lalu menerapkan hasil dengan kunci gerai fase 4. React membaca bukti server.

**Tech Stack** — PostgreSQL, Prisma, NestJS, Zod, React, Playwright. [Rancangan](../specs/2026-12-16-bara-production-design.md), [kontrak](../../production/API.md), [alur](../../production/TRANSACTIONS.md), [data](../../production/DATA.md), [cakupan](../../production/ROADMAP.md).

## Global Constraints

- Simulasi lokal terisolasi untuk tes. Koneksi eksternal hanya dengan konfigurasi sandbox lengkap. Pertahankan mode nonaktif, demo publik, gerai dijeda dan pemisahan staf. Tidak ada transaksi produksi, tunai atau tiket dapur.
- Tidak ada rahasia, token atau alamat pembayaran di log dan penyimpanan web. Waktu absolut, uang rupiah utuh. GET Status menentukan hasil. Jangan mengulang pembuatan sesi yang meragukan atau menghidupkan pesanan tertutup.
- Uji kecocokan dengan merchant dan dashboard hanya bila kredensial sandbox tersedia. Laporkan batas verifikasi.

## Review Focus

- Dua tab dan dua kunci tidak boleh menghasilkan sesi kedua. Pemilik saja dapat membuka Snap. Cegah pengalihan di luar sandbox dan kebocoran rahasia.
- Notifikasi palsu, duplikat, urutan terbalik, merchant atau nominal salah, status 404, respons hilang dan pekerja mati tidak membuat pesanan lunas tanpa bukti.
- Pembatalan, waktu habis, beberapa upaya, dana terlambat atau ganda dan pembalikan harus menjaga kuota, tagihan utama dan riwayat.
- Refund hanya untuk transaksi sah, satu kali, dengan persetujuan pemilik setelah autentikasi ulang. Jangan menyimpulkan pengembalian dari permintaan atau pengalihan browser.

### Task 1: Sesi Snap

**Files** — apps/api/{src,prisma,test}, .vercelignore
- [ ] Jalankan tes negatif konfigurasi dan sesi. Tambah migrasi aditif, konektor sandbox, enkripsi dan klaim sebelum jaringan.
- [ ] Uji permintaan paralel, sesi pembaca, normalisasi nominal, kegagalan jaringan dan penyimpanan. Commit.

### Task 2: Verifikasi dana

**Files** — apps/api/{src,test}
- [ ] Uji webhook, pekerja persisten, pemulihan, kedaluwarsa, pembatalan dan beberapa transaksi.
- [ ] Terapkan verifikasi dan riwayat pembayaran, rekonsiliasi dan kuota. Uji ulang dan commit.

### Task 3: Pengembalian

**Files** — apps/api/{src,test}, scripts/access-contract.mjs, src/accessRoutes.ts, docs/production/access.openapi.json
- [ ] Uji izin, transaksi bermasalah, persetujuan, kunci tetap, konfirmasi dan hasil tidak pasti.
- [ ] Implementasikan pengembalian penuh dan kasus dana. Buat kontrak, uji dan commit.

### Task 4: Web dan validasi

**Files** — src, tests, README.md, docs/{DESIGN_NOTES,production}
- [ ] Uji alur Chromium lalu hubungkan checkout, bukti dan kontrol pengembalian staf. Perbarui panduan konfigurasi dan pengujian.
- [ ] Jalankan tes web dan API, PostgreSQL, build, audit, kontrak, Chromium, pemeriksaan migrasi serta review keseluruhan. Commit.
