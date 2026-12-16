# Fase 2 · Akses BARA

**Goal** — Pelanggan dapat memakai akun terverifikasi atau tetap sebagai tamu. Setiap staf dikenali secara pribadi dan kehilangan akses setelah dicabut.

**Architecture** — Satu modul akses NestJS, PostgreSQL dan Prisma untuk sesi, identitas, token sekali pakai, alamat dan audit. Gunakan cookie host API, origin terpisah, formulir React dan kotak surat privat di komputer pengembang.

**Tech Stack** — Node 24.11+ atau 26, Argon2id bawaan Node, OTPAuth, Zod, Vite dan Playwright.

**Spec** — [Rancangan produksi](../specs/2026-12-16-bara-production-design.md), [API §1,3,4](../../production/API.md), [ERD](../../production/DATA.md), [urutan rilis](../../production/ROADMAP.md).

## Global Constraints

- Hanya pengembangan dan tes lokal. Gerai dijeda, pembayaran dinonaktifkan. Jangan mengirim surat ke luar, membuat akun bawaan, mengimpor bukti demo atau mengaktifkan order sungguhan.
- Tamu 7 hari, pelanggan 30 hari, staf 8 jam, autentikasi ulang 5 menit. Rotasi saat login, cabut setelah reset atau perubahan hak. Cookie HttpOnly, Secure, SameSite=Lax. Operasi tulis memerlukan origin dan X-CSRF-Token.
- Data privat hanya untuk pemiliknya, tanpa rahasia atau kontak di log. Pertahankan navigasi keyboard, layar 360–1920 px, alur pemesanan demo dan identitas BARA.

## Review Focus

- Dua pengguna bergantian di satu perangkat harus kehilangan akses akun sebelumnya.
- Dua konfirmasi bersamaan hanya boleh memakai satu tautan sekali.
- Pemulihan sandi tidak boleh membocorkan keanggotaan atau membiarkan sesi lama masuk lagi.
- Perubahan hak serentak tidak boleh menyisakan akses staf lama atau menonaktifkan pemilik aktif terakhir.
- Tautan yang dibuka di tab baru, sesi kedaluwarsa dan gangguan API harus dapat dipulihkan tanpa mengekspos data atau memaksa tamu mendaftar.

### Task 1: Sesi dan akun pembeli

**Files** — `apps/api/prisma/schema.prisma`, migrasi `20261216010000_access`, `apps/api/src/{app,config,access/*}.ts`, `apps/api/test/{database.test,access}.mjs`, `infrastructure/db.mjs` dan manifes npm.

**Interfaces** — `createApp(config)` menggunakan Database dan konfigurasi lokal. `GET /api/v1/session` menerbitkan `{ actor, csrfToken, expiresAt }`. Tambahkan rute pelanggan sesuai API §3, DTO ketat dan alamat per pemilik.

- [ ] Uji dengan `npm run test:integration`. Sebelum implementasi `assert.equal(session.status, 200)` gagal dengan 404. Uji origin, CSRF, rotasi, pembatasan, reset, token paralel dan alamat milik orang lain.
- [ ] Migrasikan data akses secara aditif, simpan hanya hash sesi dan token. Gunakan hash sandi asinkron, email lokal dengan fragmen tautan, konsumsi atomik dan pencabutan sesi pada reset.
- [ ] Jalankan `npm run test:api && npm run test:integration` hingga lulus. Commit perubahan sesi dan akun.

### Task 2: Akses dan jejak staf

**Files** — `apps/api/src/access/{staff,credentials,contracts,http}.ts`, `apps/api/src/owner.ts`, `apps/api/test/staff.mjs` dan skrip npm.

**Interfaces** — Gunakan sesi terpisah, kredensial, audit dan DTO dari tugas 1. Sediakan `GET /staff/session`, undangan, aktivasi, login TOTP, verifikasi ulang, logout dan `/staff/users` sesuai API §3. Pemilik pertama melalui perintah lokal sekali pakai.

- [ ] Uji login lintas origin, faktor kedua sekali pakai, izin pemilik, versi, pencabutan dua sesi, perlindungan pemilik terakhir dan audit. Awalnya `assert.equal(login.status, 200)` belum terpenuhi.
- [ ] Periksa izin di server setiap permintaan. Kunci perubahan staf, verifikasi ulang sebelum mutasi, batasi data audit dan simpan faktor kedua terenkripsi.
- [ ] Jalankan `npm run test:integration` hingga lulus. Commit akses staf.

### Task 3: Layar akun dan staf

**Files** — `src/{main,Shop,Account,Staff}.tsx`, `src/access.ts`, `src/access.css`, kontrak OpenAPI, `tests/access.mjs`, skrip dan CI.

**Interfaces** — Pakai kontrak tugas 1–2 dan dua origin `127.0.0.1` port 5173 dan 5174. `/akun` untuk pelanggan dan `/staf` untuk masuk dan memeriksa hak aktif. Dashboard gerai lengkap pada fase 6.

- [ ] Jalankan `npm run test:access` dengan Chromium di database sekali pakai. Awalnya judul halaman akun belum tersedia. Uji perangkat kecil, pendaftaran, tautan, sesi baru, profil, alamat, logout, akses staf dan pencabutan.
- [ ] Terbitkan OpenAPI dari kontrak yang diuji, pakai tipe yang sama di web. Bersihkan fragmen, tampilkan kesalahan, pertahankan opsi tamu dan segarkan sesi staf di setiap layar.
- [ ] Jalankan `npm run build && npm run test:access` hingga lulus. Commit formulir, pengujian dan kontrak.

### Task 4: Dokumentasi dan verifikasi

**Files** — `README.md`, `docs/production/{ROADMAP,API,DATA}.md`, `docs/DESIGN_NOTES.md` dan rencana ini.

**Interfaces** — Catat perintah dan hasil ketiga tugas, batas simulasi, pemulihan dan tahap selanjutnya.

- [ ] Uji instalasi bersih, migrasi ulang, ketepatan skema, keterbatasan izin, browser, build, audit dan regresi demo.
- [ ] Perbarui dokumentasi, jalankan `npm run typecheck && npm test && npm run test:api && npm run test:integration && npm run build`. Seluruh perintah harus lulus.
- [ ] Tinjau selisih dari fase 1 dan commit dokumentasi. Lakukan tinjauan independen sebelum penyerahan.
