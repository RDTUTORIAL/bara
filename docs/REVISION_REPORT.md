# BARA v2 · Laporan revisi

[Desktop 1440 × 900](build/video/v2/desktop.webm) · [Ponsel 390 × 844](build/video/v2/mobile.webm) · [Adegan WebGL](build/video/v2/depth.webm) · [Racik dan pesan di desktop](build/video/v2/order-1440.webm) · [Racik dan pesan di ponsel](build/video/v2/order-360.webm)

Semua bagian A–F telah dijalankan. Beranda memakai jarak gulir yang sama dengan acuan di dua ukuran rekaman. Identitas, materi dan alur pesan tetap milik BARA. Transaksi dan pengantaran merupakan simulasi.

## Perubahan per bagian

| Bagian | Hasil | Bukti |
| --- | --- | --- |
| A · Komposisi | Aturan proyek diperbarui terlebih dahulu. Rekaman acuan dan v1 memakai langkah roda yang sama. Karusel menyusut ke empat piring. Papan, kotak dan tutup terakhir mengikuti gulir maju dan mundur. | [Perbandingan terukur](PARITY.md) |
| B · Teknologi | Lenis dan GSAP memakai satu jam animasi. ScrollTrigger mengukur jarak. Framer Motion menggerakkan antarmuka. Three.js dimuat saat diperlukan, dengan cadangan foto. | [Cara kerja dan lisensi](DESIGN_NOTES.md) |
| C · Identitas | Wordmark, api dan cap SVG, serat kertas, bintik arang, stiker suhu, nota di dalam tutup, penyesuaian huruf dan bahasa Indonesia. | [Lembar merek](BRAND.md) |
| D · Pengalaman | Penghitung adonan, papan dan uap, tepung, api, percikan, pembiasan panas, engsel kotak dan hentakan cap. Jam WITA, peracik, tiga penyaring, enam area antar, tautan WhatsApp, suara opsional dan kejutan saat mengetik “bara”. | [Diagram pemesanan](DESIGN_NOTES.md#alur-pemesanan) |
| E · Foto | Memeriksa gambar pada latar terang dan gelap. Menambah delapan WebP asli. Memperkecil berkas untuk tampilan awal dan ikon langkah. Semua 38 gambar utama tersedia. | [Ukuran dan arahan foto](../assets/IMAGE_PROMPTS.md) |
| F · Pemeriksaan | Uji tampilan, navigasi, sentuhan, formulir, penyimpanan, harga, gerak, performa, aksesibilitas dan pengurangan gerak. | [Perbaikan dan penilaian setiap bagian](CRITIQUE.md) |

Arahan kreatif diterjemahkan menjadi ukuran layar dan ritme gulir. Perancang merek dan pengarah foto menyiapkan cetak kemasan serta potongan bahan. Desain pengalaman dan antarmuka menghubungkan menu, peracik, area dan bukti pesanan. Perancang gerak, pembuat model dan pengembang WebGL menyamakan posisi kunci dengan versi foto. Pengembang antarmuka menyatukan harga serta pilihan tersimpan. Penulis dan perancang suara melengkapi pesan, jam dan kendali tungku. Hasil uji dan rekaman dipakai untuk menilai ulang setiap bagian. Semua nilai akhir internal minimal 8 dari 10.

## Sebelum dan sesudah

| Adegan | BARA v1 | BARA v2 |
| --- | --- | --- |
| Beranda | ![Beranda v1](parity/before/desktop-start.jpg) | ![Beranda v2](parity/v2/desktop-start.jpg) |
| Menu | ![Daftar v1](parity/before/desktop-menu.jpg) | ![Piring v2](parity/v2/desktop-menu.jpg) |
| Cara membuat | ![Papan v1](parity/before/desktop-basil.jpg) | ![Papan v2](parity/v2/desktop-basil.jpg) |
| Kemasan | ![Cap v1](parity/before/desktop-stamp.jpg) | ![Cap v2](parity/v2/desktop-stamp.jpg) |
| Asal bahan | ![Bahan v1](parity/before/desktop-pantry.jpg) | ![Bahan v2](parity/v2/desktop-pantry.jpg) |
| Tutup | ![Tutup v1](parity/before/desktop-lid.jpg) | ![Tutup v2](parity/v2/desktop-lid.jpg) |
| Ponsel | ![Menu ponsel v1](parity/before/mobile-menu.jpg) | ![Menu ponsel v2](parity/v2/mobile-menu.jpg) |

[Peracik](parity/f/desktop-builder.jpg) · [Keranjang ponsel](parity/e/mobile-custom.jpg) · [Tungku](parity/d/desktop-oven.jpg) · [Kotak setengah terbuka](parity/d/desktop-hinge.jpg)

## Pengukuran dan hasil uji

| Pengukuran | Desktop | Ponsel |
| --- | --- | --- |
| Jarak gulir acuan dan v2 | 19.581 px | 18.529 px |
| Performa Lighthouse | [97](build/v2-lighthouse-desktop.json) | [88](build/v2-lighthouse-mobile.json) |
| Aksesibilitas Lighthouse | 100 | 100 |
| LCP | 1,3 detik | 3,7 detik |
| Rata-rata bingkai per detik | 59,1 | 59,3 |
| Interval bingkai persentil 95 | 16,8 ms | 16,7 ms |
| Tugas di atas 200 ms saat menggulir | 0 | 0 |

Hasil berasal dari build produksi lokal di Chromium. [Uji gulir](build/v2-scroll.json) berlangsung 15 detik per ukuran, turun lalu naik. Tugas terlama yang terdeteksi 54 ms. Jenis perender pada mesin ini memicu jalur foto. [Log desktop](parity/v2/desktop.json) dan [log ponsel](parity/v2/mobile.json) mencatat nol kesalahan dan nol peringatan. Rekaman ulang pada ponsel memakai navigasi sentuh seusai perjalanan balik karena perpindahan langsung pada skrip awal bertabrakan dengan sisa momentum roda.

- TypeScript strict dan Vite berhasil. Delapan pengujian logika lulus. Pemeriksaan terpisah menguji 342 kombinasi resep dan 1.440 menit dalam sehari di WITA.
- Playwright memeriksa 360, 768, 1024, 1440 dan 1920 px. Pengujian mencakup usap, tombol arah, Tab, Escape, fokus dialog dan rute, langkah maju serta mundur, pin, pemesanan biasa dan khusus, ambil sendiri, antar, perubahan area dan muat ulang.
- Pemeriksaan axe otomatis pada beranda, menu, detail, peracik, keranjang, checkout dan konfirmasi tidak melaporkan pelanggaran aturan WCAG A dan AA yang diuji. Pengujian otomatis tidak menjamin kepatuhan menyeluruh.
- Pemeriksaan keamanan mencakup data keranjang dan bukti pesanan yang rusak, penghitungan ulang harga dari katalog, penolakan topping ganda, dan pengecualian nama, telepon serta alamat dari penyimpanan dan tautan pesan. Audit npm dependensi produksi melaporkan nol kerentanan.
- Semua posisi bagian, tinggi dan jarak tertahan cocok pada 1440 × 900 serta 390 × 844. Setiap panggung tertahan memiliki 51 sampel lokal per ukuran, dari 0 sampai 100% termasuk kedua ujung. Pengukuran v1, acuan dan v2 disimpan terpisah.

## Batas verifikasi dan penggunaan

- Tidak tersedia laptop kelas menengah dengan GPU fisik maupun ponsel fisik. Kecepatan 60 fps untuk jalur WebGL di perangkat tersebut belum terverifikasi. Pengujian tambahan mengaktifkan adegan Three.js melalui SwiftShader dengan identitas perender disembunyikan dalam konteks uji. Papan, dapur dan kotak berhasil digambar, dilepas dan dimuat lagi. Mengaktifkan pengurangan gerak saat halaman terbuka melepas kanvas. [Log WebGL](build/v2-depth.json) mencatat empat peringatan driver tentang ReadPixels selama perekaman dan nol kesalahan.
- Hasilnya tidak identik secara piksel. Ukuran nama, diameter pizza, lebar tombol, penyaring, kendali langkah ponsel, peta Bali dan isi tutup berbeda. Kurva gerak acuan diperkirakan dari sampel. Acuan tidak menyediakan pin peta ponsel terpisah untuk dibandingkan.
- Tarif, waktu antar dan nomor WhatsApp adalah contoh. Tautan diuji tanpa mengirim pesan. Pembayaran, status dan layanan pengiriman belum terhubung ke sistem bisnis.
- Ruang kerja ini tidak memiliki riwayat Git yang dapat dibaca. Perubahan ditinjau terhadap salinan sumber awal dengan perbandingan berkas. Tidak ada perintah lint yang dikonfigurasi.
