# Fase 4 · Pesanan lokal BARA

**Goal** — Satu penawaran menghasilkan satu pesanan tersimpan yang dapat ditemukan kembali, dibatalkan dan dilihat oleh pihak yang berhak.

**Architecture** — Gunakan transaksi PostgreSQL untuk menyelaraskan perubahan gerai, pemesanan dan pelepasan kuota. Gunakan kembali perhitungan katalog. Pisahkan salinan item dari kontak. Bukti mengikuti sesi atau akun, tautan tamu hanya memberi akses baca. React memulihkan hasil dari API saat respons hilang.

**Tech Stack** — NestJS, Prisma, PostgreSQL, Zod, React, Playwright.

**Spec** — [Rancangan](../specs/2026-12-16-bara-production-design.md), [API](../../production/API.md), [Data](../../production/DATA.md), [Transaksi](../../production/TRANSACTIONS.md), [Cakupan](../../production/ROADMAP.md).

## Global Constraints

- Lokal dengan data uji. Simpan niat bayar SNAP tertunda tanpa menghubungi penyedia, menagih, mengaktifkan tunai atau menerbitkan tiket. Gerai utama tetap dijeda dan build publik tetap demo.
- Pemeriksaan ulang dan reservasi atomik atas kuota harian dan jam mulai dapur. Tahan 15 menit, lepaskan tepat sekali bila dibatalkan atau kedaluwarsa.
- Gunakan sesi, CSRF, asal terdaftar, kunci idempotensi dan hak akses fase sebelumnya. Jangan simpan kontak atau token akses dalam penyimpanan browser. Pertahankan desain, keyboard, 2D serta mode gerak terbatas.

## Review Focus

- Klik paralel, dua kunci untuk penawaran yang sama, perubahan isi dan respons hilang tidak membuat pesanan kedua.
- Perebutan unit terakhir antarukuran atau jam yang sama dan pengurangan kuota oleh staf tidak boleh melampaui kapasitas.
- Pembatalan dan kedaluwarsa bersamaan tidak boleh melepas stok dua kali. Bukti tidak boleh berubah mengikuti menu.
- Nomor pesanan saja tidak memberi akses. Tautan tamu sekali pakai tidak membocorkan kontak, tidak memberi izin menulis dan tidak mengaitkan pesanan ke akun.
- Perubahan sesi, koneksi putus, muat ulang dan perubahan keranjang tidak boleh membocorkan bukti atau menghilangkan pizza yang belum dipesan.

### Task 1: Pesanan dan reservasi

**Files** — apps/api/{prisma,src/orders,src/catalog,src/access,src/app.ts,test}
**Interfaces** — POST /orders dan /orders/:id/cancellations, GET /orders/:id, pekerja kedaluwarsa, kuota bersama.
- [ ] Jalankan `npm run test:integration` untuk melihat kegagalan rute, persaingan, tenggat dan pelepasan sebelum implementasi.
- [ ] Tambah migrasi aditif, aturan dan transaksi. Uji PostgreSQL, API dan commit.

### Task 2: Riwayat dan izin

**Files** — apps/api/{src,test}, scripts/access-contract.mjs, src/accessRoutes.ts, docs/production/access.openapi.json, .vercelignore
**Interfaces** — GET /orders, POST /orders/:id/access-links dan /guest-access, rotasi sesi.
- [ ] Uji akses silang, riwayat akun, sekali pakai, kedaluwarsa dan rotasi.
- [ ] Terapkan batas izin, hasilkan kontrak dengan `npm run contract` dan uji integrasi ulang. Commit.

### Task 3: Checkout dan bukti

**Files** — src/, tests/access.mjs, tests/*.test.mjs
**Interfaces** — /checkout, /pesanan, /pesanan/:id. Tautan fragmen dan pemulihan dengan referensi permintaan.
- [ ] Uji kegagalan alur baru dengan `npm run test:access`.
- [ ] Hubungkan checkout, riwayat, bukti, pembatalan dan berbagi. Uji alur Chromium dan build demo. Commit.

### Task 4: Panduan dan audit

**Files** — README.md, docs/{DESIGN_NOTES.md,production}
**Interfaces** — Panduan mencoba pemesanan lokal dan batas sebelum Midtrans.
- [ ] Periksa migrasi, skema, akses, pengujian, instalasi bersih, regresi dan keamanan.
- [ ] Perbarui panduan, commit dan tinjau cabang secara menyeluruh.
