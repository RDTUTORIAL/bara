# BARA Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Jalankan demo dan API lokal dengan PostgreSQL yang dapat dimigrasi, diisi, diputus, dan dipulihkan secara teruji.

**Architecture:** Vite tetap di root. NestJS dalam workspace npm memakai Prisma dan PostgreSQL privat di Compose. Belum ada endpoint transaksi.

**Tech Stack:** Node 24 LTS atau 26, TypeScript, NestJS, Prisma 7, PostgreSQL 17, Docker Compose, node:test, Playwright.

**Spec:** [Rancangan produksi](../specs/2026-12-16-bara-production-design.md) dan [fase 1A–1E](../../production/ROADMAP.md).

## Global Constraints

- Tanpa layanan berbayar, data pribadi, staging, atau kredensial produksi.
- Pertahankan `npm install`, `npm run dev`, `npm test` dan `npm run build` di root.
- Hanya akses loopback. Harga IDR utuh, Asia/Makassar, 16.00–23.00 WITA.
- Gunakan branch lokal dan salinan sumber sebelum perubahan. Pisahkan database uji.

## Review Focus

- Konfigurasi hilang atau upaya membuka transaksi harus gagal tanpa membocorkan URL.
- Koneksi PostgreSQL yang terputus dan pulih harus terdeteksi pada proses yang sama.
- Seed berulang tidak boleh menggandakan baris atau menimpa harga yang diubah.
- Harga negatif, kombinasi ganda dan zona tidak valid harus ditolak database.
- Build dan pengujian dari checkout baru tidak boleh bergantung pada file lokal.

### Task 1: Kondisi awal dan API

- [ ] Bandingkan HEAD bare dengan file kerja memakai indeks terpisah. Verifikasi bundle dan periksa `npm test`, `npm run build`, `npm run test:browser`.
- [ ] Tambah `apps/api/test/health.test.mjs`. Uji `GET /health/live` 200 dan `GET /health/ready` 503 pada URL lokal tak terhubung. Pastikan konfigurasi buruk ditolak tanpa memantulkan kata sandi.
- [ ] Jalankan tes sebelum implementasi. Buat `apps/api/src/{config,app,main,database}.ts` dengan `createApp(config)`, konfigurasi tervalidasi, health check tanpa detail internal dan penutupan koneksi. Daftarkan workspace npm, build TypeScript dan pengaturan Prisma.
- [ ] Jalankan `npm run test:api`, periksa 200/503 dan ketiadaan jalur order. Commit fondasi.

### Task 2: Database lokal

- [ ] Tambah `apps/api/test/database.test.mjs` untuk PostgreSQL sementara dengan Compose. Sebelum migrasi, cek readiness gagal. Setelah migrasi periksa readiness 200 dan perubahan 200 → 503 → 200 saat DB diputus dan dipulihkan.
- [ ] Uji dua kali deploy dan seed. Periksa 5 produk, 9 varian, pilihan racik/ekstra, 6 zona serta constraint dan harga edit. Amati kegagalan sebelum menambahkan migrasi dan seed.
- [ ] Buat `infrastructure/compose.yaml`, skema, SQL migrasi dan seed di `apps/api/prisma`. Batasi bind, tetapkan kredensial per instalasi, gunakan fixture katalog dari `src/order.ts`.
- [ ] Jalankan `npm run test:integration` dengan Docker terisolasi. Periksa migrasi dan constraint. Commit database dan pengujian.

### Task 3: Integrasi dan bukti

- [ ] Tambahkan `.github/workflows/ci.yml` dan petunjuk di `README.md`. Cegah artefak lokal masuk deployment.
- [ ] Uji `npm ci`, pemeriksaan tipe, unit dan integrasi, build dan alur browser dari salinan bersih. Uji start, shutdown dan pemulihan pada instalasi lokal. Catat hasil di [peta jalan](../../production/ROADMAP.md).
- [ ] Audit dependensi, tinjau diff terhadap salinan awal, commit perubahan, minta review independen, dan jalankan pemeriksaan akhir.
