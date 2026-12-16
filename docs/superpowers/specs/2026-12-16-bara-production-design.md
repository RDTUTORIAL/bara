# BARA · Rencana produksi untuk satu gerai

**16 Desember 2026 · Tahap 0 · Rancangan untuk ditinjau**

Pelanggan memesan dari ponsel, membayar, lalu bisa menutup browser. Kasir tetap menerima pesanan. Setelah kasir menerima pesanan itu, dapur mendapat tepat satu tiket. Pelanggan bisa membuka kembali bukti dan melihat perubahan yang benar-benar dilakukan staf. Bila restoran tidak bisa memenuhi pesanan berbayar, pemilik dapat menelusuri pengembalian uang sampai tuntas.

**Tolok ukur pertama** adalah memperagakan perjalanan ini di staging dengan uang simulasi Midtrans, termasuk saat koneksi terputus. Aktivasi produksi merupakan keputusan terpisah. Belum ada akun merchant, alamat, kredensial, atau kapasitas gerai yang diasumsikan siap.

| Untuk membaca lebih lanjut | Isi |
| --- | --- |
| [Peta jalan dan syarat peluncuran](../../production/ROADMAP.md) | Prioritas kerja, uji kelulusan, migrasi, operasi dan pemulihan |
| [Alur transaksi](../../production/TRANSACTIONS.md) | Keputusan saat bayar, menerima, memasak, membatalkan dan mengembalikan uang |
| [ERD dan aturan data](../../production/DATA.md) | Relasi, kunci, batas transaksi, stok dan retensi |
| [Kontrak API v1](../../production/API.md) | Contoh permintaan, respons, izin, kode kesalahan dan pembaruan langsung |
| [Istilah gerai](../../../CONTEXT.md) · [Catatan keputusan](../../adr/0001-pemesanan-bara.md) | Arti tiap status dan alasan memilih arsitektur |

## 1. Yang diputuskan dan yang masih berupa usulan

**Arah pilihan pengguna.** Pertahankan web React, tambahkan NestJS, Prisma dan PostgreSQL, Midtrans Snap, kurir internal dan VPS Docker. Targetnya satu restoran dengan layanan antar dan ambil sendiri, akses tamu dan akun pelanggan, dashboard staf, layar dapur, serta pelacakan langsung.

**Usulan untuk pembukaan pertama.** Utamakan pemesanan pada hari yang sama, pembayaran online melalui halaman resmi Snap, stok per pizza yang bisa dijual dan kapasitas per jam. Kasir menerima atau menolak pesanan sebelum dipanggang. Pengembalian penuh lebih dulu. Bayar di tempat tetap dirancang tetapi dinonaktifkan sampai pemilik menetapkan prosedur kas. Jadwal yang dilihat pelanggan adalah waktu tiba atau siap diambil. Dapur memakai kuota jam mulai persiapan. Bila ada pembayaran ganda, pesanan pertama yang sah tetap bisa dikerjakan dan kelebihan dikembalikan. Bila pembayaran utama dibalik, tahan serah terima. Rincian dan pengecualian ada dalam [alur transaksi](../../production/TRANSACTIONS.md).

**Sesudah alur inti stabil.** Tambahkan kemampuan yang dipilih pemilik dari daftar lanjutan di peta jalan, termasuk resep stok bahan, promosi, notifikasi keluar, dan laporan lanjutan. Banyak cabang, marketplace, pelacakan GPS dan integrasi armada pihak ketiga berada di luar rencana satu gerai ini.

## 2. Dampak pada website saat ini

| Bukti di proyek | Perubahan yang direncanakan |
| --- | --- |
| [Katalog dan aturan](../../../src/order.ts) memuat empat menu, pilihan racik, ongkir, format rupiah, dan validasi | Pindahkan sumber harga, jam, stok dan validasi final ke API. Pertahankan tampilan rupiah dan umpan balik langsung di web. |
| [Keranjang](../../../src/Cart.tsx) menyimpan pilihan di `bara-cart-v1` | Pertahankan pilihan tamu dan periksa ulang ke server. Tampilkan baris yang berubah atau habis. Minta konfirmasi ulang sebelum membayar. |
| [Checkout](../../../src/Shop.tsx) membuat nomor sendiri, mengosongkan keranjang dan menyimpan bukti di tab | Server menghasilkan nomor dan bukti permanen. Jika koneksi putus, pulihkan pesanan yang sama. Hapus hanya baris yang dipesan setelah server mengakui pembuatan pesanan. |
| Pelacakan saat ini berganti tahap tiap 3,5 detik | Gunakan riwayat status server. Hilangnya koneksi memunculkan waktu pembaruan terakhir dan tombol coba lagi. |
| [Rute](../../../src/main.tsx) dan [pengalaman v2](../../REVISION.md) | Pertahankan `/`, `/menu/:slug`, `/racik`, keranjang, `/checkout` dan `/pesanan/:id`. Tambahkan akses akun dan riwayat. |
| [Catatan desain](../../DESIGN_NOTES.md) mencatat lokasi perkiraan, WhatsApp contoh dan data simulasi | Verifikasi alamat, kontak, zona dan jam gerai. Sembunyikan tautan contoh di produksi. Bukti demo tidak diimpor sebagai pesanan. |

Pertahankan tiga pintu masuk ke satu keranjang, empat varian pizza, ukuran 28/33 cm, pilihan ekstra, serta peracik 28 cm dengan maksimal empat topping berbeda. Pengguna tetap melalui **Data diri → Pengiriman → Pembayaran**. Tampilkan total di dekat tombol utama pada ponsel, termasuk saat ringkasan dilipat.

## 3. Perjalanan pengguna

1. **Belanja.** Tamu dapat langsung membeli tanpa akun. Pengguna yang masuk memperoleh riwayat dan alamat tersimpan. Katalog menampilkan produk habis, jam gerai, pilihan slot dan estimasi. Katalog gagal dimuat berarti tampilkan pesan dan tombol ulang. Jangan terima transaksi berdasarkan data contoh.
2. **Konfirmasi.** Pelanggan memilih ambil sendiri atau zona antar, alamat, waktu dan metode bayar. API menampilkan rincian harga. Contoh data awal, satu Margherita reguler Rp85.000 menjadi Rp100.000 ketika diantar ke Canggu dan kembali ke Rp85.000 saat diambil sendiri. Biaya atau pajak baru wajib disepakati dan terlihat sebelum pelanggan memesan.
3. **Bayar.** Setelah setuju, pelanggan melihat nomor pesanan dan pilihan untuk membuka kembali pembayaran. Halaman pembayaran dihosting Midtrans. Jika belum ada kepastian, tampilkan “Kami sedang mengecek pembayaranmu” dan pertahankan akses bukti.
4. **Terima.** Setelah terverifikasi, kasir mengecek alamat dan kemampuan melayani. Satu kali penerimaan membuat satu tiket dapur. Jika ditolak, wajib mencatat alasan dan membuka penanganan dana bila sudah dibayar.
5. **Siapkan dan serahkan.** Dapur melihat item, jumlah, pilihan dan waktu. Kasir mengatur penyerahan kepada pelanggan atau kurir internal. Kasir menandai selesai setelah menerima konfirmasi penyerahan. Pembeli dapat membedakan “Siap diambil” dari “Selesai”.
6. **Buka kembali.** Akses tamu mengikuti sesi browser yang aman. Untuk perangkat lain, gunakan tautan pemindahan sekali pakai yang dibuat dari sesi sah. Jika akses hilang, hubungi gerai untuk pemeriksaan manual. Nomor pesanan saja tidak memberi akses. Pelanggan terdaftar cukup membuka riwayat setelah login.

**Kriteria pengalaman.** Semua jalur harus dapat diselesaikan dengan keyboard, sentuhan, pengurangan gerak dan tampilan 2D tanpa WebGL. Pesan kesalahan berada di dekat kolom, fokus menuju masalah pertama, dan perubahan status diumumkan secara aksesibel. Tetap gunakan identitas BARA, bahasa Indonesia, patokan layar 360–1920 px dan target kinerja [AGENTS.md](../../../AGENTS.md). Tinjau aksesibilitas halaman pembayaran pihak ketiga pada perangkat nyata.

## 4. Arsitektur dan pilihan alternatif

```mermaid
flowchart TD
  C["Pelanggan · React di Vercel"] -->|HTTPS dan SSE| P["Caddy di VPS"]
  A["Kasir, pemilik dan dapur · React di Vercel"] -->|HTTPS dan SSE| P
  P --> N["Satu aplikasi NestJS di Docker"]
  N -->|Prisma| D[("PostgreSQL privat")]
  N -->|Buat sesi dan periksa status| M["Midtrans Snap"]
  C -->|Halaman pembayaran| M
  M -->|Webhook HTTPS| P
  N --> W["Pekerjaan latar dalam aplikasi"]
  W -->|Ambil pekerjaan tersimpan| D
  W -->|Rekonsiliasi dan refund| M
```

**Mengapa memilih ini.** NestJS memisahkan tanggung jawab kasir, dapur, katalog dan pembayaran sambil mempertahankan transaksi dalam satu database. Supabase Functions bisa mengurangi pekerjaan infrastruktur tetapi mengikat beberapa proses operasional ke platform. Next.js memerlukan migrasi frontend yang sudah berfungsi. Lihat [ADR 0001](../../adr/0001-pemesanan-bara.md).

- **Struktur bertahap.** Gunakan npm workspaces. Pertahankan root Vite saat membuat `apps/api` dan `apps/admin`. Pindah ke `apps/web` hanya dalam perubahan tersendiri setelah jalur aset, perintah root, skrip perekaman, tes dan konfigurasi Vercel terbukti tetap berfungsi. Dashboard dan layar dapur berbagi aplikasi staf dengan izin terpisah.
- **Batas modul.** Identitas menguasai sesi dan peran. Katalog menguasai opsi dan harga. Operasi gerai menguasai jam, zona, kuota dan antrean. Pesanan mengunci rincian, mengatur transisi dan menyimpan histori. Pembayaran mengurus Snap, verifikasi dan pengembalian. Laporan membaca transaksi terkonfirmasi. Modul mengakses data lain melalui operasi domain yang jelas.
- **Kontrak.** REST JSON berversi. Hasilkan tipe web dari kontrak OpenAPI yang diuji saat implementasi. Pertahankan React Context untuk pilihan keranjang. Gunakan TanStack Query untuk data server yang dibaca lintas halaman. Jangan kirim model Prisma atau rahasia ke browser.
- **Pembaruan.** SSE satu arah untuk memberi tahu tampilan bahwa versinya berubah. Web memuat ulang data berizin melalui REST. Saat saluran putus, periksa berkala dan pulihkan dari database. Tulisan ke database serta pekerjaan penting bertahan bila proses mati. Mulai dari satu instans API dengan pekerja berlatar dalam proses dan antrean PostgreSQL.
- **Operasi.** Domain toko, staf dan API di bawah satu domain terdaftar, misalnya `www`, `admin` dan `api`. Sediakan domain staging terpisah. Gunakan HTTPS, asal permintaan yang didaftarkan satu per satu dan cookie khusus host API. URL pratinjau acak tidak diberi akses produksi. VPS tunggal mengurangi beban awal tetapi merupakan titik kegagalan tunggal. Cadangan di luar VPS dan latihan pemulihan menjadi syarat peluncuran.

## 5. Siapa boleh melakukan apa

| Peran | Izin utama | Batas |
| --- | --- | --- |
| Tamu | Belanja, membayar dan melihat pesanan dalam sesi sendiri | Tidak bisa mencari bukti orang lain lewat nomor |
| Pelanggan | Hak tamu, profil, alamat dan riwayat miliknya | Akun baru tidak otomatis mengambil pesanan bernomor HP sama |
| Dapur | Tiket diterima, urutan waktu, transisi menyiapkan sampai dikemas | Tidak ada alamat, HP, laporan atau kendali uang |
| Kasir | Antrean gerai, kontak untuk serah terima, menerima, menolak, mengantar, menutup pesanan dan mencatat uang tunai bila aktif | Tidak dapat menandai pembayaran online lunas atau menyetujui refund |
| Admin | Hak kasir, produk, harga, jam, zona, kuota, laporan dan permintaan refund | Tidak mengangkat peran atau mengeluarkan dana |
| Pemilik | Hak admin, kelola staf, persetujuan refund dan tindak lanjut selisih | Perubahan sensitif memerlukan autentikasi ulang dan jejak audit |

Cek izin, kepemilikan, keadaan pesanan dan versi pada server untuk setiap operasi, termasuk SSE. Sesi staf dan pembeli terpisah. Saluran dapur hanya memuat data untuk pekerjaan dapur. Hentikan akses staf yang dinonaktifkan, termasuk koneksi terbuka. Sesi staf bernama memungkinkan audit tiap tindakan. Perlakukan catatan pelanggan sebagai teks biasa dan batasi panjangnya.

## 6. Batas persetujuan

Desain ini mengarahkan pekerjaan tahap berikutnya. Kode, dependensi, basis data, infrastruktur, kredensial dan akun pembayaran belum disentuh. Setelah rancangan disetujui, pekerjaan pertama adalah membuktikan fondasi API dan database secara lokal. Prosedur operasional, tarif nyata, rekening dan izin pembayaran produksi tetap menjadi keputusan pemilik sebelum aktivasi. Gunakan [daftar pemeriksaan peluncuran](../../production/ROADMAP.md) untuk menilai kesiapan.
