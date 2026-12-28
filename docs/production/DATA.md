# ERD dan aturan data BARA

[Rencana produksi](../superpowers/specs/2026-12-16-bara-production-design.md) · [Alur transaksi](TRANSACTIONS.md) · [API](API.md) · [Peluncuran](ROADMAP.md)

Model logis PostgreSQL untuk satu gerai. Nama kolom di bawah mengikat arti dan batas data. Penamaan Prisma, susunan migrasi dan pemetaan tipe final ditetapkan saat implementasi. Baca `||` sebagai satu, `o|` sebagai nol atau satu, `o{` sebagai nol atau lebih, dan `|{` sebagai satu atau lebih.

## Akses yang sudah dimigrasikan

[Migrasi fase 2](../../apps/api/prisma/migrations/20261216010000_access/migration.sql) menambah lima tabel akses tanpa mengubah data menu. Akun yang belum terverifikasi tidak dapat login. Hash sandi Argon2id memakai garam acak 16 byte, 19 MiB, dua iterasi dan satu jalur melalui [Node crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptoargon2algorithm-parameters-callback), mengikuti [panduan OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

Sesi dan token sekali pakai berasal dari 32 byte acak, disimpan sebagai hash SHA-256. Jenis token adalah `VERIFY`, `RESET` dan `INVITE`. Konsumsi mengunci pengguna dan memeriksa tenggat serta status di transaksi yang sama. Reset mencabut seluruh sesi akun. Lihat [rekomendasi pemulihan OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

Rahasia [TOTP](https://www.rfc-editor.org/rfc/rfc6238.html) dienkripsi dengan AES-256-GCM dan terikat ke email. Langkah waktu terakhir mencegah penggunaan ulang kode. Perubahan keanggotaan staf memakai kunci transaksi bersama, pemeriksaan pemilik terakhir dan versi. Trigger database menolak perubahan, penghapusan dan pengosongan log audit. Untuk peluncuran, pisahkan hak migrasi dan layanan, tetapkan retensi dan siapkan pemulihan faktor kedua serta kunci.

## Menu dan waktu yang sudah dimigrasikan

[Migrasi fase 3](../../apps/api/prisma/migrations/20261216020000_catalog_quotes/migration.sql) menambah `prep_minutes` dengan nilai awal 10, `service_slots`, `daily_limits` dan `quotes`. Slot menyimpan satu jam produksi absolut. Tanggal kuota adalah hari di Bali. Saat belum ada baris, kapasitas efektif nol. Pengaturan jam dan kuota satu hari disimpan bersama dan menaikkan versi gerai. Perubahan tarif zona serta harga atau status produk punya versi masing-masing. Audit perubahan dan perubahan data memakai transaksi yang sama.

[Migrasi pengelolaan menu](../../apps/api/prisma/migrations/20261228150000_menu_management/migration.sql) menambah `position` untuk urutan tampil dan `archived_at` untuk pizza yang dihapus. Baris produk tidak pernah dihapus supaya pesanan dan audit tetap merujuk ke data yang sama. `image` menyimpan alamat dasar foto. Berkas foto lama belum dibersihkan otomatis setelah diganti.

`quotes.selection` menyimpan kombinasi ternormalisasi dan slot yang dijanjikan, termasuk hasil pemilihan “Segera”. `snapshot` menyimpan rincian harga, waktu janji dan versi yang diperiksa ulang. Penawaran mengacu langsung ke sesi. Kontak dan alamat checkout tidak disimpan di sana. Tenggat memiliki indeks dan diperiksa saat akses. Pembersihan otomatis dan retensi masih perlu ditetapkan sebelum staging.

## Pesanan yang sudah dimigrasikan

[Migrasi fase 4](../../apps/api/prisma/migrations/20261216030000_orders/migration.sql) menambah sepuluh tabel tanpa mengisi pesanan contoh. `orders.quote_id` unik. `order_contacts` memisahkan nama, telepon, alamat dan catatan. `order_items` dan `item_options` adalah salinan tetap saat pembelian. Harga satuan dan jumlah tersimpan dalam rupiah. Total pesanan dan nilai tagihan menggunakan bigint dengan batas aman untuk JSON.

`request_keys` menyimpan referensi hasil dan sidik isi permintaan yang telah dinormalisasi. Penulis gerai dan pesanan berbagi satu kunci transaksi PostgreSQL untuk satu gerai ini. Setelah mengunci, server membaca ulang harga, status dan kapasitas. Transaksi mencatat `reservations` per produk, `payments` tertunda dan `order_history` berversi. Hanya `HELD` yang terhitung pada tahap ini. Pekerja API memeriksa tenggat saat mulai dan setiap 10 detik. Operasi pesanan juga memeriksa tenggat. Pelepasan mengubah status, tagihan, riwayat dan reservasi bersama. Jika API berhenti, kuota tetap tertahan sampai pemeriksaan berikutnya.

`guest_access` memakai pasangan sesi dan pesanan. `access_links` hanya menyimpan hash token, tenggat dan waktu penukaran. Penggantian tautan tidak mencabut akses yang sudah ditukar. Riwayat akun memakai pemilik di `orders`. Login dari sesi tamu memindahkan hak ke sesi baru tanpa menulis pemilik di pesanan lama. Logout mencabut sesi. Jadwal pembersihan data pribadi, tautan dan kunci serta uji beban masih diperlukan sebelum rilis.

## Pembayaran sandbox yang sudah dimigrasikan

[Migrasi fase 5](../../apps/api/prisma/migrations/20261216040000_midtrans/migration.sql) menambah data sesi dan jadwal kerja ke `payments`. Tagihan fase 4 tetap tanpa referensi merchant. UUID sewa kerja membatasi penerapan hasil setelah pemulihan. Alamat Snap disimpan terenkripsi selama sesi terbuka. Referensi transaksi utama terikat ke pesanan yang sama lewat kunci asing gabungan.

`payment_events` menyimpan sidik peristiwa dan pengenal minimum. `payment_attempts` menyimpan ID transaksi unik, kanal dan fakta hasil verifikasi IDR. `payment_cases` menampung selisih termasuk referensi tak dikenal. [Indeks unik parsial](../../apps/api/prisma/migrations/20261216043000_payment_case_history/migration.sql) membatasi kasus terbuka per referensi, transaksi dan jenis. Kasus baru tidak menimpa keputusan lama. `refunds.attempt_id` unik. ID refund menjadi kunci permintaan tetap. Kuota `HELD` dan `COMMITTED` sama-sama dihitung. Pekerja tidak menahan kunci gerai selama panggilan jaringan.

## Gerai yang sudah dimigrasikan

[Migrasi fase 6](../../apps/api/prisma/migrations/20261216061500_operations/migration.sql) menambah tahap pemenuhan dan `kitchen_tickets` dengan `order_id` unik. Penerimaan, versi, tiket, histori dan audit ditulis dalam satu transaksi. Pesanan lama tidak mendapat tiket otomatis. Catatan masak dipisahkan dari kontak. Nama kurir disimpan saat berangkat dan tidak dikirim ke dapur. Waktu penutupan dicatat saat selesai atau batal.

Reservasi `COMMITTED` berubah menjadi `CONSUMED` saat persiapan dimulai. Reservasi ini tetap mengurangi kapasitas jam dan kuota harian meski pesanan kemudian dibatalkan. Pembatalan lebih awal melepas reservasi. Laporan membaca satu snapshot PostgreSQL tanpa menyalin data pelanggan.

## 1. Pelanggan, katalog dan kapasitas

```mermaid
erDiagram
    USERS o|--o{ SESSIONS : memiliki
    USERS ||--o{ ACCOUNT_TOKENS : memverifikasi
    USERS ||--o{ ADDRESSES : menyimpan
    USERS o|--o{ ORDERS : memesan
    SESSIONS ||--o{ GUEST_ACCESS : mendapat
    ORDERS ||--o{ GUEST_ACCESS : mengizinkan
    ORDERS ||--o{ ACCESS_LINKS : menerbitkan
    SESSIONS ||--o{ QUOTES : meminta
    QUOTES ||--o| ORDERS : dipakai
    DELIVERY_ZONES o|--o{ ORDERS : melayani
    SERVICE_SLOTS ||--o{ ORDERS : menjanjikan
    SERVICE_SLOTS ||--o{ ORDERS : mengalokasikan_dapur
    PRODUCTS ||--|{ VARIANTS : memiliki
    PRODUCTS ||--o{ PRODUCT_OPTIONS : mengizinkan
    OPTIONS ||--o{ PRODUCT_OPTIONS : tersedia
    PRODUCTS ||--o{ DAILY_LIMITS : dibatasi
    ORDERS ||--|{ ORDER_ITEMS : mencakup
    VARIANTS ||--o{ ORDER_ITEMS : dipilih
    ORDER_ITEMS ||--o{ ITEM_OPTIONS : mencatat
    OPTIONS ||--o{ ITEM_OPTIONS : digunakan
    ORDERS ||--|{ RESERVATIONS : menahan
    DAILY_LIMITS ||--o{ RESERVATIONS : dialokasikan
```

| Kelompok | Data inti dan batas |
| --- | --- |
| `users`, `sessions`, `addresses` | Akun memiliki peran, status, identitas login unik ternormalisasi dan hash sandi. Sesi memuat hash token unik, jenis, pemilik opsional, waktu berakhir dan pencabutan. Akun memakai token verifikasi atau pemulihan sekali pakai yang disimpan dalam bentuk hash dengan jenis, tenggat dan waktu konsumsi. Staf dengan faktor kedua menyimpan material autentikasi yang dilindungi terpisah dari sandi. Alamat dimiliki satu pelanggan. Cabut sesi saat peran berubah. |
| `guest_access`, `access_links` | Unik per pasangan sesi dan pesanan. Tautan menyimpan hash token acak unik, pesanan, tenggat dan waktu pemakaian. Konsumsi atomik hanya sekali. Tautan tidak memberi izin ke pesanan lain. |
| `store_settings`, `delivery_zones` | Satu konfigurasi gerai dengan versi, jam operasi, jeda penerimaan, metode aktif, waktu persiapan dan kontak. Zona memiliki kode stabil, nama, ongkos, estimasi min/maks dan status aktif. |
| `products`, `variants` | Produk menyimpan slug unik, nama, bahan, asal, filter, foto, status jual dan versi. Varian unik per produk dan ukuran, dengan harga penuh. Empat menu punya ukuran 28 dan 33 cm. Produk `racik` hanya 28 cm. |
| `options`, `product_options` | Opsi unik menurut jenis dan kode. Jenis `extra`, `base`, `cheese` dan `topping` memisahkan dua penggunaan basil atau keju. Pasangan produk dan opsi menentukan harga tambahan serta ketersediaan. |
| `service_slots`, `daily_limits` | Setiap baris mewakili satu jam dengan waktu mulai unik, akhir dan kapasitas produksi pizza. Dua relasi pesanan menunjuk jam janji pelanggan dan jam mulai di dapur. Keduanya boleh sama. Batas harian unik untuk produk dan tanggal lokal. Kapasitas bilangan bulat nonnegatif. Produk dengan dua ukuran tetap berbagi kuota harian. |
| `quotes` | Sesi, pilihan ternormalisasi, metode dan zona, slot, versi yang relevan, rincian harga serta tenggat. Simpan salinan terbatas sebagai JSON tervalidasi tanpa kontak. Satu penawaran menghasilkan maksimal satu pesanan. |
| `orders` | UUID internal, nomor publik acak unik, `quote_id` unik, pemilik opsional, mode penerimaan, kontak, alamat untuk antar, salinan zona, `slot_id` untuk janji pelanggan, `kitchen_slot_id` untuk alokasi produksi, `prep_start_at`, waktu janji, jumlah, biaya, total, status pengerjaan, versi dan waktu. Pisahkan data kontak yang dapat dihapus dari histori keuangan. |
| `order_items`, `item_options` | Salinan tetap nama, ukuran, harga awal, tambahan, jumlah, pilihan dan catatan. Unik per opsi dan baris. Simpan ID referensi sekaligus harga saat dibeli. Produk lama diarsipkan agar histori tetap terbaca. |
| `reservations` | Satu baris per pesanan dan batas harian produk. Jumlah positif, tenggat, status `HELD`, `COMMITTED`, `CONSUMED` atau `RELEASED`. Slot diperoleh dari pesanan. Semua hitungan memakai satuan pizza. |

**Rumus kuota.** Jumlahkan `HELD`, `COMMITTED` dan `CONSUMED` per produk per hari dan secara terpisah per `kitchen_slot_id`. Jangan mengurangi kapasitas dua kali apabila jam janji dan produksi sama. Ketika alokasi berubah, kunci jam produksi lama dan baru menurut urutan waktu, cek kapasitas lalu perbarui keduanya secara atomik. Pengecekan waktu saja tidak melepaskan kuota. Pekerja harus mengubah baris ke `RELEASED` sesuai [aturan tenggat](TRANSACTIONS.md). Jangan menurunkan kapasitas di bawah alokasi yang masih terhitung. Saat mulai menyiapkan, pindah ke `CONSUMED`. Pembatalan sebelum mulai melepaskan alokasi. Sesudah mulai, bahan dan waktu tetap tercatat terpakai.

## 2. Dana, operasional dan bukti

```mermaid
erDiagram
    ORDERS ||--|| PAYMENTS : ditagih
    PAYMENTS ||--o{ PAYMENT_ATTEMPTS : dicoba
    PAYMENT_ATTEMPTS o|--o{ PAYMENT_EVENTS : teridentifikasi
    PAYMENT_ATTEMPTS ||--o| REFUNDS : dikembalikan
    PAYMENTS ||--o{ PAYMENT_CASES : diperiksa
    PAYMENT_ATTEMPTS o|--o{ PAYMENT_CASES : terkait
    ORDERS ||--o| KITCHEN_TICKETS : dikerjakan
    ORDERS ||--|{ ORDER_HISTORY : berubah
    USERS o|--o{ ORDER_HISTORY : melakukan
    USERS o|--o{ AUDIT_LOGS : bertindak
    SESSIONS ||--o{ REQUEST_KEYS : mengirim
```

| Tabel | Data inti dan batas |
| --- | --- |
| `payments` | `order_id` unik, metode, status gabungan, nominal IDR, referensi Snap unik bila online, status pembuatan sesi, alamat Snap terenkripsi sampai tenggat, batas bayar, dan ID upaya yang membiayai pesanan. Referensi lunas harus berasal dari tagihan ini. |
| `payment_attempts` | Banyak upaya per sesi Snap. ID transaksi penyedia unik, status mentah, hasil pemeriksaan fraud, nominal, mata uang dan waktu terverifikasi. Upaya kas menyimpan pelaku dan referensi kas unik sebagai pengganti ID gateway. |
| `payment_events` | Identitas kiriman unik dari penyedia, referensi, ID transaksi, status, nominal dan pengenal perubahan atau refund yang relevan. Jika penyedia tidak memberikan ID kiriman, gunakan sidik isi kanonis. Simpan hanya atribut perlu, hasil verifikasi, waktu terima, waktu coba berikut, jumlah percobaan, masa kunci kerja dan hasil. Hubungan ke upaya boleh kosong saat baru diterima atau dikarantina. |
| `payment_cases`, `refunds` | Insiden terkait tagihan, kategori, transaksi terkait, penanggung jawab, status, alasan dan bukti penyelesaian. Pisahkan sengketa pembayaran utama yang menahan penyerahan dari kelebihan bayar yang hanya memerlukan pengembalian tambahan. Pengembalian penuh unik per upaya sukses, dengan kunci refund unik, jumlah, otorisasi pemilik, metode, status dan referensi hasil. |
| `kitchen_tickets`, `order_history` | Tiket unik per pesanan. Baca tahap dari `orders`. Histori berisi versi, status sebelum/sesudah, waktu, pelaku manusia atau sistem dan alasan. Unik untuk pasangan pesanan dan versi. |
| `audit_logs` | Catatan tambah-saja untuk tindakan staf, perubahan harga, izin, dana dan penyelesaian insiden. Identitas aktor, operasi, objek, waktu, alasan dan ID permintaan. Hindari menyalin data pelanggan. |
| `request_keys` | Unik per sesi, operasi dan kunci idempotensi. Simpan sidik permintaan terautentikasi, referensi hasil dan status proses. Pulihkan hasil lewat referensi, jangan simpan salinan respons berisi token. |

Pekerja memakai baris peristiwa, tagihan tertunda dan refund sebagai daftar pekerjaan tersimpan. Gunakan penguncian baris dengan batas waktu pengambilan kerja, jadwal coba ulang dan peringatan jika macet. Tidak memerlukan broker pesan terpisah untuk pilot.

## 3. Aturan tulis dan indeks

- UUID untuk identitas internal. Waktu absolut memakai `timestamptz`. Simpan tanggal operasional sesuai Bali. Nilai uang dalam bilangan bulat IDR dengan batas yang dapat direpresentasikan tepat oleh API. Tolak kuantitas pecahan, angka negatif, penjumlahan melampaui batas, duplikasi opsi dan total yang tidak sama dengan rincian. Batasi satu baris 1–99 pizza serta batasi isi pesanan menurut kapasitas.
- **Buat pesanan.** Klaim kunci permintaan dan kunci penawaran. Periksa pemilik serta tenggat. Ambil kunci konfigurasi dan harga yang relevan, slot lalu baris kuota produk dalam urutan ID tetap. Hitung ulang alokasi sesudah kunci didapat. Simpan pesanan, item, opsi, reservasi, tagihan, hak tamu, histori pertama dan referensi hasil dalam satu transaksi. Bila batas terlampaui, batalkan seluruh penulisan. Jangan menahan transaksi database selama memanggil jaringan.
- **Ubah pesanan.** Urutan konsisten untuk penulis yang bersaing, mulai dari pesanan, tagihan, upaya, slot lalu kuota yang diurutkan. Semua operasi yang memakai sebagian kunci mengikuti urutan relatif yang sama. Bandingkan versi dengan versi saat ini. Tulis perubahan, peningkatan versi, histori, efek terhadap alokasi, tiket atau permintaan dana sekaligus. Transaksi bersaing mengulang secara terbatas pada konflik database atau mengembalikan konflik ke klien.
- **Baca antrean.** Indeks `orders(fulfillment_status, promised_at, id)` dan `orders(user_id, created_at, id)` untuk antrean dan riwayat. Indeks referensi anak yang sering dibaca, `reservations(daily_limit_id, status)`, `orders(kitchen_slot_id)`, peristiwa belum selesai menurut waktu coba, dan tagihan yang masih terbuka menurut tenggat. Uji rencana kueri dengan data representatif sebelum menambah indeks lain.
- **Hapus dan arsipkan.** Lindungi referensi ke pesanan, pembayaran, refund dan audit dari penghapusan berantai. Arsipkan menu. Putuskan data identitas pelanggan tanpa menghilangkan nilai historis. Tetapkan retensi, akses bukti dan prosedur penghapusan bersama pemilik sebelum peluncuran. Usulan teknis untuk kunci permintaan adalah sekurangnya 24 jam, dengan keunikan penawaran dan transaksi tetap berlaku setelahnya. Bersihkan tautan habis dan penawaran tanpa pesanan melalui pekerjaan terjadwal.

## 4. Evolusi data

Mulai dengan katalog dan tarif demo hanya di lingkungan pengembangan. Impor produksi memakai daftar terverifikasi, ID stabil dan proses yang aman dijalankan ulang tanpa menimpa perubahan admin. Siapkan migrasi tambah kolom, pengisian data lama, pengalihan pembaca dan penghapusan kolom pada rilis terpisah. Uji di salinan tersamarkan. Jangan mencampur database demo, sandbox dan produksi.

Pada tahap lanjutan, catatan pergerakan bahan dan resep menggantikan kuota produk sebagai penentu stok riil setelah satuan, hasil produksi dan pemborosan disepakati. Kapasitas waktu dapur tetap terpisah. Jangan mengurangi dua sistem stok untuk pizza yang sama.
