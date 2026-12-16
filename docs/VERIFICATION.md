# Verifikasi BARA v1

Hasil terkini ada di [laporan revisi v2](REVISION_REPORT.md). Catatan berikut mendokumentasikan versi awal.

## Hasil pemeriksaan

| Bagian | Bukti |
| --- | --- |
| Empat pizza, pergantian nama, harga, gerak putar dan Pesan | Keempat pilihan diuji dengan panah. Rekaman memuat pratinjau, tombol, lintasan ke tas dan keranjang. Usapan diuji dengan sentuhan Chromium. |
| Penyiapan | Delapan keadaan diuji dari awal sampai akhir dan mundur di kedua ukuran. Pemilihan Tungku juga diuji saat gerak dikurangi. |
| Kotak, cap dan pita | Sampel sebelum dan sesudah tutup terlipat memperlihatkan perubahan keadaan. Selisih pergeseran pita diukur sebelum dan sesudah gulir cepat. |
| Peta dan daftar | Menunjuk atau mengetuk salah satu penanda mengaktifkan barisnya. Pemilihan baris mengaktifkan pin terkait. |
| Tutup bagian bawah | Gambar akhir dan pemeriksaan tinggi footer memverifikasi posisi terbuka. |
| Keranjang | Tambah, ubah jumlah, buka ulang, muat ulang, hapus, kosong, ambil sendiri tanpa biaya dan harga dengan tambahan diuji. |
| Pembayaran dan status | Uji formulir kosong setiap langkah, nomor HP, alamat, opsi waktu, pengambilan serta antar. Status mencapai tahap keempat setelah muat ulang. |
| Aksesibilitas | Papan ketik, fokus dialog, Escape, layar sentuh dan mode pengurangan gerak. Pemeriksaan axe otomatis pada beranda, detail, keranjang, checkout dan bukti pesanan. |
| Build dan aset | TypeScript dengan pemeriksaan strict dan Vite. Tiga puluh WebP utama sesuai ukuran. Berkas potongan memakai kanal alfa. Tidak ada placeholder. |

## Bukti visual

Acuan di kiri dan BARA di kanan untuk setiap pasangan. Gambar diambil dari rekaman dengan FFmpeg, berdasarkan catatan waktu tangkapan terdekat. Pasangan berurutan dari pemilihan pizza, tungku, pemotongan, kotak, cap, peta hingga footer. Pada layar kecil, baca dua pasangan per baris.

| Ukuran | Video acuan | Video BARA | Data BARA |
| --- | --- | --- | --- |
| Desktop 1440 × 900 | [Pala](reference/video/desktop.webm) | [BARA](build/video/desktop.webm) | [Pengukuran](build/desktop.json) |
| Sentuh 390 × 844 | [Pala](reference/video/mobile.webm) | [BARA](build/video/mobile.webm) | [Pengukuran](build/mobile.json) |

![Pasangan adegan desktop](build/compare-desktop.jpg)

![Pasangan adegan ponsel](build/compare-mobile.jpg)

## Perbandingan urutan

Pemicu dan arah gerak dapat dibandingkan langsung. Durasi total video dipengaruhi jeda tangkapan layar dan jumlah sampel. Perbandingan menggunakan posisi lokal di dalam tiap bagian.

| Ukuran | Panggung pembuatan, acuan → BARA | Panggung kotak, acuan → BARA |
| --- | --- | --- |
| Desktop | 9.000 → 6.300 px | 3.780 → 3.780 px |
| Ponsel | 8.440 → 5.908 px | 3.545 → 3.545 px |

Urutan bahan, jeda tungku dan empat sapuan pemotong mengikuti proporsi pengamatan. Tinggi 800svh untuk pembuatan mengikuti spesifikasi BARA. Posisi awal dipertajam dengan memunculkan papan saat masuk layar. Ukuran kotak bertambah saat tutup berputar agar kedua sisi terlihat pada awal adegan. Footer dibuka saat memasuki layar. Interaksi pin mandiri, penggeseran gambar menu dengan kursor dan perpindahan halaman merupakan tambahan untuk alur BARA.


Di desktop, perpindahan ke tungku teramati pada 53,9% dan ke pemotongan pada 73,8%. Di ponsel, titiknya 54,1% dan 74,1%. Perbedaan terhadap pemicu 53,3% dan 73,1% berada dalam satu langkah roda. Pita desktop berpindah 17,52 px selama 260 ms sebelum gulir cepat dan 24,37 px pada sampel setelahnya. Pada ponsel, angka tersebut 17,59 px dan 27,83 px. Pengukuran ini menguji respons terhadap kecepatan.

## Pemeriksaan akhir

Diuji dengan Chromium lokal, Playwright dan hasil produksi Vite. Lebar jendela 360, 768, 1024, 1440 dan 1920 px diperiksa untuk luapan dan tata letak. Simulasi sentuhan terpisah memakai 390 × 844. Versi Chromium yang dipasang di sistem dipilih menggunakan `CHROMIUM_PATH`. Rekaman memakai FFmpeg lokal.

| Lighthouse 13.8.0, halaman utama | Performa | Aksesibilitas | LCP | CLS |
| --- | --- | --- | --- | --- |
| [Ponsel](build/lighthouse-mobile.json) | 92 | 100 | 3,3 dtk | 0,003 |
| [Desktop](build/lighthouse-desktop.json) | 98 | 100 | 1,1 dtk | 0,004 |

Hasil ini berasal dari satu pengukuran lokal per mode pada hasil akhir. Perangkat, beban sistem dan koneksi akan memengaruhi hasil. Versi awal mengirimkan sekitar 6.942 KiB saat pembukaan di ponsel. Setelah perbaikan pratinjau, font, pemuatan panggung dan gambar latar, ukuran awal menjadi 679 KiB.

- `npm run build` menghasilkan paket produksi setelah pemeriksaan TypeScript.
- `npm test` menjalankan empat pengujian aturan pesanan. `npm run test:browser` dan `npm run test:experience` memeriksa alur pemesanan dan interaksi. Tidak ada galat konsol atau pengecualian halaman pada kedua rekaman BARA.
- `npm audit --omit=dev` melaporkan nol kerentanan yang diketahui pada dependensi produksi saat diperiksa.
- Tinjauan perbaikan meliputi biaya pengambilan pada keranjang, warna latar saat memilih tungku, target sentuh, area gulir ringkasan dan gambar menu yang sempat menutupi baris. Pemindai desain memberi dua peringatan tentang popularitas Fraunces. Jenis huruf ini dipertahankan sesuai identitas BARA.
- Hasil pada perangkat fisik, Safari dan Firefox belum diuji. Pemeriksaan otomatis melengkapi pemeriksaan visual. Pengujian dengan pengguna pembaca layar tetap berguna.

Lihat [petunjuk menjalankan ulang](../README.md) dan [catatan pilihan desain](DESIGN_NOTES.md).
