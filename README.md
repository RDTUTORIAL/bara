# BARA

Situs pizza kayu bakar di Canggu. Fase 7 menyinkronkan status pesanan pelanggan, kasir dan dapur lewat API. Gunakan data contoh. Antrean memerlukan pembayaran terverifikasi. Midtrans Sandbox nonaktif secara bawaan. Situs publik berjalan di Vercel dengan Supabase dan R2, lihat [VERCEL.md](docs/production/VERCEL.md). Build tanpa `BARA_SITE_DOMAIN` tetap demo.

## Menjalankan aplikasi

Gunakan Node.js 24.11+ pada seri 24 atau Node.js 26 dan npm. Jalankan semua perintah dari root proyek. Pengembangan lokal di `127.0.0.1:5183` memerlukan API dan PostgreSQL di bawah. Untuk mencoba demo mandiri tanpa Docker gunakan `npm run build` lalu `npm run preview`.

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

Konfigurasi API hanya mengizinkan lingkungan `development` dengan database `bara` atau `test` dengan `bara_test`, host `127.0.0.1`, pengguna `bara` dan nilai awal `PAYMENTS_MODE=disabled`. Sandbox hanya bisa diaktifkan pada `development`. Biarkan variabel tersebut serta `DATABASE_URL` dari proyek lain tidak aktif di terminal. Jika port bentrok, ganti `API_PORT` atau port pada URL lokal di `apps/api/.env`, kemudian jalankan kembali dua perintah di atas.

Setiap lokasi checkout memiliki nama proyek Compose sendiri. Jika menjalankan dua salinan sekaligus, beri keduanya port PostgreSQL dan API yang berbeda. Sebelum memindahkan checkout, catat nama proyek dari `docker compose ls`. Untuk memakai kembali volume setelah pindah, pertahankan file konfigurasi dan tetapkan `BARA_DB_PROJECT` ke nama lama di file tersebut. Instalasi awal dengan volume `bara-local_postgres_data` memakai `BARA_DB_PROJECT=bara-local`. Jangan bagikan nama proyek yang sama antara dua instalasi aktif.

| Pemeriksaan | Hasil |
| --- | --- |
| [Proses API](http://127.0.0.1:3000/health/live) | HTTP 200 selama proses melayani permintaan |
| [Kesiapan database](http://127.0.0.1:3000/health/ready) | HTTP 200 bila API dapat membaca tabel pengaturan gerai. HTTP 503 bila koneksi atau migrasi belum siap. |

Gerai dimulai dalam keadaan dijeda. Seed mengambil empat menu, racikan, varian, pilihan dan enam zona dari [data demo](src/order.ts). Mengulanginya menambahkan baris yang belum ada dan mempertahankan harga yang diubah. Selama API tidak dapat dihubungi, web lokal menawarkan percobaan ulang. Harga demo hanya digunakan di situs demo.

| Perintah | Fungsi |
| --- | --- |
| `npm run db:up` | Nyalakan kembali database, tunggu sampai sehat |
| `npm run db:down` | Hentikan database tanpa menghapus volume |
| `npm run db:migrate` | Terapkan migrasi tertunda |
| `npm run db:seed` | Bangun API dan isi data lokal secara atomik |
| `npm run build:api` | Hasilkan Prisma Client dan kompilasi API setelah perubahan |

Untuk berhenti, tekan Ctrl+C di terminal API dan web, lalu jalankan `npm run db:down`. Untuk mengecek pemulihan, biarkan API hidup saat menjalankan `db:down` dan `db:up`. Kesiapan harus kembali dari 503 ke 200 tanpa restart API.

Lihat [peta jalan produksi](docs/production/ROADMAP.md) untuk batas setiap fase. Skema lokal menggunakan [Prisma dengan NestJS](https://docs.nestjs.com/recipes/prisma) dan [seed eksplisit](https://www.prisma.io/docs/orm/prisma-migrate/workflows/seeding). Lockfile membatasi dependensi `effect` milik `@prisma/config` karena [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw). Tinjau kembali saat memperbarui Prisma.

## Akses pelanggan dan staf

Jika sebelumnya memakai fase 1–3, hentikan API lama, ulangi `npm install` dan `npm run db:setup`, lalu jalankan lagi `npm run start:api` dan `npm run dev` di terminal terpisah. Migrasi menambahkan tabel pesanan tanpa menghapus data lama. Jangan menghapus volume atau mengganti `BARA_FACTOR_KEY` yang dibuat di `apps/api/.env`. Kehilangan kunci itu membuat faktor kedua staf yang sudah ada tidak bisa dibaca. Saat mengubah port API, samakan `VITE_API_PORT` di terminal yang menjalankan Vite.

### Pelanggan dan tamu

1. Buka [Akun saya](http://127.0.0.1:5183/akun) lewat ikon orang atau navigasi ponsel. Gunakan data uji. Pilih **Buat akun** dan masukkan email serta sandi 15–128 karakter.
2. Jalankan `npm run mail:local` di terminal interaktif. Buka tautan verifikasi terbaru dan masukkan kembali sandi pendaftaran. Tautan berlaku 24 jam. Jika kedaluwarsa, daftar lagi dengan email yang sama. Akun yang sudah terverifikasi tidak akan ditimpa.
3. Masuk, simpan profil dan alamat. Tambahkan pizza lalu pilih **Gunakan data akun** dan **Pakai data di checkout**. Pada tahap pengiriman pilih alamat tersimpan. Untuk memesan sebagai tamu, isi formulir checkout langsung tanpa membuka akun.
4. Gunakan **Lupa sandi?** untuk mencoba pemulihan. Tautan terakhir berlaku 15 menit. Setelah berhasil, semua sesi akun tersebut berakhir. Menyelesaikan verifikasi atau reset juga mengakhiri sesi pelanggan lain yang sedang terbuka di browser yang sama.

### Pemilik dan staf

Untuk mencoba tanpa aplikasi autentikator, buat satu pemilik uji setelah `npm run build:api`:

```sh
npm run -s staff:demo   # email dan sandi acak
npm run -s staff:code   # kode autentikator berikutnya
```

Menjalankan `staff:demo` lagi mengganti sandi dan mengakhiri sesinya. Kedua perintah hanya berjalan di lingkungan `development`. Langkah di bawah memperagakan undangan sebenarnya.

Halaman staf ada di web yang sama, di `/staf`. Untuk pertama kali, gunakan alamat uji milik pemilik yang belum pernah dipakai akun pelanggan.

```sh
npm run owner:invite -- pemilik@example.test
npm run mail:local
```

Buka tautan undangan dan pindai kode QR dengan aplikasi autentikator TOTP. Kunci manual ada di samping QR untuk kode berbasis waktu, 6 angka, 30 detik. Buat sandi lalu masukkan kode. Undangan berlaku 24 jam. Sebelum aktivasi, perintah yang sama untuk alamat yang sama mengganti undangan sebelumnya. Setelah aktivasi, pembuatan pemilik awal ditutup. Untuk masuk berikutnya, buka [akses staf](http://127.0.0.1:5183/staf).

Pemilik mengonfirmasi ulang sandi dan **kode baru** sebelum mengundang atau mengubah staf. Konfirmasi berlaku 5 menit. Anggota lain menerima tautan lewat kotak surat lokal yang sama. Jika perlu mengirim ulang undangan, gunakan email dan peran yang sama. Perubahan peran atau status mencabut sesi yang terdampak. Kasir dan dapur langsung masuk ke antrean sesuai peran. Admin dan pemilik mendapat menu samping.

### Mengelola menu

Buka **Menu** di layar staf sebagai pemilik atau admin.

1. **Tambah pizza** meminta foto, nama, bahan, dua harga dan kuota hari ini. Foto diambil dari atas, JPG, PNG atau WebP, sisi terpendek 600 piksel, maksimal 10 MB. Server memotongnya menjadi bulat bila latarnya tidak transparan dan membuang data kamera. Menu memuat paling banyak 12 pizza selain racikan.
2. Sakelar **Dijual** menandai pizza habis tanpa menghapusnya. **Ubah** membuka harga, foto, tambahan, penyaring dan asal bahan.
3. **Hapus pizza** ada di halaman ubah dan meminta konfirmasi. Pesanan lama tidak berubah. Pizza terakhir dan racikan tidak bisa dihapus.

Tanpa konfigurasi R2, foto lokal tersimpan di `~/.local/state/bara/media-<id>`.

## Mencoba pesanan tanpa gateway

1. Masuk lewat [layar staf](http://127.0.0.1:5183/staf) sebagai pemilik atau admin. Untuk instalasi baru, ikuti bagian **Pemilik dan staf** di atas.
2. Buka **Jadwal dan kuota**. Pilih jam buka dan tutup, lalu isi jumlah pizza yang bisa mulai dibuat tiap jam dan batas tiap menu. Contoh uji pukul 17.01 WITA memakai kuota 3 pada jam 17 dan 18, batas 6 untuk Margherita serta 5 untuk racikan. Pilih **Simpan jadwal**, lalu **Buka layanan** di **Ringkasan**. Kuota harus diisi kembali setiap hari. Tanpa kuota, gerai tidak memberi penawaran.
3. Di [web pelanggan](http://127.0.0.1:5183/menu/margherita), tambahkan Margherita 28 cm, pilih **Checkout**, isi data uji dan pilih antar ke Canggu. Pilih **Segera** dan **Cek harga**. Pada harga awal, Rp85.000 ditambah Rp15.000 menghasilkan Rp100.000. Ambil sendiri gratis. Ketersediaan mengikuti jam server dan sisa waktu persiapan, termasuk perjalanan.
4. Tekan **Buat pesanan**. Jika staf mengubah harga sebelum langkah ini, penawaran baru perlu disetujui lagi. Satu penawaran berlaku 5 menit. Sesudah pesanan tersimpan, bukti memuat nomor, waktu penerimaan, harga dan batas waktu. Status **Menunggu pembayaran** hanya untuk pengujian. Pemesanan menahan kuota 15 menit dan tidak memanggil Midtrans.
5. Buka **Riwayat pesanan** dari keranjang atau halaman akun. Tamu juga bisa memilih **Buat tautan baca** di bukti dan membukanya sekali di jendela privat dalam 10 menit. Penerima tidak bisa melihat data pribadi, membagikan ulang lewat aplikasi atau membatalkan. Akun menyimpan riwayatnya sendiri. Bukti tamu sebelum login hanya ikut ke sesi pengganti di browser itu hingga keluar.
6. Pilih **Batalkan pesanan → Ya, batalkan** atau tunggu hingga tenggat. Muat ulang bukti untuk melihat status dan waktu pembatalan. Kuota kembali setelah pelepasan tercatat di server.
7. Jika koneksi putus sesudah menekan tombol, pilih **Periksa pesanan** atau muat ulang checkout di tab itu. Server mencari bukti atau menutup penawaran yang belum dipakai agar permintaan terlambat tidak membuat pesanan ganda. Cek [riwayat](http://127.0.0.1:5183/pesanan) sebelum membuat pesanan lain. Aplikasi hanya mengurangi jumlah pizza yang telah dikonfirmasi server.
8. **Menu** juga bisa menutup satu produk atau bahan. **Area antar** mengatur tarif, durasi dan status zona. Jika data berubah di perangkat lain, pilih **Muat data terbaru** lalu ulangi perubahan. Pembaruan pelanggan terjadi saat halaman aktif setiap 30 detik atau saat kembali ke tab. Server selalu memeriksa ulang sebelum menyetujui.

Di luar jam layanan, `CHROMIUM_PATH=/usr/bin/chromium npm run test:access` bisa memperagakan alur otomatis pada gerai uji sementara dengan jam tetap. Sesuaikan jalur Chromium jika perlu. Pengujian tidak membuka gerai lokal dan tidak memerlukan akun nyata.

## Fase 5 · Midtrans Sandbox

Tanpa akun merchant, jalankan `npm run test:integration` dan `CHROMIUM_PATH=/usr/bin/chromium npm run test:access`. Keduanya memakai PostgreSQL sementara dan respons Midtrans buatan. Tes web menahan pengalihan Snap di Chromium dan memeriksa bahwa klaim sukses dari URL tidak mengubah bukti.

### Uji dengan akun merchant sandbox

1. Jalankan `npm run db:migrate` dan `npm run build:api`. Di `apps/api/.env` privat ubah **satu** baris `PAYMENTS_MODE` menjadi `sandbox`. Isi `MIDTRANS_MERCHANT_ID`, `MIDTRANS_SERVER_KEY` (awalan `SB-Mid-server-`) dan `MIDTRANS_SIGNATURE_SECRET` sesuai [Access Keys](https://docs.midtrans.com/docs/access-keys) untuk merchant sandbox yang sama. Masukkan kunci tanda tangan secara eksplisit. Jangan menaruh nilai ini di web, Git atau log. Pertahankan `BARA_FACTOR_KEY` selama sesi aktif karena diperlukan untuk membuka alamat terenkripsi.
2. Mulai ulang `npm run start:api`. Ikuti langkah gerai dan checkout di atas dengan **pesanan baru**. Tagihan lama tidak berubah. Klik **Lanjutkan pembayaran** di bukti. [Snap](https://docs.midtrans.com/reference/backend-integration) dibatasi ke QRIS dan virtual account BCA, BNI, BRI. Pilihan aktual bergantung pada akun. Gunakan simulator penyedia. Alamat kembali menggunakan browser di komputer pengembangan yang sama.
3. Untuk menguji [notifikasi](https://docs.midtrans.com/docs/https-notification-webhooks), siapkan penerusan HTTPS khusus `POST /api/v1/webhooks/midtrans` ke API pada lingkungan uji terkontrol. Daftarkan URL itu di dashboard sandbox. Jangan mengekspos web, layanan staf, API lainnya atau database. Tanpa penerusan, pemeriksaan status berkala masih bisa diuji. Periksa juga URL kembali Snap pada akun merchant.
4. Bandingkan nomor BARA, merchant, ID transaksi, rupiah, waktu dan status pada dashboard dengan bukti dan daftar staf. Uji pembayaran berhasil, gagal, lewat batas, pembatalan dan beberapa upaya. Tutup browser atau mulai ulang API selama pembayaran. Pastikan hanya satu pembayaran utama dan satu alokasi. Uji kirim ulang notifikasi dan jeda notifikasi. Periksa [GET Status](https://docs.midtrans.com/reference/get-transaction-status) bila hasil berbeda.
5. Buka **Pembayaran dan pengembalian** di layar staf. Admin atau pemilik dapat membatalkan pesanan lunas yang masih menunggu gerai dan mengajukan pengembalian penuh. Kelebihan bayar dan dana terlambat membuat pengajuan otomatis. Pemilik mengonfirmasi identitas lalu menyetujui. QRIS menggunakan [Refund API](https://docs.midtrans.com/reference/refund-transaction). Bila hasilnya meragukan, cocokkan ke dashboard sebelum tindakan lain. Untuk transfer bank, catat referensi bukti setelah verifikasi manual. Jangan mengirim ulang dana hanya karena respons hilang.
6. Setiap hari bandingkan seluruh transaksi dan pengembalian pada laporan sandbox dengan catatan BARA, termasuk kasus terbuka. Rekonsiliasi laporan merchant masih manual. Simpan hasil tanpa kunci, kontak ataupun URL Snap. Selesaikan transaksi terbuka sebelum mengubah mode kembali ke `disabled` dan memulai ulang API. Mode ini menghentikan koneksi ke Midtrans.

Aktivasi uang asli berada di luar fase ini. Hasil tes lokal belum membuktikan kecocokan konfigurasi akun, kanal, masa berlaku, pengiriman webhook dari luar atau pengembalian di dashboard.

## Fase 6 · Operasional gerai

Tanpa merchant, jalankan `CHROMIUM_PATH=/usr/bin/chromium npm run test:access`. Chromium mencoba pembayaran simulasi, pengembalian, penerimaan oleh kasir, persiapan, pengambilan dan laporan dalam gerai sementara. `npm run test:integration` juga menguji pengantaran, konflik dua kasir, sengketa dan batas akses. Tes tidak mengubah layanan lokal.

Untuk mencoba sendiri, gunakan pesanan baru yang sudah lunas lewat [sandbox](#fase-5--midtrans-sandbox) dan buka [layar staf](http://127.0.0.1:5183/staf). Gunakan profil browser berbeda untuk akun staf berbeda.

1. **Kasir** memilih **Lihat rincian**, memeriksa alamat, jam dan ketersediaan, lalu menulis instruksi masak bila perlu dan memilih **Terima pesanan**. Pengingat muncul setelah 3 menit menunggu keputusan. Setelah 5 menit, hubungi penanggung jawab. Bila waktu tak lagi memungkinkan, pilih **Tolak pesanan**, alasan dan konfirmasi pengembalian.
2. **Dapur** melihat satu tiket per pesanan, diurutkan menurut waktu mulai WITA. Ikuti **Mulai siapkan → Mulai panggang → Selesai kemas**. Kuota tetap terpakai begitu persiapan dimulai. Catatan pelanggan hanya tampil di rincian kasir. Jangan menyalin identitas atau alamat ke instruksi masak.
3. **Kasir** menandai **Siap diambil** atau mengisi nama kurir lalu **Berangkatkan kurir**. Setelah pelanggan menerima pizza, cek konfirmasi penyerahan lalu pilih **Selesaikan pesanan**. Tiket ditutup dan bukti pelanggan menampilkan **Pesanan selesai**.
4. **Admin atau pemilik** bisa membatalkan pesanan aktif yang sudah diterima dengan alasan. Pengembalian penuh masuk untuk persetujuan pemilik. Bila pembayaran disengketakan, hentikan pekerjaan dan hubungi kurir bila sudah berangkat. Pemilik memeriksa bukti di **Pembayaran**. Jika ada beberapa masalah pada transaksi utama, selesaikan kasus pendamping dengan **Selesai tanpa perubahan dana**. Tiket tetap ditahan sampai kasus terakhir ditangani. Jika pembayaran dibalik dalam perjalanan, catat apakah pesanan sudah diserahkan.
5. **Laporan** merangkum pesanan yang dibuat pada tanggal WITA pilihan, dana masuk bruto menurut waktu bayar, pengembalian terkonfirmasi dan kasus terbuka. Cocokkan dengan laporan merchant secara manual.

Antrean dan bukti pesanan mengikuti perubahan langsung dari server. Jika permintaan terputus, pilih **Muat ulang** dan periksa tahap terkini sebelum mengulang. Gunakan filter tahap untuk mencari pesanan selesai atau batal. Saat layanan terganggu, minta admin menjeda pesanan baru di **Ringkasan**. Tunai belum aktif.

## Fase 7 · Pembaruan langsung dan staging

Buka bukti pelanggan, layar kasir dan layar dapur di tiga profil browser terpisah. Saat kasir menerima pesanan lunas, tiket muncul di dapur. Putuskan jaringan pembeli, jalankan langkah persiapan di dapur lalu sambungkan kembali. Status terbaru harus muncul tanpa memuat ulang. “Terhubung langsung” berarti koneksi SSE dan pembacaan API berhasil. “Pembaruan berkala” berarti layar mengandalkan pemeriksaan cadangan. Saat koneksi terganggu, periksa jam pembaruan terakhir di bukti dan pilih “Coba lagi” bila perlu. Jika koneksi gagal berkali-kali, jeda naik dari 10 hingga 60 detik. Waktu yang berlalu tidak pernah memajukan pesanan.

Jalankan `npm run test:access` untuk skenario tiga layar dan `npm run test:staging` untuk [uji HTTPS terisolasi serta petunjuk VPS](docs/production/STAGING.md). Tes kedua memakai Docker Compose, curl dan Chromium. Keduanya tidak perlu kunci Midtrans.

### Batas lingkungan lokal

- Pakai host `127.0.0.1` dan port web 5183 untuk pelanggan dan staf. API memeriksa origin. Gunakan Chromium untuk alur lokal dengan cookie Secure. `npm run preview` dan build web publik masih menyajikan demo. Jangan membuka server pengembangan ke jaringan.
- `mail:local` menampilkan 10 surat terakhir dari direktori privat `~/.local/state/bara/mail-<id>` di luar situs. Isinya mencakup tautan rahasia. Jangan bagikan terminal atau rekam isinya. Hapus surat uji setelah digunakan. Tidak ada email keluar. Jika surat pelanggan tidak muncul, periksa izin folder di terminal API. Respons web tetap sama saat pengiriman gagal agar status pendaftaran tidak terungkap. Staging dapat mengirim lewat SMTP. Kunci faktor kedua hanya tampil di halaman aktivasi dan tidak ikut di surat.
- Lihat [kontrak akses, katalog dan pesanan](docs/production/API.md) dan [OpenAPI](docs/production/access.openapi.json). Setelah mengubah DTO, jalankan `npm run contract`. CI memeriksa kecocokan berkas yang dihasilkan.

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
npm run test:access
npm run test:viewports
npm run test:experience
npm run test:revision
npm run test:performance
```

Variabel `CHROMIUM_PATH` dapat menunjuk ke instalasi Chromium lokal. Tetapkan `BARA_URL` ke pratinjau untuk tes demo. Tes akses menyalakan web sementara sendiri. `test:viewports` memeriksa 11 ukuran layar dari 320×568 sampai 4K, termasuk keranjang. Gunakan `BARA_CAPTURES` untuk menyimpan hasil pemeriksaan visual di direktori tersendiri.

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
