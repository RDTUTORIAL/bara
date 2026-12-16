# Fase 7 · Integrasi langsung dan staging

**Goal** — Pelanggan, kasir dan dapur mengikuti pesanan yang sama, termasuk sesudah jaringan atau API putus. Uji melalui tiga host HTTPS dengan data sementara.

**Architecture** — Satu API mendengar PostgreSQL LISTEN. Transaksi yang mengubah versi pesanan mengirim NOTIFY saat commit. SSE mengirim petunjuk nomor dan versi sesudah memeriksa izin. REST memulihkan keadaan saat menyambung dan setelah putus. Pisahkan build demo, toko dan staf. Caddy menangani HTTPS staging.

**Tech Stack** — NestJS, Prisma, pg, PostgreSQL 17, React, Vite, Chromium, Docker dan Caddy. [Rancangan yang disetujui](../specs/2026-12-16-bara-production-design.md) dan [peta jalan](../../production/ROADMAP.md).

## Global Constraints

- Pertahankan demo dan konfigurasi lokal. Tidak ada uang sungguhan, publikasi, pengiriman surat, akses ke pesanan lokal atau pembukaan gerai. Gunakan data simulasi dan domain uji bila target staging belum tersedia.
- Tanpa rahasia atau data pelanggan di SSE. Semua mutasi tetap melalui REST.

## Review Focus

- Periksa akses tamu, lintas pesanan, pencabutan sesi, perubahan peran dan pemisahan dapur dari kasir.
- Uji putus, kegagalan pembacaan, penyambungan, loncatan versi, pembatalan, koneksi macet dan pemulihan tanpa kemajuan palsu.
- Periksa isolasi staging dari demo dan produksi, HTTPS, cookie, CORS, reverse proxy, domain, akses database dan kredensial.

### Task 1: Peristiwa dan hak akses

**Files** — apps/api/src, apps/api/test, apps/api/package.json, package-lock.json, scripts/access-contract.mjs, src/accessRoutes.ts, docs/production/access.openapi.json.
- [ ] Uji stream dengan cookie, origin, sesi tamu, staf dan perubahan versi. Hubungkan NOTIFY dalam transaksi, pasang listener serta tutup saat izin berubah. Uji integrasi dan kontrak.

### Task 2: Tampilan tiga perangkat

**Files** — src, tests, apps/api/test.
- [ ] Hubungkan bukti, antrean dan tiket dengan SSE, baca ulang dengan REST saat tersambung, gunakan polling cadangan dan tanda status koneksi. Uji Chromium dengan tiga konteks sekaligus, pemulihan dan privasi.

### Task 3: HTTPS staging dan audit

**Files** — infrastructure, apps/api, src, scripts, package.json, vite.config.ts, README.md, docs.
- [ ] Siapkan konfigurasi staging terisolasi, build web terpisah, Caddy dan panduan. Uji HTTPS, domain, pengalihan rute, cookie dan koneksi SSE. Validasi tes, tipe, build, audit dan tinjauan akhir.
