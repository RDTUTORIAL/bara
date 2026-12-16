# Fase 3 · Menu dan harga BARA

**Goal** — Pelanggan melihat menu, waktu dan total yang bisa dikonfirmasi server. Pengelola dapat memperbarui harga, ketersediaan, wilayah dan jadwal.

**Architecture** — Prisma menyimpan kapasitas dapur, kuota produk dan penawaran sesi. NestJS memeriksa ulang pada konfirmasi. React membaca katalog dan gerai bersama melalui TanStack Query. Situs demo tetap mandiri.

**Tech Stack** — TypeScript, Zod, PostgreSQL 17, NestJS, Prisma, React, Vite dan Playwright.

**Spec** — [Rancangan](../specs/2026-12-16-bara-production-design.md), [aturan](../../production/TRANSACTIONS.md), [API](../../production/API.md), [urutan](../../production/ROADMAP.md).

## Global Constraints

- Empat pizza dan racikan. Rupiah utuh. WITA hari yang sama, jam bulat, kuota awal nol. Gerai lokal tetap dijeda.
- Penawaran lima menit tanpa kontak, penahanan stok, pesanan atau pembayaran. Pertahankan demo serta identitas BARA.
- Gunakan sesi, CSRF, izin admin atau pemilik, kontrol versi dan audit fase 2. Migrasi aditif.

## Review Focus

- Harga suntikan, opsi ganda dan kombinasi tidak sah harus ditolak.
- Zona asing, slot lewat dan kuota kosong tidak boleh menghasilkan penawaran.
- Jam dapur boleh mendahului jam tiba. Segera tidak boleh memindahkan janji saat konfirmasi.
- Sesi lain, harga berubah, penawaran kedaluwarsa atau gerai dijeda harus menggagalkan konfirmasi.
- Admin tidak boleh menimpa perubahan serentak. Gangguan API tidak boleh memicu checkout demo atau menghapus keranjang.

### Task 1: Harga, jam dan penyimpanan

**Files** — apps/api/{prisma,src/catalog,test/catalog.test.mjs,package.json}
**Interfaces** — Pilihan ketat, hitung harga per baris dan cari jam produksi untuk rentang penerimaan.
- [ ] Jalankan `npm run test:api` dengan contoh nominal dan waktu. Amati kegagalan sebelum implementasi.
- [ ] Tambah skema dan migrasi, uji ulang dan commit aturan.

### Task 2: API dan kontrol staf

**Files** — apps/api/{src,test}, scripts/access-contract.mjs, src/accessRoutes.ts, docs/production/access.openapi.json, .vercelignore
**Interfaces** — GET catalog/store/slots, POST quotes dan konfirmasi, pengaturan staf berversi.
- [ ] Uji sesi, versi, kuota dan perubahan harga lewat `npm run test:integration` sebelum memasang rute.
- [ ] Implementasikan transaksi dan DTO, jalankan `npm run contract` dan tes integrasi, commit API.

### Task 3: Pelanggan dan pengelola

**Files** — src/, package*.json, tests/access.mjs
**Interfaces** — Katalog dan jadwal bersama, formulir pengelola, persetujuan total terikat pilihan.
- [ ] Jalankan `npm run test:access` untuk skenario baru sebelum menghubungkan web.
- [ ] Uji perubahan harga dua layar, penanganan galat, regresi demo, build dan commit web.

### Task 4: Panduan dan audit

**Files** — README.md, docs/{DESIGN_NOTES.md,production}
**Interfaces** — Panduan mencoba fase 3 dan batas sebelum pesanan.
- [ ] Periksa migrasi, kontrak, izin, build, unit, PostgreSQL, Chromium dan audit npm.
- [ ] Perbarui panduan sesuai bukti, commit dan tinjau diff akhir.
