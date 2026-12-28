# Kontrak API v1 · pilot BARA

[Rencana produksi](../superpowers/specs/2026-12-16-bara-production-design.md) · [ERD](DATA.md) · [Alur transaksi](TRANSACTIONS.md) · [Peluncuran](ROADMAP.md)

Akses, katalog, penawaran, pengaturan gerai, pesanan, bukti, pembayaran sandbox, antrean dan laporan gerai sudah tersedia di lingkungan lokal. Jalur lain adalah rancangan untuk fase selanjutnya. Gunakan awalan `/api/v1`, JSON UTF-8, nominal IDR bilangan bulat dan waktu ISO 8601 dengan offset. Contoh waktu memakai WITA. ID dan kontak contoh hanya untuk pengujian. ID publik selalu berupa string yang tidak boleh dipakai sebagai bukti identitas.

## Implementasi fase 2–7

[OpenAPI akses, menu dan pesanan](access.openapi.json) memuat jalur yang sudah berjalan, termasuk bentuk badan dan hasil. [Skema Zod](../../apps/api/src/access/contracts.ts) digunakan oleh NestJS, pembangkit OpenAPI dan tipe web. [Panduan lokal](../../README.md) memuat cara membuka undangan. Pada fase ini semua permintaan akun termasuk pembacaan harus berasal dari origin terdaftar. [Staging HTTPS](STAGING.md) memakai origin toko dan staf terpisah di domain uji.

- **Pelanggan.** Origin `http://127.0.0.1:5183`. Jalankan `GET /session` untuk memperoleh cookie `__Host-bara-shop` dan token CSRF. Aktor awal `GUEST`. Pendaftaran menerima email dan sandi, membalas 202. Verifikasi menerima token dan sandi pendaftaran. Login merotasi sesi menjadi `CUSTOMER`. Profil dan alamat diakses melalui `/me`. Alamat berisi `label`, `address` dan kode `zone`. Pengambilan kembali bukti tamu mengikuti implementasi pesanan fase 4.
- **Staf.** Origin sama, halaman di `/staf`. Jalankan `GET /staff/session` untuk cookie `__Host-bara-staff` dan token CSRF. Aktor awal `ANONYMOUS`. `POST /staff/enrollments` menukar token undangan yang masih berlaku dengan email dan kunci autentikator untuk QR, tanpa menghabiskan token. `POST /staff/activations` menerima token undangan, sandi dan kode autentikator. Login, konfirmasi ulang dan logout ada di tabel bagian 3. Pemilik bisa membaca, mengundang dan memperbarui staf. Kirim nilai `version` di antara tanda kutip pada `If-Match` saat mengubah anggota. Peran valid adalah `KITCHEN`, `CASHIER`, `ADMIN` dan `OWNER`. Sesi yang dicabut ditolak pada akses berikutnya. Layar staf dan checkout dengan profil memeriksa sesi saat aktif setiap 5 detik, saat memperoleh fokus dan saat tab lain memberi tahu perubahan sesi. Hanya satu pemeriksaan berkala berjalan pada satu waktu. Permintaan yang melewati 8 detik menutup tampilan privat.
- **Perlindungan lokal.** Batas JSON 16 KiB. Dalam satu menit per proses, maksimal 240 permintaan per IP. Operasi kredensial dan undangan dibatasi lagi per operasi, 30 per IP dan 10 per sesi serta per email jika dikirim. Kesalahan 429 menyertakan `Retry-After`. Data kontak dan token mentah tidak masuk log audit. Rujuk [panduan sesi OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) dan [CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

### Katalog dan penawaran lokal

- `GET /catalog`, `GET /store` dan `GET /slots` dapat dibaca tanpa sesi. Bila ada header Origin, gunakan origin toko. `/slots` menerima `mode=PICKUP` tanpa zona atau `mode=DELIVERY&zone=canggu`. Respons memakai waktu UTC ISO. UI menampilkan WITA. ID rentang adalah waktu mulai UTC lengkap, misalnya `2026-12-16T10:00:00.000Z`. Akhir rentang bersifat eksklusif. Kuota kosong menutup pilihan.
- `POST /quotes` memerlukan sesi toko, origin dan token CSRF. Kirim 1–50 baris dengan 1–99 pizza per kombinasi. Baris yang sama digabung. Jangan sertakan kontak atau harga. `POST /quotes/{id}/confirm` memakai sesi yang sama dan badan kosong. Balasan 200 mengembalikan penawaran yang masih berlaku. ID milik sesi lain menghasilkan 404. Jika konfigurasi berubah atau 5 menit sudah lewat, minta penawaran baru dan persetujuan baru. Konfirmasi ini hanya memeriksa ulang. Fase 4 harus memeriksa lagi saat menyimpan pesanan dan menahan kuota.
- Pemilik dan admin memakai `GET /staff/products` dan `GET /staff/store`. Untuk mengubah, kirim `If-Match` dari `version` objek terkait di antara tanda kutip. `PATCH /staff/products/{slug}` mendukung `active`, harga varian serta harga dan status opsi. `PUT /staff/zones/{code}` menyimpan `fee`, `active`, `minMinutes` dan `maxMinutes`. `name`, `ingredients`, `filters`, `origins` dan `image` juga bisa diubah, kecuali pada `racik`. Enam kode zona awal tetap.
- `POST /staff/images` menerima isi berkas JPG, PNG atau WebP, bukan JSON, sampai 10 MB. Balasan 201 memuat `id` untuk dipakai sebagai `image` dan `url` dasar. Tambahkan `-full.webp`, `-small.webp` atau `-thumb.webp` ke `url`. Batasnya 10 unggahan per menit tiap sesi.
- `POST /staff/products` membuat pizza dengan dua ukuran, tambahan bawaan dan kuota hari ini. Alamat (`slug`) dibuat dari nama dan tidak berubah saat nama diganti. Kode kesalahan: `NAME_TAKEN`, `MENU_FULL` pada 12 pizza dan `IMAGE_MISSING`.
- `DELETE /staff/products/{slug}` memerlukan `If-Match` dan mengarsipkan pizza. Pesanan lama tetap utuh. `MENU_REQUIRED` melindungi pizza terakhir dan racikan. Alamat lama tidak dipakai ulang.
- `PATCH /staff/store` menerima `paused`, `opensAtMinute` dan `closesAtMinute` pada batas jam, `prepMinutes`, serta `plan` untuk hari WITA berjalan. Satu versi melindungi jam dan kuota bersama. Hanya baris yang disertakan yang diperbarui. Rute terpisah untuk stok pada tabel rancangan di bawah belum diterapkan. Contoh mengisi kapasitas memasak pukul 17.00 serta batas harian Margherita untuk semua ukuran dalam satu transaksi.

```json
{"plan":{"day":"2026-12-16","hours":[{"hour":17,"capacity":3}],"limits":[{"slug":"margherita","capacity":6}]}}
```

### Pesanan lokal

- `POST /orders` dan `POST /orders/{id}/cancellations` menerima `Idempotency-Key` (gunakan 16 byte acak dalam 32 digit heksadesimal). Ruang kunci mencakup sesi dan operasi. Selama permintaan sama berlangsung, balasan 202 berisi `PROCESSING` dan header `Retry-After`. Pengulangan yang setara mengembalikan bukti terkini. Perubahan isi memakai kunci atau penawaran yang sudah digunakan menghasilkan 409. Kunci tidak memberikan izin membaca.
- Gunakan UUID penawaran, `contact`, `paymentMethod: "SNAP"`, `address` hanya untuk antar dan `note` opsional. SNAP menandai niat bayar. Hanya konfigurasi sandbox lengkap memberi akses ke Snap pada pesanan baru. Untuk membatalkan kirim `{"reason":"CHANGE_PLANS"}`. Status awal `AWAITING_PAYMENT` dan `PENDING`. Pembatalan menghasilkan `CANCELLED` pada keduanya. Ketika 15 menit berlalu, pesanan dibatalkan dengan status tagihan `EXPIRED`.
- `POST /quotes/{id}/resolve` tanpa badan menyelesaikan permintaan yang hasilnya belum pasti. Jika pesanan sudah tersimpan, gunakan `orderId` dari respons untuk membaca buktinya. Jika belum, server menutup penawaran itu di bawah kunci yang sama dengan pembuatan pesanan dan mengembalikan `orderId` bernilai null. Permintaan yang datang terlambat tidak bisa membuat pesanan. Riwayat kosong saja belum cukup untuk menyimpulkan hal ini.
- `GET /orders` memakai parameter opsional `limit`, `cursor` dan `quoteId`. Filter penawaran hanya untuk pemilik. Gunakan `nextCursor` hingga bernilai null. Daftar tidak memuat kontak. `GET /orders/{id}` memuat rincian dan riwayat. Bukti memakai SSE dan pembacaan ulang REST.
- `POST /orders/{id}/access-links` tanpa badan memberi `token` dan `expiresAt`. Kirim hanya melalui fragmen `/pesanan#akses=…`. Web menghapus fragmen dan menukar token dengan `POST /guest-access` dalam sesi tamu. Hak baca terikat sesi tersebut. Rincian pembaca menghilangkan kontak, catatan dan alamat serta mengembalikan `allowedActions: []`.
- Contoh di bagian berikut menggambarkan target termasuk fase lanjutan. Untuk implementasi saat ini gunakan OpenAPI lokal.

### Pembayaran sandbox

- `GET /store` menampilkan `paymentMethods: ["SNAP"]` saat tersedia. Gunakan `allowedActions` dari bukti. `POST /orders/{id}/payment-session` membutuhkan sesi pemilik, CSRF dan `Idempotency-Key`. Respons 200 membawa URL sandbox dan tenggat. 202 dengan `PROCESSING` meminta klien menunggu. `checkingPayment` meliputi pembuatan yang belum pasti dan masa pemeriksaan sesudah tenggat. Pelanggan boleh melihat `additionalRefundStatus` tanpa memperoleh ID transaksi internal.
- `POST /webhooks/midtrans` menerima JSON hingga 16 KiB tanpa sesi atau CSRF. Verifikasi tanda tangan SHA-512 atas gabungan teks asli `order_id`, `status_code`, `gross_amount` dan rahasia tanda tangan. Tolak tanda tangan salah dengan 403, balas 200 setelah penyimpanan termasuk duplikat atau karantina, 503 bila penyimpanan gagal. Hanya pemeriksaan status server yang menentukan uang masuk.
- Pekerja memeriksa antrean setiap 5 detik, maksimal dua pemeriksaan paralel. Tagihan terbuka diperiksa tiap menit dan saat pemilik membaca bukti dengan jarak minimal 15 detik. Tagihan yang sudah mempunyai sesi mendapat masa pemeriksaan maksimal 5 menit. Waktu penyelesaian penyedia dibaca dalam WIB. Tanpa bukti waktu yang sah jangan lanjutkan pesanan. Status `PAID` mengunci kuota di `AWAITING_ACCEPTANCE`. Fase 6 akan menangani keputusan kasir.
- Mutasi keuangan staf memakai CSRF dan `Idempotency-Key`. GET daftar refund menyertakan `eligible` untuk pesanan lunas yang masih menunggu keputusan. Alasan `ORDER_CANCELLED` membatalkan sekaligus mengajukan. Persetujuan 202 mengembalikan catatan refund. `SUBMITTED` masih menunggu konfirmasi. `MANUAL` membutuhkan bukti. Keputusan kasus `RESTORE` dan `REVERSED` memerlukan status resmi terbaru untuk transaksi utama. Setelah pengembalian parsial, `REVERSED` dapat menuntaskan pengajuan yang disengketakan hanya sesudah GET Status mengonfirmasi pengembalian penuh transaksi sumber. Keputusan tersebut tidak mengirim uang lagi. `CHECKED` tidak mengubah dana. Lihat [langkah uji](../../README.md#fase-5--midtrans-sandbox).

### Operasional lokal fase 6

- `GET /staff/orders` menampilkan pesanan aktif di luar pembayaran tertunda. Gunakan `date` (tanggal layanan WITA), `mode`, `number` (sebagian nomor), `status` (termasuk `CANCELLED` atau `COMPLETED`), `cursor` dan `limit`. Hanya rincian `GET /staff/orders/{id}` yang memuat kontak. `attention` menandai 3 atau 5 menit sejak verifikasi. `GET /staff/tickets` hanya memuat tiket terbuka, dengan `onHold` saat ditahan. Kedua daftar diurutkan menurut waktu mulai lalu ID.
- `POST /staff/orders/{id}/transitions` memakai sesi staf, CSRF, `If-Match` dari versi dan `Idempotency-Key`. Pilih tindakan dari `actions`. `ACCEPT` boleh menyertakan `kitchenNote` khusus masak, `DISPATCH` wajib menyertakan `courier`. `REJECT` dan `CANCEL` memerlukan `reason` berupa `SOLD_OUT`, `SLOT_UNAVAILABLE`, `NO_COURIER`, `CUSTOMER_REQUEST` atau `STORE_ISSUE`. Pengulangan berhasil mengembalikan versi terkini. Periksa ulang antrean jika permintaan terputus.
- Saat `awaitingCourier` dan keputusan pembalikan `REVERSED`, kirim `handover` bernilai `DELIVERED` atau `NOT_DELIVERED` sesuai konfirmasi kurir. Pemulihan hanya berlaku untuk transaksi utama yang diverifikasi kembali. Bila ada beberapa kasus penghambat, pemilik dapat menyelesaikan kasus pendamping dengan `CHECKED`. Kasus terakhir menahan pesanan hingga pemilik memutuskan setelah verifikasi. Pengembalian penuh langsung di penyedia tercatat sekali sebagai `EXTERNAL_REFUND` saat dikonfirmasi tanpa mengirim uang lagi.
- `GET /staff/reports/daily?date=2026-12-16` untuk admin dan pemilik. Hari WITA dihitung sejak tengah malam hingga sebelum tengah malam berikutnya. Hitung status terkini pesanan menurut `createdAt`, penerimaan bruto menurut `paidAt` termasuk kelebihan bayar, pengembalian menurut `confirmedAt`, serta kasus terbuka sampai batas akhir hari. Belum mencakup setelmen bersih merchant. Antrean dan tiket memakai SSE saat aktif. Tunai belum tersedia.

## 1. Aturan bersama

- **Sesi.** `GET /session` memberikan sesi tamu bila belum ada dan mengembalikan `actor`, `csrfToken` dan `expiresAt`. Aplikasi staf memakai `GET /staff/session`. Cookie acak khusus host API, `Secure`, `HttpOnly`, `SameSite=Lax`, tanpa `Domain`. Bedakan cookie pembeli dari staf. Rotasi saat login dan perubahan hak. Sesi yang dicabut tidak bisa digunakan kembali. Batas usulan tamu 7 hari, akun pelanggan 30 hari dan staf satu giliran maksimal 8 jam. Periksa kedaluwarsa di server.
- **Kepercayaan.** Untuk operasi perubahan dari browser, wajibkan token `X-CSRF-Token` dan asal tepercaya. Izinkan kredensial hanya dari domain yang sesuai dengan aplikasi dan lingkungan. Webhook memakai tanda tangan Midtrans. Catat ID permintaan. Batasi ukuran, jenis konten, frekuensi per IP dan per sesi, terutama login, tautan dan reservasi. Tolak atribut asing pada DTO aplikasi. Webhook menerima perluasan atribut penyedia secara terbatas.
- **Pengulangan.** `Idempotency-Key` acak minimal 128 bit untuk pembuatan pesanan, membuka pembayaran, pembatalan, transisi staf, pencatatan uang dan refund. Permintaan setara memperoleh objek yang sama, termasuk jika respons terdahulu hilang. Kunci sama dengan isi berbeda menghasilkan `409 KEY_REUSED`. Operasi yang masih berjalan menghasilkan `202` dengan `Retry-After` dan referensi bila sudah ada. Jangan memulai operasi kedua. Beri akses hanya-baca pada penerima tautan tamu dan tolak semua operasi perubahan yang terkait dengan pesanan tersebut. Lakukan autentikasi dan pemeriksaan hak lagi saat mengulang.
- **Persaingan.** Setiap perubahan staf pada objek berversi membawa `If-Match` dari `ETag` terakhir, misalnya `"4"`. Setelah pemeriksaan idempotensi, tolak versi usang dengan `412 VERSION_CHANGED`, atau `428` jika prasyarat hilang. Pengguna memuat ulang sebelum mencoba tindakan baru.
- **Balasan.** `200` untuk pembacaan dan perubahan, `201` untuk objek baru, `202` bila masih diproses, `204` untuk logout dan penghapusan sukses. Daftar memuat `items` dan `nextCursor`, `limit` awal 20 maksimal 100, urutan tetap dengan ID sebagai pemecah seri. Gunakan `Cache-Control: no-store` untuk sesi, checkout, bukti, data akun dan staf.

## 2. Dari menu ke pesanan

| Metode dan jalur | Pemakai | Isi dan hasil minimum |
| --- | --- | --- |
| `GET /catalog` | Publik | Versi, daftar produk beserta slug, filter, komposisi, foto, varian, opsi, batas pilihan, harga dan ketersediaan |
| `GET /store` | Publik | Waktu server, status buka atau jeda, kontak publik, zona dan ongkir, estimasi, metode aktif |
| `GET /slots?mode=DELIVERY&zone=canggu` | Publik | Rentang penerimaan yang masih mungkin dengan `id`, `startsAt` dan `endsAt`. Penawaran memeriksa kuota untuk produk dan jumlah sebenarnya. Untuk `PICKUP` hilangkan zona. |
| `POST /quotes` | Tamu atau pelanggan | Pilihan, metode penerimaan, zona dan slot. Balas `201` dengan penawaran terikat sesi dan tenggat. |
| `POST /orders` | Pemilik penawaran | Kirim penawaran, kontak, alamat bila perlu dan metode pembayaran. Simpan sekali. Balas `201` beserta `Location` menuju bukti berizin. |
| `POST /orders/{id}/payment-session` | Pemilik pesanan online | Badan kosong. Buat atau lanjutkan sesi aktif, balas `redirectUrl` dan `expiresAt`, atau `202` bila hasil belum jelas. |
| `GET /orders/{id}` | Pemilik | Bukti dengan item, biaya, cara dan waktu penerimaan, status dana dan pengerjaan, histori aman, versi, tindakan yang diizinkan dan `additionalRefundStatus` bila pelanggan kelebihan bayar |
| `GET /orders` | Sesi tamu atau pelanggan | Pesanan yang diizinkan pada sesi tamu atau milik akun. Memulihkan pesanan saat browser kehilangan respons. |
| `POST /orders/{id}/cancellations` | Pemilik | `reason` sebelum pembayaran terkonfirmasi dan sebelum penerimaan. Kembalikan keadaan aktual atau konflik bila pembayaran sudah masuk. |
| `POST /orders/{id}/access-links` | Tamu dengan akses awal | Buat tautan baca sekali pakai selama 10 menit, batalkan tautan sebelumnya. Tidak tersedia dari sesi penerima tautan. |
| `POST /guest-access` | Sesi tamu | Tukar `token` dari fragmen URL melalui badan permintaan. Hapus fragmen segera. Beri akses baca terbatas pada satu pesanan, tanpa alamat, kontak, pembayaran lanjutan atau pembatalan. |
| `GET /orders/{id}/events` | Pembaca sah | SSE untuk perubahan versi pesanan tersebut saja |

### Contoh harga

Pelanggan menekan “Segera”. Server memetakan ke slot terdekat yang masih layak. Permintaan `POST /quotes` untuk satu Margherita 28 cm dapat berupa

```json
{
  "items": [
    {"slug":"margherita","sizeCm":28,"extras":[],"qty":1}
  ],
  "fulfillment":{"mode":"DELIVERY","zone":"canggu","slotId":"ASAP"}
}
```

Contoh respons `201` pada pukul 17.00 WITA memakai tarif demo.

```json
{
  "id":"9dbde5aa-c7e6-49d2-888b-cebe90c1f96b",
  "expiresAt":"2026-12-16T09:05:00.000Z",
  "items":[{"slug":"margherita","sizeCm":28,"extras":[],"qty":1,"unitPrice":85000,"lineTotal":85000}],
  "fulfillment":{"mode":"DELIVERY","zone":"canggu","slotId":"2026-12-16T10:00:00.000Z","startsAt":"2026-12-16T10:00:00.000Z","endsAt":"2026-12-16T11:00:00.000Z"},
  "subtotal":85000,"deliveryFee":15000,"total":100000,"currency":"IDR"
}
```

Racikan memakai bentuk baris berikut. Dilarang mencampurnya dengan `extras` atau ukuran 33 cm. Dua urutan topping yang sama menghasilkan satu kombinasi. Contoh ini Rp107.000 per pizza sesuai [uji racikan](../../tests/revision.test.mjs).

```json
{"slug":"racik","sizeCm":28,"recipe":{"base":"tomato","cheese":"double","toppings":["basil","salami"]},"qty":1}
```

### Contoh konfirmasi

`POST /orders` memakai `Idempotency-Key` yang dipertahankan sampai respons pasti diterima. Harga, ID pemilik, status atau diskon yang dikirim pembeli ditolak.

```json
{
  "quoteId":"quote_demo_01",
  "contact":{"name":"Pelanggan Contoh","phone":"081200000000"},
  "address":"Jalan Contoh Nomor 1",
  "paymentMethod":"SNAP"
}
```

Balasan awal `201` memberi akses bukti di `/pesanan/{id}`. Buat sesi pembayaran setelah pesanan ini tersedia.

```json
{
  "id":"order_demo_01","number":"BR-CONTOH","version":1,
  "fulfillmentStatus":"AWAITING_PAYMENT","paymentStatus":"PENDING",
  "total":100000,"currency":"IDR","payBy":"2026-12-16T17:16:00+08:00",
  "allowedActions":["OPEN_PAYMENT","CANCEL"]
}
```

- Pastikan nama minimal dua karakter, HP seluler Indonesia dinormalisasi dan alamat antar minimal delapan karakter setelah trim. Tambahkan batas panjang nama 100, alamat 500, catatan 250 dan maksimal 30 baris per pesanan sebagai usulan. Terapkan pengecekan katalog terkini dan aturan [kuota](DATA.md).
- Untuk ambil sendiri, hilangkan zona dan alamat, ongkir selalu nol. `CASH` hanya bila diaktifkan untuk metode penerimaan tersebut. Kanal online dipilih di Snap, hanya untuk kanal yang diuji dan diaktifkan merchant.
- Simpan ID permintaan dan ID pesanan seperlunya agar muat ulang tidak menciptakan pesanan tambahan. Jangan simpan token akses, alamat, nomor HP atau alamat Snap di localStorage. Setelah konfirmasi API, tampilkan “Lanjutkan pembayaran” bila tagihan belum lunas. Bila pembayaran gagal definitif, tawarkan “Pesan ulang” dengan penawaran baru.

## 3. Akun dan operasional

| Metode dan jalur | Izin | Masukan → keluaran |
| --- | --- | --- |
| `POST /accounts`, `POST /sessions`, `DELETE /sessions/current` | Pelanggan | Email dan sandi → akun atau sesi, logout mencabut sesi. Akses tamu sebelumnya hanya berpindah ke sesi pengganti saat login di browser yang sama. Jangan mengaitkan pesanan lama secara permanen ke akun. Cabut hak akses sesi saat logout. |
| `POST /account-verifications`, `POST /password-resets`, `POST /password-resets/confirm` | Pelanggan | Token verifikasi atau email, lalu token sekali pakai dengan sandi baru. Respons permintaan reset seragam. Cabut sesi lama setelah reset. |
| `GET /me`, `PATCH /me`, `GET /me/addresses`, `POST /me/addresses`, `PATCH /me/addresses/{id}`, `DELETE /me/addresses/{id}` | Akun sendiri | Profil, nama, telepon dan alamat tersimpan. Perubahan alamat tidak mengubah bukti terdahulu. |
| `POST /staff/sessions`, `POST /staff/reauthentications`, `DELETE /staff/sessions/current` | Staf aktif | Kredensial dan faktor kedua → identitas dan peran. Verifikasi ulang untuk perubahan staf, penanganan selisih serta persetujuan dan bukti refund, berlaku maksimal 5 menit. Logout mencabut sesi. |
| `GET /staff/orders`, `GET /staff/orders/{id}` | Kasir, admin, pemilik | Filter waktu, status, mode dan nomor → antrean atau detail untuk serah terima |
| `GET /staff/tickets` | Dapur dan pengawas | Tiket aktif diurutkan menurut `prepStartAt`, dengan rentang penerimaan, penanda penahanan, item, opsi, catatan dapur, tahap dan versi pesanan. Saring kontak dan data keuangan. |
| `POST /staff/orders/{id}/transitions` | Sesuai peran dan tahap | `action`, alasan atau petugas antar bila perlu → status dan versi baru. Contoh `{"action":"ACCEPT"}`. |
| `POST /staff/orders/{id}/cash-receipts` | Kasir dan pengawas | `amount` dan referensi kas → satu penerimaan penuh khusus tagihan tunai |
| `GET /staff/events` | Staf berizin | SSE dibatasi per peran. Dapur hanya menerima perubahan tiket. |
| `POST /staff/products`, `PATCH /staff/products/{id}` | Admin, pemilik | Nama, slug, harga varian, opsi, foto dari aset yang disetujui, aktif atau habis → versi katalog. Arsipkan tanpa menghapus histori. Baca daftar lengkap termasuk arsip lewat `GET /staff/products`. |
| `PATCH /staff/store`, `PUT /staff/zones/{code}`, `PUT /staff/slots/{id}`, `PUT /staff/limits/{date}/{slug}` | Admin, pemilik | Jam, jeda, metode, tarif dan batas penjualan → konfigurasi serta versi. Baca dengan `GET /staff/store`, `GET /staff/zones`, `GET /staff/slots?date=2026-12-16` dan `GET /staff/limits?date=2026-12-16`. |
| `GET /staff/payments/cases`, `POST /staff/payments/cases/{id}/resolutions` | Pemilik, admin hanya baca | Daftar selisih → keputusan disertai alasan dan bukti. Lanjut setelah verifikasi ulang transaksi utama yang sama atau tutup sesudah pembalikan definitif. Tidak boleh membuat dana online menjadi lunas secara manual. |
| `POST /staff/orders/{id}/refunds`, `GET /staff/refunds` | Admin, pemilik | Kirim `attemptId` dan alasan → permintaan seluruh nominal transaksi yang dikembalikan atau catatan yang sudah ada. Blokir pengembalian penuh jika sudah ada pengembalian sebagian atau pembalikan. |
| `POST /staff/refunds/{id}/approvals`, `POST /staff/refunds/{id}/manual-confirmations` | Pemilik dengan autentikasi ulang | Persetujuan → `202` dan status penanganan. Konfirmasi manual butuh referensi bukti untuk kanal manual. |
| `GET /staff/users`, `POST /staff/users`, `PATCH /staff/users/{id}` | Pemilik | Undang staf, ubah peran atau nonaktifkan akun → sesi terdampak dicabut. Lindungi pemilik aktif terakhir. |
| `GET /staff/reports/daily?date=2026-12-16` | Admin, pemilik | Tanggal WITA → jumlah pesanan, pembayaran terverifikasi per metode, dana kembali dan kasus terbuka. Jangan menghitung tagihan tertunda sebagai pemasukan. |
| `POST /webhooks/midtrans` | Midtrans | Pengenal, nilai dan tanda tangan penyedia → tanda terima setelah penyimpanan. Ikuti [aturan transaksi](TRANSACTIONS.md). |

**Daftar tindakan.** Kasir memakai `ACCEPT`, `REJECT`, `READY_FOR_PICKUP`, `DISPATCH` dan `COMPLETE`. Dapur memakai `PREPARE`, `BAKE` dan `PACK`. Admin dan pemilik dapat menjalankan kedua kelompok serta `CANCEL` dengan alasan. Semua kombinasi lain ditolak. Penerimaan mengubah versi, membuat tiket dan mengembalikan `ticketId` tanpa menimbulkan tiket baru saat dicoba ulang.

**Pembaruan langsung.** Buka `GET /orders/{id}/events` atau `GET /staff/events` dengan `EventSource` dan `withCredentials: true`. Format `text/event-stream` memuat `order.updated` dengan contoh data `{"number":"BR-0123456789ABCDEF","version":3}` dan `heartbeat` setiap 10 detik. Tidak ada kontak, token, isi pesanan atau nilai pembayaran. Periksa sesi, peran dan izin sebelum pengiriman. Dapur menerima perubahan tiket, termasuk penutupan. Batas per proses 500 koneksi dan delapan per sesi.

[NOTIFY PostgreSQL](https://www.postgresql.org/docs/17/sql-notify.html) dikirim setelah transaksi tersimpan. Tidak ada pemutaran ulang. Layar membaca ulang saat tersambung, saat kembali aktif atau online, dan setelah versi baru. Layar aktif juga memeriksa tenggat dengan REST setiap 10 detik. Tanpa sinyal dalam 25 detik, klien memutus stream. Pemeriksaan cadangan dan penyambungan ulang memakai jeda 10, 20, 40 hingga 60 detik. Kegagalan baca menyembunyikan data. Semua tindakan tetap melalui REST.

## 4. Kesalahan yang harus bisa ditangani UI

```json
{"code":"PRICE_CHANGED","message":"Harga berubah. Periksa kembali total pesananmu.","requestId":"req_demo_1","fields":[]}
```

| HTTP | Kode atau kondisi | Respons pengguna |
| --- | --- | --- |
| 400 / 422 | Format tidak valid, `INVALID_OPTION`, `INVALID_ADDRESS` | Tampilkan `fields` berisi `path` dan `message` di kolom terkait. Pertahankan isian yang benar. |
| 401 / 403 / 404 | Sesi kedaluwarsa, izin staf kurang, objek privat tidak tersedia | Minta akses lagi. Kembalikan 404 yang sama untuk bukti milik orang lain dan bukti yang tidak ada. |
| 409 | `PRICE_CHANGED`, `QUOTE_EXPIRED`, `SLOT_FULL`, `OUT_OF_STOCK`, `STORE_CLOSED`, `INVALID_TRANSITION`, `KEY_REUSED` | Jelaskan apa yang berubah. Minta penawaran baru atau baca ulang status tanpa mengulang tagihan. |
| 412 / 428 | Versi usang atau hilang | Muat ulang rincian, minta keputusan baru. |
| 429 / 503 | Batas permintaan atau layanan belum tersedia | Hormati `Retry-After`. Jika hasil tulis belum pasti, pakai kunci yang sama dan cek pesanan yang sudah tercatat. |

Sebelum integrasi frontend, terbitkan OpenAPI dari DTO yang diuji, cocokkan semua contoh termasuk kegagalan dan periksa perubahan yang memutus kompatibilitas di CI. Jadikan spesifikasi terbit itu acuan teknis setelah implementasi.
