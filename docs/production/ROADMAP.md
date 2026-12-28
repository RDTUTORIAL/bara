# Peta jalan produksi BARA

[Rancangan utama](../superpowers/specs/2026-12-16-bara-production-design.md) · [Transaksi](TRANSACTIONS.md) · [ERD](DATA.md) · [Kontrak API](API.md)

**Fase 4 · Pesanan lokal.** Lihat [cara menjalankan dan menguji](../../README.md), [rencana kerja fase 4](../superpowers/plans/2026-12-16-phase-4-orders.md), [rencana kerja fase 3](../superpowers/plans/2026-12-16-phase-3-catalog.md), [rencana kerja fase 2](../superpowers/plans/2026-12-16-phase-2-access.md) dan [rencana kerja fase 1](../superpowers/plans/2026-12-16-phase-1-foundation.md). Checkout lokal menyimpan pesanan dengan status menunggu pembayaran. Build publik tetap simulasi. Menghubungkan akun merchant asli dan membuka penjualan memerlukan keputusan peluncuran tersendiri.

## 1. Urutan dan syarat kelulusan

| Fase | Hasil yang harus bisa diperagakan | Syarat untuk lanjut |
| --- | --- | --- |
| 0 · Rancangan | Rute demo dipetakan, ERD, kontrak, aturan transaksi dan risiko disepakati | Tinjau keputusan bisnis di bawah dan setujui cakupan implementasi |
| 1 · Fondasi lokal | API NestJS, PostgreSQL privat, Prisma, konfigurasi terpisah, pemeriksaan proses dan koneksi, migrasi pertama dan pengujian CI | Instalasi bersih bisa menjalankan demo dan API. Database kosong dapat dimigrasikan dan diisi dua kali tanpa duplikasi. API mendeteksi database putus dan pulih. |
| 2 · Akses | Tamu, akun pelanggan, verifikasi email dan pemulihan sandi, sesi staf, peran, izin dan jejak audit | Tamu bisa memesan tanpa registrasi. Akun tidak bisa membaca data orang lain. Pencabutan sesi staf berlaku pada semua layar. |
| 3 · Menu dan harga | Web memakai katalog, zona, waktu dan penawaran server. Admin bisa memperbarui harga, menutup produk dan menjeda gerai. | Empat menu dan racikan cocok dengan contoh harga, perubahan harga memerlukan persetujuan, zona asing dan slot lewat ditolak. |
| 4 · Pesanan | Bukti server, riwayat, kuota, penahanan stok, akses tamu, pembatalan dan pemulihan permintaan | Klik ganda dan permintaan paralel menghasilkan satu pesanan per penawaran. Dua pembeli memperebutkan unit terakhir, hanya satu yang mendapatkannya. |
| 5 · Midtrans sandbox | Sesi Snap, notifikasi, pemeriksaan status, rekonsiliasi, waktu habis dan pengembalian penuh | Uji berhasil, gagal, ganda, terlambat, nominal berbeda dan proses mati setelah penyimpanan. Cocokkan catatan BARA dengan dashboard sandbox. |
| 6 · Gerai | Dashboard kasir, antrean dapur, serah terima, pengelolaan staf, ringkasan harian dan penanganan dana | Dua staf menekan terima bersamaan menghasilkan satu tiket. Semua langkah antar dan ambil sendiri bisa dituntaskan, termasuk penolakan pesanan lunas. |
| 7 · Integrasi | SSE, pemeriksaan berkala cadangan, staging HTTPS, domain dan perangkat staf | Jalankan dua browser dan satu layar dapur secara bersamaan. Putuskan jaringan, sambungkan ulang dan cocokkan keadaan akhir. Tidak ada kemajuan berdasarkan timer demo. |
| 8 · Peluncuran terbatas | Audit akses, simulasi beban, pemulihan cadangan, konfigurasi merchant produksi, latihan staf dan prosedur insiden | Seluruh daftar peluncuran terpenuhi. Pemilik menyetujui uji uang nyata terbatas dan menilai hasilnya sebelum membuka untuk publik. |

**Ketergantungan.** Selesaikan 1–4 sebelum mengandalkan pembayaran. Siapkan akun merchant dan data gerai selama fase tersebut. Rancangan layar staf bisa divalidasi dengan data uji setelah fase 4. Jangan aktifkan metode online sebelum alur dapur, pemulihan dan refund siap. Waktu aktivasi merchant bergantung pihak penyedia dan status usaha. Durasi proyek belum dipatok tanpa informasi kapasitas tim.

## 2. Paket kerja pertama setelah persetujuan

Target pertama untuk tim adalah satu komputer yang dapat menjalankan situs lama, API baru dan database lokal tanpa layanan berbayar.

- [x] **1A · Rekam kondisi awal.** Pastikan sumber kerja berada di checkout yang memuat seluruh web, pengujian dan dokumen. Pada pemeriksaan awal, root tidak memiliki `.git` dan `bara-web.git` merupakan repositori bare terpisah dengan isi berbeda. Identifikasi sumber dan cabang untuk rilis, simpan salinan aman, dan buat titik pemulihan sebelum migrasi. Jangan memasukkan salinan bare atau berkas tugas berisi data pribadi ke paket deploy.
- [x] **1B · Uji dahulu.** Catat hasil `npm test`, `npm run build` dan alur browser demo. Siapkan tes integrasi yang mengharapkan `GET /health/live` memberi 200 dan `GET /health/ready` memberi 503 ketika PostgreSQL tidak tersedia, 200 setelah siap. Tes harus gagal sebelum fungsi tersedia.
- [x] **1C · Siapkan dasar.** Pakai npm workspaces dan pertahankan perintah root. Tempatkan API di `apps/api`, migrasi Prisma di `apps/api/prisma` dan konfigurasi Docker lokal di `infrastructure`. Uji versi Node yang kompatibel untuk seluruh workspace. Sediakan contoh nama variabel tanpa nilai rahasia. Log dan health check tidak memuat string koneksi.
- [x] **1D · Buktikan migrasi.** Mulai dari konfigurasi gerai, katalog, opsi dan zona. Masukkan contoh data lokal memakai slug dan kode stabil. Uji constraint, pengisian berulang dan perilaku saat konfigurasi hilang. Server harus menolak pembukaan transaksi bila mode atau kredensial salah.
- [x] **1E · Buktikan integrasi.** CI menjalankan instalasi bersih, pemeriksaan tipe, unit, integrasi PostgreSQL nyata sementara dan build. Hasil untuk ditinjau berupa panduan memulai, bukti migrasi kosong dan pengulangan, respons health check dan uji regresi web. Fase ini belum membutuhkan Midtrans, VPS publik atau domain final.

### Bukti fase 1 pada 16 Desember 2026

- Kondisi demo awal lulus 8 tes, build dan alur Chromium. Riwayat lokal dimulai dari `main` pada `0940d5f`. Salinan sebelum perubahan ada di `backup/pre-phase-1` pada `3f356a4` beserta bundle lokal yang diverifikasi. Cabang kerja `feature/phase-1-foundation` belum dipublikasikan.
- Dua instalasi bersih memakai Node 24.24.0 dan 26.8.2. Pemeriksaan tipe, 8 tes web, 3 tes konfigurasi dan API, 1 skenario integrasi PostgreSQL, build web dan alur Chromium lulus pada keduanya. Audit npm melaporkan 0 kerentanan. Workflow lulus actionlint. Perintah CI diuji lokal dengan Chromium sistem. Eksekusi di GitHub Actions masih menunggu publikasi cabang.
- Dua kali migrasi dan seed pada PostgreSQL 17 tetap menghasilkan 1 gerai, 5 produk termasuk racikan, 9 varian, 14 opsi, 23 pasangan produk dan opsi serta 6 zona. Uji harga edit, pembatasan database, sandi salah dan hak peran terbatas lulus. Prisma tidak mendeteksi perbedaan skema.
- Pengujian dua checkout dengan port berbeda membuktikan bahwa menghentikan database kedua tidak mengganggu instalasi pertama. Kode keenam zona ditetapkan independen dari nama tampilan. Perubahan tarif dan nama tetap tersimpan sesudah pengisian ulang.
- Pada proses API yang sama, mematikan database mempertahankan respons 200 dari `/health/live`. Respons `/health/ready` berubah dari 200 menjadi 503 dan kembali ke 200 sesudah database dinyalakan. Akses pesanan dan pembayaran belum tersedia.

### Fase 2 · Akses lokal, 16 Desember 2026

- [x] Sesi tamu 7 hari, akun 30 hari, staf 8 jam. Satu origin web, cookie pelanggan dan staf terpisah, identitas server, cookie Secure/HttpOnly, CSRF, validasi, batas permintaan dan log tambah-saja.
- [x] Pendaftaran, verifikasi, pemulihan sandi, logout, profil dan alamat privat. Email diterima di kotak surat lokal. Tamu dapat menyelesaikan checkout demo tanpa akun. Pelanggan dapat memakai data tersimpan.
- [x] Pemilik awal lewat undangan, kode autentikator sekali pakai, konfirmasi ulang 5 menit, undangan anggota, perubahan peran, penonaktifan, perlindungan pemilik terakhir dan pencabutan sesi.
- [x] Dua instalasi bersih pada Node 24.24.0 dan 26.8.2 memverifikasi tipe, kontrak, unit, PostgreSQL, build, Chromium untuk akses dan demo, serta audit npm tanpa kerentanan terlapor. Uji mencakup token paralel, penolakan akses alamat orang lain, reset lintas perangkat, perubahan versi serentak dan dua layar staf. Pemeriksaan CI dijalankan lokal.

**Batas fase 2.** Lihat [langkah mencoba akses](../../README.md). Pemilik asli dan kredensial pihak luar belum dibuat. Sebelum staging, sediakan distribusi email dan penyiapan faktor kedua yang aman, retensi data serta HTTPS. Halaman publik tetap demo. Fase 3 menghubungkan menu, harga, zona, jam, dan penawaran. Pesanan termasuk akses bukti tamu mengikuti fase 4. Midtrans sandbox mengikuti fase 5.

### Fase 3 · Katalog lokal, 16 Desember 2026

- [x] Empat pizza dan racikan memakai varian serta tambahan dari server. Ambil sendiri gratis. Penawaran berlaku lima menit, terikat sesi dan tidak menahan stok.
- [x] WITA server, waktu persiapan, perjalanan, kapasitas jam mulai memasak dan kuota harian per produk. Slot yang lewat, zona asing, bahan habis dan jumlah berlebih ditolak.
- [x] Admin dan pemilik dapat mengubah harga, status menu, bahan, area, jam, batas penjualan dan jeda. Versi mencegah perubahan serentak saling menimpa. Perubahan tercatat di audit.
- [x] Uji PostgreSQL dan Chromium mencakup dua sesi, perubahan harga Margherita ke Canggu dari Rp100.000 menjadi Rp105.000 termasuk ongkir, persetujuan ulang, racikan ambil sendiri Rp107.000, produk habis, gangguan katalog dan pemulihan tanpa bukti palsu.
- [x] Instalasi bersih Node 24.24.0 dan 26.8.2 lulus pemeriksaan tipe, kontrak, 8 tes web, 8 tes API, 9 tes integrasi, alur Chromium akses dan demo, serta build lokal. Audit npm pada keduanya melaporkan 0 kerentanan.

**Batas fase 3.** Durasi persiapan awal 10 menit perlu dikalibrasi gerai. Jadwal berjam bulat, kapasitas dan batas menu harus diisi untuk hari berjalan.

### Fase 4 · Pesanan lokal, 16 Desember 2026

- [x] Simpan satu pesanan per penawaran, kontak terpisah, harga dan opsi tetap, serta riwayat status. Pulihkan bukti setelah respons hilang.
- [x] Uji klik paralel dan perebutan kuota harian lintas ukuran serta jam dapur. Tolak pengurangan kapasitas di bawah jumlah yang ditahan.
- [x] Batalkan pesanan dan lepaskan kuota tepat sekali, termasuk ketika pekerja tenggat dan pembeli bertindak bersamaan.
- [x] Batasi bukti ke pemilik dan penerima tautan sekali pakai. Uji akses silang, rotasi sesi, pembacaan setelah muat ulang serta versi ponsel dan desktop.

**Batas fase 4.** Tagihan tersimpan tanpa penagihan eksternal. Belum ada sesi bayar, konfirmasi uang, tiket atau pengiriman. Fase 5 menghubungkan Midtrans sandbox. Stok yang dipakai masih berupa kuota pizza dan kapasitas per jam.

### Fase 5 · Pembayaran sandbox

- [x] Satu sesi Snap milik pemesan, alamat terenkripsi, dukungan mode nonaktif dan konfigurasi khusus sandbox.
- [x] Notifikasi bertanda tangan, pemeriksaan aktif, pemulihan pekerja, tenggat dan beberapa transaksi per pesanan. Pengujian lokal memakai PostgreSQL dan respons gateway terkendali.
- [x] Pengembalian penuh per transaksi, persetujuan pemilik, bukti manual dan penanganan kasus dana di layar staf.
- [ ] [Uji akun merchant](../../README.md#fase-5--midtrans-sandbox) dengan koneksi sandbox, notifikasi HTTPS, dukungan kanal dan pencocokan laporan dashboard. Belum terverifikasi tanpa kredensial merchant.

### Fase 6 · Operasional gerai

- [x] [Layar staf](../../README.md#fase-6--operasional-gerai), filter, pengingat, keputusan kasir dan satu tiket per pesanan.
- [x] Tahap dapur, kuota terpakai, ambil sendiri, kurir internal dan konfirmasi serah terima.
- [x] Penolakan, pembatalan, pengembalian, penahanan saat sengketa dan laporan harian WITA.
- [ ] Tunai menunggu prosedur pemilik.

### Fase 7 · Sinkronisasi dan staging

- [x] Petunjuk SSE setelah commit, hak baca per pesanan dan peran, pemulihan REST dan penanda koneksi.
- [x] Tiga sesi Chromium dengan pembayaran simulasi, pembeli offline selama persiapan, pemulihan hingga serah terima dan laporan.
- [x] Konfigurasi [staging HTTPS](STAGING.md) untuk satu web dan satu API di belakang Caddy beserta tes lokal terisolasi.
- [x] Akun tanpa email dan autentikator, pengelolaan tim oleh pemilik, pilihan metode bayar dan papan pesanan visual. Pengiriman surat dari fase sebelumnya dihapus.
- [x] Pengelolaan menu dengan foto, dashboard staf dan penyimpanan R2. R2 diuji dengan penerima tiruan, belum dengan bucket sungguhan.
- [ ] Pasang domain, VPS dan sertifikat publik, uji perangkat gerai fisik dan callback Midtrans Sandbox dengan akun merchant khusus.

## 3. Uji penerimaan dari ujung ke ujung

| Kasus uji | Bukti yang dicari |
| --- | --- |
| Masing-masing jalur langsung, detail dan racik × antar atau ambil sendiri | Keenam kombinasi memiliki rincian sesuai server. Ambil gratis. Margherita Canggu Rp100.000, racikan di [contoh API](API.md) Rp107.000 sebelum ongkir. |
| Waktu Bali dan pergantian hari | Sebelum 16.00 atau mulai 23.00 tidak dapat memesan. Slot terlalu dekat, zona tak aktif dan gerai dijeda ditolak saat konfirmasi. |
| Janji antar Canggu 18.00–19.00, mulai memasak 17.30 | Hanya kuota produksi 17.00–18.00 yang berkurang. Jika penuh, alternatif pukul 18.00 sah selama masih bisa tiba dalam slot. Bila tidak layak, pesanan tidak dapat diterima. |
| Dua transaksi berbeda sama-sama lunas | Satu tiket dapat diselesaikan. Kelebihan dikembalikan sesuai transaksi kedua. Bukti utama tetap lunas. |
| Pembayaran utama dibalik saat memasak | Staf tidak dapat menyerahkan pesanan. Hanya verifikasi resmi atas transaksi yang sama dan penyelesaian insiden oleh pemilik dapat membuka kembali. Pembalikan definitif tidak memicu refund kedua. |
| Harga berubah, opsi ganda, jumlah negatif atau stok terakhir | Tidak ada tagihan salah atau kelebihan kuota. Pengguna bisa memperbaiki pesanan. |
| Pengguna menutup browser setelah bayar, redirect datang lebih dulu, atau webhook hilang | Pekerja menemukan status sah dan kasir melihat satu pesanan. Bukti dapat dibuka kembali dengan izin yang benar. |
| Beberapa percobaan pada satu Snap, webhook ganda atau urutan terbalik | Satu upaya sah membiayai pesanan. Histori tetap benar, alokasi dan tiket tidak berulang. |
| Tanda tangan gagal, jumlah tidak sesuai, akses bukti orang lain | Tidak ada perubahan dana atas dasar input tak sah. Tamu lain tak bisa membaca data lewat REST atau SSE. |
| Perebutan slot, batal bersamaan dengan bayar, bayar lewat tenggat, atau penolakan setelah lunas | Tidak ada tiket yang tidak sah. Setiap rupiah masuk memiliki pesanan yang dikerjakan atau kasus penyelesaian dana, termasuk ketika refund gagal. |
| Internet staf putus, SSE macet atau API mati setelah commit | Status lama ditandai, muat ulang dan proses ulang aman. Kasir tahu cara menjeda layanan. |
| Bayar di tempat jika diaktifkan | Tidak ada sesi Snap. Bukti kas tercatat satu kali, tidak bisa selesai sebelum lunas, total kas cocok dengan laporan. |
| Aksesibilitas dan kinerja | Uji ponsel fisik, keyboard, Safari, Firefox dan Chromium. Layar 360, 768, 1024, 1440, 1920 px, 2D dan pengurangan gerak. Target Lighthouse versi proyek, performa desktop ≥80, mobile ≥85, aksesibilitas ≥95. |

Gunakan pengujian unit untuk aturan, PostgreSQL nyata untuk konkurensi, simulasi gateway deterministik untuk gangguan, transaksi sandbox untuk kompatibilitas Midtrans dan Playwright untuk alur antarlayar. Jalankan juga `npm run test:browser`, `npm run test:experience`, `npm run test:revision` dan `npm run test:performance` sesuai [petunjuk proyek](../../README.md). Selama migrasi, pertahankan tes demo pada lingkungan demo dan uji perilaku produksi dengan data staging. Jangan menjadikan status simulasi sebagai pengganti sukses di staging.

## 4. Hal yang perlu dikonfirmasi pemilik sebelum peluncuran

| Keputusan | Usulan awal untuk diuji | Yang perlu dipastikan |
| --- | --- | --- |
| Operasi | Satu gerai, 16.00–23.00 WITA, hari yang sama, kurir internal | Alamat lengkap, kontak, staf tiap giliran, jangkauan, ongkir, jadwal libur, waktu persiapan dan kapasitas nyata |
| Pembayaran | Snap dengan QRIS dan virtual account yang tersedia. Bayar di tempat nonaktif | Identitas dan rekening merchant, kanal aktif, biaya, pajak bila berlaku, pembatalan, tenggat dan penanggung jawab refund |
| Penerimaan | Kasir mengonfirmasi kelayakan dan dapur mendapat tiket sesudahnya | Petugas yang memantau antrean, eskalasi, pengecualian dana ganda atau dibalik, dan prosedur bila layanan terganggu |
| Data dan operasi TI | Domain satu induk, Vercel, VPS Docker serta cadangan terenkripsi di luar server | Pemilik akses, anggaran, domain, kapasitas, kebijakan privasi dan retensi, kontak insiden dan target pemulihan |

## 5. Daftar periksa sebelum menerima uang asli

- [ ] **Lingkungan.** PostgreSQL, kunci, origin, URL kembali dan webhook sandbox terpisah dari produksi. Preview dan CI hanya menggunakan data uji. Build produksi tidak mempunyai jalur pembayaran atau status palsu. Verifikasi [panduan perpindahan Midtrans](https://docs.midtrans.com/docs/switching-to-production-mode) dan [kanal merchant](https://docs.midtrans.com/docs/payment-methods).
- [ ] **Keamanan.** HTTPS, database tidak terbuka ke publik, kredensial hak minimum, rotasi kunci, hash sandi Argon2id, faktor kedua untuk tindakan staf sensitif, pembatasan permintaan, validasi dan kontrol akses server. Uji [sesi](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) dan [penyimpanan sandi](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Periksa dependensi dan bundle agar rahasia tidak bocor.
- [ ] **Data pelanggan.** Otorisasi akses staf, penyamaran pada layar bersama, penghapusan sesuai retensi, kebijakan privasi dan refund tersedia. Singkirkan token, kontak, isi webhook dan alamat dari log, analitik dan pelaporan kesalahan. Uji penghapusan serta pembatasan ekspor.
- [ ] **Operasi staf.** Siapkan pemilik awal dengan prosedur sekali pakai dan tanpa sandi bawaan. Latih kasir, dapur dan kurir pada data uji. Pastikan jumlah slot, stok, area, harga, kontak, menu, foto dan jam gerai benar. Sediakan prosedur pemesanan terhenti dan kontak pelanggan.
- [ ] **Pemantauan.** Pantau API, disk, database, umur pekerjaan tertua, tagihan menggantung, selisih dana, penolakan, durasi antrean dan refund terbuka. Uji peringatan ke penanggung jawab. Gunakan ID korelasi dan laporan harian per metode. Uji kapasitas dengan dua kali beban puncak yang disepakati, termasuk klik serentak pada unit terakhir.
- [ ] **Pemulihan.** Uji cadangan berkala terenkripsi dan arsip perubahan PostgreSQL di luar VPS. Usulan batas kehilangan data 5 menit dan target pemulihan 60 menit. Catat hasil latihan pemulihan terisolasi dan verifikasi kembali transaksi Midtrans setelah titik pemulihan. Tinjau ulang target bersama pemilik jika biaya atau kemampuan tim tidak mendukung.
- [ ] **Rilis.** Jalankan staging penuh, periksa sertifikat dan callback publik, minta izin terpisah untuk transaksi nyata terbatas, lalu cocokkan pembayaran, tiket, serah terima dan refund yang diizinkan dengan catatan merchant. Buka layanan secara bertahap setelah rekonsiliasi bersih.

## 6. Jika rilis bermasalah

1. **Kasir atau admin** menjeda pesanan baru melalui kontrol gerai. Bila API mati, tampilkan pemberitahuan tidak dapat menerima pesanan. Hindari menagih ulang pelanggan yang belum mendapat kepastian.
2. **Penanggung jawab teknis** mempertahankan penerimaan webhook, bukti, antrean, pemeriksaan pembayaran dan refund jika aman. Kembalikan aplikasi ke versi kompatibel terakhir. Pada peluncuran pertama, jika satu-satunya versi lama adalah demo, gunakan halaman layanan dijeda dan pertahankan backend penanganan dana. Jangan arahkan pembayaran ke simulasi.
3. **Jika data rusak**, pulihkan ke database terpisah, cocokkan semua selisih sejak titik cadangan dengan merchant dan catatan kasir. Jangan mengirim ulang tiket dapur atau refund tanpa pemeriksaan. Migrasi yang menghapus data memerlukan prosedur pemulihan khusus.
4. **Pemilik** memastikan setiap dana masuk dapat ditelusuri, menghubungi pelanggan terdampak, mencatat insiden dan menyetujui pembukaan ulang setelah pengujian dasar berhasil.

## 7. Pengembangan lanjutan

Urutkan menurut bukti kebutuhan gerai. Mulai dari sinkronisasi keranjang akun, pesan ulang, favorit dan login Google. Tambahkan notifikasi WhatsApp atau email pesanan setelah persetujuan kanal dan penerima. Untuk operasional, lanjutkan ke stok bahan berbasis resep, unggah foto terkontrol, voucher, cetak struk dan ekspor laporan. Uji setiap tambahan terhadap alur harga, akses data dan refund. Layanan peta, penyimpanan objek dan pengiriman pihak ketiga hanya masuk saat fungsi yang membutuhkan tersedia.
