# Fase 6 · Operasional gerai

**Goal** — Kasir memutuskan pesanan online terverifikasi, dapur mendapat tepat satu tiket dan pelanggan mengikuti pesanan sampai serah terima.

**Architecture** — Gunakan aplikasi staf yang ada. Server menghitung tindakan berdasarkan sesi, tahap dan pembayaran. Transisi menggunakan kunci keanggotaan lalu kunci gerai, versi pesanan dan kunci permintaan. PostgreSQL menyimpan tiket, perubahan kuota, audit dan histori bersama.

**Tech Stack** — NestJS, Prisma, PostgreSQL, Zod, React, Playwright. [Rancangan yang disetujui](../specs/2026-12-16-bara-production-design.md), [kontrak](../../production/API.md), [transaksi](../../production/TRANSACTIONS.md), [peta jalan](../../production/ROADMAP.md).

## Global Constraints

- Gunakan izin staf dan mode pembayaran fase 5. Tanpa uang tunai, bypass pembayaran, perubahan gerai lokal, deployment atau SSE.
- Jaga demo, pemisahan peran dan privasi. Jadwal WITA. Data uji hanya di basis data sementara.

## Review Focus

- Dua staf menerima bersamaan dan pengulangan setelah respons hilang harus menghasilkan tepat satu tiket dengan histori konsisten.
- Dapur tidak boleh menerima kontak, catatan bebas pelanggan, harga atau data pembayaran. Kasir tidak boleh menjalankan tindakan dapur.
- Waktu persiapan dan kapasitas harus masih layak saat diterima. Kuota terpakai tidak boleh kembali setelah pembuatan dimulai.
- Penolakan dan pembatalan harus menangani uang sekali. Sengketa menahan proses, termasuk serah terima. Penyelesaian tidak menghidupkan pesanan batal.
- Laporan WITA tidak menghitung tagihan tertunda sebagai dana masuk. Layar staf harus aman saat koneksi terputus atau peran dicabut.

### Task 1: Kasir dan tiket

**Files** — apps/api/{prisma,src,test}, .vercelignore
- [ ] Uji antrean, detail, izin, validasi, versi dan penerimaan paralel dengan tes integrasi. Tambah skema dan kontrak Zod.
- [ ] Terapkan urutan ACCEPT → PREPARE → BAKE → PACK → READY_FOR_PICKUP atau DISPATCH → COMPLETE, penolakan, pembatalan, peringatan dan waktu dapur. Uji PostgreSQL lalu commit.

### Task 2: Insiden dan laporan

**Files** — apps/api/{src,test}, scripts/access-contract.mjs, docs/production/access.openapi.json, src/accessRoutes.ts
- [ ] Uji pembalikan sebelum dan sesudah serah terima, pemulihan, kuota serta ringkasan WITA.
- [ ] Hubungkan penyelesaian insiden dengan tiket dan laporan harian. Jalankan tes dan bangkitkan kontrak. Commit.

### Task 3: Web dan validasi

**Files** — src, tests, apps/api/test, README.md, docs/{DESIGN_NOTES,production}
- [ ] Uji kasir, dapur, bukti pelanggan dan laporan di Chromium. Buat layar per peran dan pemulihan saat koneksi gagal.
- [ ] Perbarui panduan dan uji build, tipe, kontrak, integrasi, migrasi, aplikasi lokal, demo dan aksesibilitas. Commit dan review.
