# Dari checkout sampai uang dan pizza diterima

[Rencana produksi](../superpowers/specs/2026-12-16-bara-production-design.md) · [ERD](DATA.md) · [API](API.md) · [Peluncuran](ROADMAP.md)

**Usulan operasional.** Satu pesanan BARA memakai satu referensi Snap. Satu sesi Snap dapat memuat beberapa percobaan. Nomor pesanan pelanggan, referensi Snap dan ID transaksi Midtrans mempunyai fungsi berbeda. Maksimal satu pembayaran menjadi dasar pengerjaan dan maksimal satu tiket dapur untuk setiap pesanan.

## 1. Saat pelanggan menekan tombol pesan

```mermaid
sequenceDiagram
  actor P as Pelanggan
  participant B as Backend BARA
  participant M as Midtrans
  participant K as Kasir
  participant D as Dapur
  P->>B: Minta rincian harga untuk pilihan dan zona
  B-->>P: Total, slot dan batas waktu penawaran
  P->>B: Setujui penawaran dengan kunci permintaan
  B->>B: Cek ulang, simpan pesanan dan tahan kuota
  B-->>P: Nomor pesanan dan status menunggu
  P->>B: Buka atau lanjutkan pembayaran
  B->>M: Buat sesi Snap satu kali
  B-->>P: Alamat pembayaran sesi yang sama
  P->>M: Pilih kanal dan bayar
  M->>B: Webhook
  B->>B: Verifikasi tanda tangan dan simpan peristiwa
  B-->>M: HTTP 200 setelah tersimpan
  B->>M: Periksa status dari server
  M-->>B: Status, ID, nilai dan mata uang
  alt Lunas, sesuai dan reservasi aktif
    B->>B: Catat pembayaran dan kunci alokasi
    B-->>K: Pesanan menunggu keputusan
    K->>B: Terima
    B-->>D: Satu tiket berisi item dan waktu
    D->>B: Siapkan, panggang dan kemas
    K->>B: Serahkan dan konfirmasi selesai
    B-->>P: Perbarui bukti dari data server
  else Masih tertunda atau hasil meragukan
    B-->>P: Tampilkan status terakhir yang pasti
    B->>B: Jadwalkan pemeriksaan ulang atau tinjauan staf
  end
```

### Harga dan ketersediaan

- Semua nilai dalam rupiah utuh. Server menjumlahkan harga per item beserta opsi, mengalikan jumlah, kemudian menambah ongkir. Gunakan desimal presisi saat membaca nominal dari gateway, misalnya `"100000.00"` cocok dengan `100000`. Tolak pecahan rupiah dan mata uang yang tidak sesuai. Simpan rincian yang disetujui agar struk lama tidak berubah ketika harga menu berubah.
- Penawaran berlaku **5 menit** sebagai usulan awal. Penawaran tidak menahan stok. Pada pembuatan pesanan, cek ulang versi katalog, pilihan, area, jam, slot, harga dan kuota dalam transaksi. Bila berubah, kembalikan konflik dengan alasan spesifik dan minta persetujuan baru. Jangan menaikkan harga secara diam-diam.
- **Jam layanan awal 16.00–23.00 WITA** dengan slot satu jam pada hari yang sama. Pembelian di luar jam buka ditutup. “Segera” mengambil slot terdekat yang layak. Hitung kelayakan menggunakan jam server, waktu bayar, persiapan dan estimasi antar terlama untuk zona. Slot harus cukup untuk menyelesaikan layanan sebelum batas akhir. Gunakan jam `Asia/Makassar` dan simpan waktu absolut. Tutup pilihan bila gerai menjeda layanan, waktu berlalu, atau kapasitas tidak cukup.
- Gerai mengisi kapasitas per slot dalam jumlah pizza, kuota harian per produk termasuk racikan, waktu persiapan dan zona aktif. Tambahan atau bahan yang dinyatakan habis tidak dapat dipilih. Batas kapasitas bersama berlaku lintas ukuran dan resep. Bahan per gram masuk fase lanjutan. Kuota yang belum dikonfigurasi tidak membuka penjualan.
- Pilot menggunakan enam zona awal di [catatan desain](../DESIGN_NOTES.md) sesudah dikonfirmasi gerai. Ambil sendiri gratis tanpa alamat pengiriman. Zona asing tidak boleh beralih otomatis ke Canggu. Kasir memeriksa kesesuaian alamat sebelum menerima. Jika di luar jangkauan, tolak dengan alasan dan jalankan proses pengembalian penuh.

### Kapan pizza mulai dibuat

**Usulan jadwal pilot.** Slot yang dipilih pelanggan adalah waktu pizza tiba atau siap diambil. Kuota dapur dihitung menurut jam mulai persiapan. Setiap pesanan memakai satu jam produksi dan satu kuota harian per produk. Kurir diatur kasir secara manual. Jika kemampuan antar tidak cukup, kasir menjeda zona atau menolak dengan alasan sebelum menerima.

1. Cari waktu mulai paling awal yang memenuhi kedua batas. Beri waktu 15 menit untuk membayar dan 5 menit untuk konfirmasi kasir sejak pesanan dibuat. Untuk menghindari kedatangan terlalu dini, waktu mulai juga harus mencapai awal slot dikurangi durasi persiapan dan estimasi perjalanan minimum. Untuk ambil sendiri, waktu perjalanan nol.
2. Periksa apakah waktu mulai ditambah persiapan dan estimasi perjalanan maksimum masih berada dalam slot dan jam layanan. Bila jam produksi penuh, coba awal jam produksi berikutnya selama batas tersebut masih terpenuhi. Gunakan slot layak pertama untuk “Segera”. Waktu persiapan dan waktu tempuh pada contoh merupakan parameter uji yang harus dikalibrasi gerai. Validasi kembali saat menyimpan pesanan dan saat kasir menerima. Jangan mengganti rentang yang disetujui tanpa persetujuan pelanggan.
3. Contoh uji, pesanan dibuat pukul 17.01 untuk tiba di Canggu antara 18.00–19.00. Dengan persiapan 10 menit dan perjalanan 20–30 menit, dapur mulai pukul 17.30. Perkiraan tiba 18.00–18.10. Kurangi kapasitas produksi **17.00–18.00**. Jika jam itu penuh, mulai pukul 18.00 masih memungkinkan tiba 18.30–18.40. Simpan waktu yang dialokasikan. Jika kasir terlambat hingga waktu mulai itu lewat, hitung kembali kelayakan dan pindahkan alokasi secara atomik sebelum menerima. Bila tidak ada pilihan sah, tolak dan urus dana.

### Batas pembayaran

Usulan awal untuk reservasi online adalah **15 menit sejak pesanan tersimpan**, dibatasi jam layanan. Gunakan satu tenggat absolut untuk reservasi, batas halaman Snap dan instruksi pembayaran. Hitung durasi yang tersisa saat meminta sesi, cantumkan waktu awal beserta zona sesuai format Midtrans dan uji setiap kanal. Batas halaman dan batas instruksi pembayaran perlu diuji terpisah sesuai [fitur lanjutan Snap](https://docs.midtrans.com/docs/snap-advanced-feature). Aktifkan hanya kanal yang batas waktunya cocok. QRIS dan virtual account menjadi prioritas bila tersedia pada akun merchant.

Saat tenggat tiba, hentikan pembukaan pembayaran dan periksa ulang ke gateway. Untuk tagihan yang masih aktif, upayakan [kedaluwarsa melalui API](https://docs.midtrans.com/reference/expire-transaction) jika didukung. Bila hasil belum pasti, tahan kuota dalam masa rekonsiliasi paling lama 5 menit tambahan dan blokir upaya bayar baru. Setelah itu, akhiri pesanan lokal yang belum terbukti lunas, lepas kuota tepat sekali dan terus periksa kemungkinan dana masuk. Jika pembayaran ternyata sah sebelum tenggat dan reservasi belum dilepas serta slot masih layak, proses normal. Jika waktu bayar tidak pasti, lewat tenggat, atau kuota sudah dilepas, masuk penanganan pengecualian. Jangan menghidupkan pesanan otomatis.

## 2. Dua status yang dilihat pengguna

### Pembayaran

| Bukti terakhir yang diverifikasi server | Status BARA | Tindakan |
| --- | --- | --- |
| Pesanan dibuat, sesi sedang disiapkan, belum memilih kanal atau `pending` | `PENDING` | Tawarkan pembayaran yang masih berlaku. Dapur belum mendapat tiket. |
| `settlement` dengan referensi, akun, nominal dan IDR sesuai, tanpa indikasi fraud, atau `capture` kartu dengan `fraud_status=accept` jika kartu diaktifkan | `PAID` | Simpan ID transaksi yang membayar. Lanjut ke kasir hanya jika pesanan masih sah. |
| Percobaan `deny` atau `failure` sementara sesi masih bisa dicoba | `PENDING` | Catat kegagalan per percobaan. Gunakan kembali sesi yang sama bila diizinkan. |
| `expire`, `cancel` atau gagal definitif, sesi tertutup, tanpa dana | `EXPIRED`, `CANCELLED` atau `FAILED` | Lepas kuota, tutup pesanan. Pesanan baru perlu penawaran baru. |
| Waktu lokal berakhir tanpa hasil pasti, indikasi fraud, selisih, pembalikan atau chargeback pada transaksi utama | `REVIEW` | Pisahkan fakta dana dan insiden. Hentikan tindakan otomatis yang berisiko. Tampilkan tugas pemilik dan periksa kembali. |
| Pengembalian penuh pembayaran utama diajukan lalu dikonfirmasi | `REFUND_PENDING` → `REFUNDED` | Tetap tampilkan “Dana sedang dikembalikan” sampai ada konfirmasi. |
| Bayar di tempat jika diaktifkan | `DUE` → `PAID` | Kasir mengonfirmasi penerimaan penuh dengan catatan kas. Tidak membuka Snap. |

Status penyedia disimpan untuk tiap percobaan. Perubahan `capture` menjadi `settlement` untuk ID transaksi yang sama hanya memperbarui catatan. Kegagalan upaya lama tidak membatalkan pembayaran yang sah. `404` saat belum memilih kanal Snap belum membuktikan kegagalan. Lihat [siklus status Midtrans](https://docs.midtrans.com/docs/transaction-status-cycle) dan [pemeriksaan status](https://docs.midtrans.com/reference/get-transaction-status).

### Pengerjaan pesanan

| Dari | Ke | Pemicu dan syarat |
| --- | --- | --- |
| Pesanan online baru | `AWAITING_PAYMENT` | Reservasi kuota dan rincian tersimpan |
| `AWAITING_PAYMENT` | `AWAITING_ACCEPTANCE` | Pembayaran terverifikasi dan reservasi masih sah. Pesanan tunai yang diizinkan langsung mulai di tahap ini. |
| `AWAITING_ACCEPTANCE` | `ACCEPTED` | Kasir menyetujui dan tiket dibuat dalam transaksi yang sama. Kuota tunai dikunci saat ini. |
| `ACCEPTED` → `PREPARING` → `BAKING` | `PACKED` | Dapur memajukan satu tahap setiap tindakan. Tiket terjadwal menampilkan waktu mulai dan tetap diurutkan menurut waktu layanan. |
| `PACKED` | `READY_FOR_PICKUP` atau `OUT_FOR_DELIVERY` | Kasir memilih sesuai metode yang disepakati. Catat penanggung jawab untuk kurir internal. |
| `READY_FOR_PICKUP` atau `OUT_FOR_DELIVERY` | `COMPLETED` | Kasir mencatat serah terima dan pembayaran harus sudah lunas |
| Sebelum diterima | `CANCELLED` | Pelanggan membatalkan sebelum membayar, tenggat terlewat, atau kasir menolak disertai alasan. Pembalikan definitif ditangani sesuai aturan insiden di bawah. Jika uang masuk, buat kasus dana. |
| Sudah diterima, belum selesai | `CANCELLED` | Hanya admin atau pemilik dengan alasan. Tutup tiket, perhitungkan yang sudah diproduksi dan periksa dana. |

Kasir mendapat pengingat jika belum memberi keputusan dalam 3 menit. Eskalasi ke pemilik pada menit ke-5. Jangan menerima otomatis. Pesanan tunai yang belum diterima ditutup setelah 15 menit atau saat slot tak lagi layak. Reservasi pesanan berbayar yang menunggu kasir tetap terkunci. Kasir harus menolak bila slot sudah tidak dapat dilayani. Pesanan selesai tetap tercatat selesai jika ada sengketa dana sesudah penyerahan.

## 3. Keandalan dan keamanan pembayaran

1. **Buat pesanan sebelum memanggil gateway.** Kunci permintaan dan penawaran sekali pakai mencegah klik ganda. Buat baris pembayaran dengan referensi merchant unik sebelum panggilan jaringan. Saat permintaan ulang, kembalikan sesi aktif yang sama. Alamat pembayaran Snap hanya dapat diambil sesi pemilik pesanan. Gunakan [API backend Snap](https://docs.midtrans.com/reference/backend-integration) dan [panduan integrasi](https://docs.midtrans.com/docs/snap-snap-integration-guide).
2. **Jaga batas kepercayaan.** Simpan Server Key dan rahasia verifikasi hanya di server, terpisah antarlingkungan. Ikuti [pengaturan kunci merchant](https://docs.midtrans.com/docs/whats-the-difference-between-server-key-and-client-key-how-do-i-access-them). Halaman kembali ke toko hanya meminta status terbaru. Jangan menyimpan nomor kartu, CVV, PIN atau OTP. Batasi alamat keluar ke host resmi untuk lingkungan aktif.
3. **Terima webhook dengan cepat.** Validasi ukuran dan struktur minimum, lalu verifikasi `signature_key` atas string asli sesuai [panduan Midtrans](https://docs.midtrans.com/docs/https-notification-webhooks). Gunakan perbandingan waktu konstan. Simpan peristiwa yang sudah lolos beserta penanda pekerjaan dalam satu transaksi. Balas `200` untuk kiriman tersimpan atau duplikat, target di bawah 5 detik. Jika tidak dapat menyimpan, balas `503`. Tanda tangan tak sah ditolak tanpa mengubah data transaksi.
4. **Konfirmasi dana.** Pekerja meminta GET Status langsung ke Midtrans, memakai ID transaksi bila tersedia dan mencocokkannya dengan referensi merchant. Periksa akun sesuai lingkungan, nominal, mata uang, status dan hasil fraud. Untuk referensi tak dikenal atau data tidak cocok, karantina dan beri peringatan. Keputusan hanya berdasarkan respons server tepercaya. Periksa juga semua upaya yang sudah diketahui sebelum menyimpulkan kegagalan satu pesanan.
5. **Simpan sekali.** Dalam transaksi singkat, kunci pesanan lalu pembayaran mengikuti [urutan kunci](DATA.md), terapkan transisi yang sah, ubah alokasi, tulis riwayat, lalu tandai peristiwa selesai. Setelah commit, beri tahu web. Cegah pemrosesan ulang pada baris pembayaran, alokasi dan tiket, termasuk jika dua payload berbeda mewakili hasil yang sama. Ikuti [praktik notifikasi](https://docs.midtrans.com/reference/best-practices-to-handle-notification).
6. **Pulihkan kegagalan.** Jika pembuatan sesi kehilangan respons, tandai hasil belum pasti. Jangan membuat referensi lain atau menagih ulang secara buta. Tampilkan “Sedang diperiksa”, cari status dengan referensi lama dan eskalasi jika tidak dapat dipulihkan. Bila benar-benar gagal sebelum terkirim, izinkan ulang dengan referensi yang sama. Bila status belum jelas sampai habis, ikuti kebijakan tenggat di atas.

### Pemeriksaan berkala dan pengembalian

- Jalankan pemeriksaan tagihan terbuka setiap menit dengan jeda ulang bertahap, batas paralel dan toleransi gangguan. Periksa juga saat pelanggan kembali, dengan pembatasan per pesanan. Pantau transaksi meragukan setelah tenggat, rekonsiliasi harian terhadap laporan merchant, dan cocokkan nilai masuk, pengembalian dan selisih. Pengulangan berhenti setelah status akhir terkonfirmasi atau beralih ke antrean pemilik yang terlacak.
- **Snap ditinggalkan.** Jika tidak ada transaksi yang ditemukan sampai tenggat, jeda pemeriksaan naik dari 2 menit hingga 12 jam. Notifikasi baru mengembalikan jeda ke awal. Saat pemilik menutup kasus tanpa transaksi, bukti menjadi `EXPIRED`. Dana yang ditemukan sesudahnya tetap masuk pengembalian.
- **Pembayaran terlambat atau ganda.** Simpan masing-masing ID transaksi dan nilainya. Jangan buat tiket kedua. Pemilik memeriksa dan mengembalikan kelebihan per ID transaksi. Usulan pilot jika transaksi pertama sah dan tetap lunas, pertahankan `PAID` dan izinkan kasir menerima hingga menyelesaikan pesanan. Tampilkan satu bukti lunas dengan keterangan terpisah tentang kelebihan dana. Buka kasus dan pengembalian untuk transaksi kedua saja. Status pengembalian kelebihan tidak mengubah status tagihan utama. Jika hanya ada pembayaran terlambat sesudah alokasi dilepas, pertahankan `CANCELLED` dan ajukan pengembalian dana tersebut.
- **Pembatalan.** Untuk tagihan terbuka, tutup akses bayar lokal segera, simpan niat pembatalan, jalankan [Cancel](https://docs.midtrans.com/reference/cancel-transaction) atau expire jika didukung dan tangani balapan dengan pembayaran. Untuk dana `capture` yang belum settlement, periksa dukungan cancel. Untuk `settlement`, gunakan [Refund](https://docs.midtrans.com/reference/refund-transaction) dengan `refund_key` tetap pada pengulangan. Periksa hasil sebelum mengulang bila jaringan terputus.
- **Otorisasi.** Penolakan berbayar atau pembatalan berbayar membuat permintaan pengembalian dalam transaksi yang sama. Pemilik menyetujui setelah autentikasi ulang. Simpan alasan, pelaku, jumlah, waktu dan bukti hasil. Maksimal satu pengembalian penuh per transaksi sumber. Jika kanal tidak mendukung API, lakukan proses manual terverifikasi dan simpan referensi bukti. Kegagalan tetap tercatat sebagai kewajiban terbuka. Pengembalian parsial dan sengketa yang masuk dari luar masuk tinjauan manual, tanpa mengulang pengembalian penuh.
- **Gangguan saat memasak.** Jika pembayaran utama dipersoalkan, tandai `REVIEW`, peringatkan kasir dan dapur, lalu tahan kemajuan dan serah terima. Usulan pilot hanya mengizinkan lanjut jika pemeriksaan resmi kembali mengonfirmasi transaksi utama yang sama dan pemilik menutup insiden. Jika pembalikan definitif, batalkan pengerjaan yang belum diserahkan, catat bukti pembalikan dan jangan mengembalikan uang yang sudah dibalik. Tidak ada penggantian menjadi tunai atau tagihan baru pada pesanan lama. Jika kurir sudah berangkat, kasir menghubungi kurir untuk menahan serah terima dan memeriksa apakah pizza sudah diterima sebelum mengubah status. Jangan mengembalikan stok fisik yang sudah dipakai. Jika pesanan sudah selesai, buka insiden keuangan tanpa mengubah histori dapur.

Pedoman audit tambahan tersedia di [OWASP untuk integrasi payment gateway](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Payment_Gateway_Integration_Cheat_Sheet.html).
