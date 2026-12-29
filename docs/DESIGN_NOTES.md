# BARA · Pizza Kayu Bakar · Canggu, Bali

**Satu adonan. Dipanggang di atas bara.** BARA mempertemukan teknik Neapolitan dengan bahan dari petani dan produsen kecil di Bali. Tim dapur membuat mozzarella dan adonan setiap hari. Adonan berfermentasi selama 48 jam sebelum dipanggang sekitar 90 detik pada ±450°C.

Bahasanya santai dan sopan. Nama pizza membawa nama daerah. Pengunjung bisa langsung memesan dari foto, atau membuka menu untuk melihat asal bahan dan mengatur porsi. Cerita di bawah menu mengikuti satu Margherita dari tepung sampai masuk kotak.

## Bahasa visual

| Token | Nilai | Peran |
| --- | --- | --- |
| ember | `#C8401E` | Tombol utama, tanda aktif dan cap |
| ember-dark | `#8E2A12` | Teks pilihan aktif, kesalahan formulir dan tombol saat ditunjuk |
| cream | `#F4EBDD` | Latar kertas hangat yang menyatukan semua foto |
| flour | `#FBF7F0` | Bidang menu, formulir dan keranjang |
| charcoal | `#1E1A17` | Tulisan utama serta latar tungku |
| basil | `#3F6B3A` | Penanda bahan, lokasi, layanan antar dan status selesai |
| kraft | `#C9A57A` | Peralihan halaman dan dasar cetakan kardus |
| ash | `#8A817A` | Garis dan tepi bidang masukan |

Teks sekunder memakai cokelat gelap `#695E56` untuk menjaga keterbacaan di atas kertas. Karton memakai tinta cokelat tua. Bagian dalam kotak memakai `#571604`. Detail grain di seluruh halaman memakai opasitas 3,7%.

Fraunces variabel dengan ukuran optik 130 dan SOFT 36 memberi judul ujung yang bulat. Versi miring dipakai untuk pita dan aksen. Manrope menjaga harga, pilihan dan teks panjang mudah dibaca. Ukuran mengikuti lebar dan tinggi layar dengan clamp. Font disajikan lokal dari Fontsource. Logo huruf, lambang api, cap melingkar, tas, dan pin digambar dalam SVG.

## Peta halaman

```text
/   Beranda
├── #menu     Empat pizza, penyaring, tombol tambah, tautan peracik
├── #cara     Delapan langkah pembuatan
├── #kotak    Pengemasan
├── #bahan    Peta dan daftar asal
├── #faq      Sering ditanya, lima jawaban seputar pemesanan
├── #lokasi   Lokasi dan jam buka
└── Footer    Bagian dalam tutup kotak
/racik        Pilih dasar, keju dan maksimal empat tambahan
/menu/:slug   Pilihan ukuran, tambahan dan jumlah
/akun         Akses lokal, profil dan alamat tersimpan
/staf/*       Dashboard staf di web yang sama, tanpa header toko
/checkout     Data diri → Pengiriman → Pembayaran
/pesanan/:id  Bukti simulasi dan status
*             404, termasuk slug atau bukti yang tidak tersedia
```

Pada fase 2, ikon akun masuk ke deretan aksi desktop dan tautannya ke menu ponsel. Halaman akun mengikuti tata letak formulir checkout dengan satu kolom pada ponsel, dua kolom pada desktop. Foto Matah dan cap memakai aset lama. Framer Motion tetap menangani transisi rute dan tombol. Tidak ada animasi atau token baru. Halaman staf berada di `/staf` pada web yang sama. Pelanggan bisa memilih data profil dan alamat dari checkout tanpa kewajiban masuk bagi tamu. Bukti dan pembayaran tetap simulasi.

Keranjang tersedia di semua halaman pelanggan. Slug menu adalah `margherita`, `matah`, `pedas` dan `bianca`.

### Bantuan dan pemulihan

Tautan FAQ di footer menuju bagian **Sering ditanya** di antara peta bahan dan lokasi. Lima pertanyaan membahas ukuran, racikan, area antar, pengambilan dan pembayaran simulasi. Browser menangani buka-tutup tiap jawaban lewat `details` dan `summary`. CSS mengubah tanda plus saat terbuka, tanpa animasi tambahan. Daftar ukuran, area dan batas topping mengikuti katalog.

Keranjang dan checkout kosong sama-sama menawarkan **Lihat menu**. Tautan bukti yang tidak tersedia menjelaskan batas penyimpanan per tab. Tautan lain yang tidak dikenal tetap menuju tampilan 404. Setelah kembali ke menu dalam mode pengurangan gerak, fokus jatuh pada panel pilihan. Formulir tetap menandai kolom yang perlu diperbaiki dan memfokuskan kesalahan pertama.

## Alur pemesanan

```mermaid
flowchart TD
  A[Jelajah beranda] --> B[Pilih atau saring pizza]
  B -->|Bikin pizzamu| R[Dasar dan keju]
  R --> S[Nol sampai empat tambahan]
  S --> T[Pratinjau dan harga]
  T -->|Tambah| D
  D --> Z[Area dan perkiraan waktu antar]
  Z --> D
  B -->|Buka detail| C[Ukuran, tambahan dan jumlah]
  B -->|Pesan atau Tambah| D[Keranjang]
  C --> D
  D -->|Lanjut memilih| B
  D -->|Kosong| A
  D -->|Checkout| E[Data diri]
  E --> F{Pengiriman}
  F -->|Antar| G[Area, alamat, waktu, ongkos]
  F -->|Ambil sendiri| H[Waktu pengambilan]
  G --> I[Pilih pembayaran simulasi]
  H --> I
  I --> J[Pesanan diterima]
  J -->|Opsional| W[Pesan WhatsApp siap diperiksa]
  J --> K[Dipanggang]
  K --> L[Dikemas]
  L --> M[Diantar atau siap diambil]
```

## Gerak dan interaksi

Kurva keluar menggunakan `[0.22, 1, 0.36, 1]`. Kurva masuk-keluar menggunakan `[0.65, 0, 0.35, 1]`. Gerak pegas menggunakan kekakuan 260 dan redaman 26. Persentase di bawah mengacu pada jarak gulir saat panggung tertahan. Posisi elemen mengikuti gulir dan kembali ke keadaan sebelumnya saat arah dibalik.

| Bagian | Pemicu dan respons | Waktu dan kurva |
| --- | --- | --- |
| Navigasi | Gulir melewati 80 px mengecilkan navigasi menjadi bilah kraft. Tautan menuju bagian halaman. Menu kecil dapat ditutup dengan Escape. | Latar 0,3 dtk. Tautan memakai Lenis 1,1 dtk, gulir roda dengan lerp 0,13 |
| Judul bagian | Kata naik dari balik potongan baris saat terlihat | 0,85 dtk per kata, selang 0,06 dtk, keluar |
| Tombol dan kursor | Penunjuk menarik tombol hingga sekitar 7 px, menggulirkan label, menekan ke 96%. Titik ember membesar dan menampilkan Pesan di atas pizza utama. | Pegas, label 0,45 dtk keluar, tekan dan kursor 0,2 dtk |
| Beranda | Pizza dan papan mengikuti posisi penunjuk. Bahan di sisi mengikuti penunjuk dan bergeser sejauh 170 atau 290 px dalam 1.000 px gulir. | Kemiringan ±3,5°, paralaks pegas |
| Pilihan pizza | Klik nama pada busur, pratinjau, panah kiri/kanan atau usap mendatar lebih dari 44 px. Pizza lama keluar +90°, pizza baru masuk dari −90° dengan skala 76% → 104% → 100%. Nama dan harga bergulir. | Keluar 0,52 dtk, masuk 1,08 dtk, gambar tepi 0,6 dtk, teks 0,46 dtk. Kurva keluar |
| Pesan | Klik pizza atau tombol. Salinan melengkung, berputar 156° dan mengecil ke tas. Angka memantul saat berubah. | 0,68 dtk masuk-keluar, angka memakai pegas |
| Daftar menu | Piring mengikuti penunjuk. Ketuk pizza untuk detail atau Tambah untuk ukuran reguler. Penyaring mengatur ulang posisi. | Gambar 0,2 dtk dan pegas, perpindahan gambar bersama sekitar 0,72 dtk keluar |
| Peralihan rute | Panel kraft menyapu layar. Perubahan jangkar tetap di halaman yang sama. | 0,65 dtk masuk-keluar |
| Cara kami | Garis bergerak dalam 6svh terakhir sebelum pergantian langkah dan tiba di tengah ikon saat langkahnya dimulai. Saat “Potong” dimulai, garis sudah penuh. | Tinggi 1100svh, jarak tertahan 1000svh. Judul dan papan 0,85 dtk keluar, keterangan 0,46 dtk |
| Kotak | Pizza turun 1–32%. Irisan yang tadi diangkat kembali ke tempatnya pada 12–29%. Tutup berputar 31–51% dan gambar tertutup menggantikan gambar terbuka 49–54,5%. | Tinggi 520svh, jarak 420svh. Cap 55–65,2%, getaran 59,4–63,2%. Uap 2,2 dtk berulang berselang 0,7 dtk |
| Pita | Tulisan miring bergerak terus. Gulir cepat mempercepat gerak ke kiri. | 65 px/dtk dasar, sampai 665 px/dtk. Pegas kecepatan 140/24 |
| Bahan | Pin turun saat masuk layar. Hover, fokus atau ketuk pin maupun baris untuk memperbarui kartu dan pilihan. | Pin 0,65 dtk keluar, selang 0,065 dtk. Kartu 0,45 dtk. Deretan foto 44 dtk linear berulang |
| Lokasi dan footer | Pesan antar menuju menu. Tutup kraft berputar dari 92° pada 8–85% jarak gulir dan kembali bila digulir ke atas. | Tinggi 210svh, jarak 110svh |
| Keranjang | Dialog mengunci fokus dan gulir halaman. Ubah jumlah, hapus, tutup lewat tombol, latar atau Escape. | Panel kanan 0,45 dtk keluar, latar 0,24 dtk, keluarnya baris dan perpindahan susunan 0,25 dtk |
| Checkout | Validasi per langkah. Bidang salah pertama menerima fokus. Kembali mempertahankan pilihan. Ringkasan dapat dilipat. | Seketika, tanpa penundaan buatan |
| Konfirmasi | Cap muncul dan indikator mengikuti waktu pesanan. | Cap 0,62 dtk keluar. Status bergerak setiap 3,5 dtk sampai tahap keempat |

### Urutan di atas papan

| Jarak | Adegan |
| --- | --- |
| 0–13,5% | Papan muncul. Lapisan tepung menyebar, dari kabut ke butiran jelas. |
| 13,5–22% | Bola adonan jatuh, memipih dan memantul. |
| 22–29,3% | Adonan melebar dan berputar seperempat putaran. |
| 29,3–37,3% | Bukaan radial dan sapuan kerucut menyebarkan saus dari tengah. |
| 37,3–45,3% | Sembilan sobek keju turun, berselang 0,64% jarak. |
| 45,3–53,3% | Enam daun berputar sambil turun, berselang 0,9%. |
| 53,3–73,1% | Tungku menggantikan papan. Sekop membawa pizza masuk. Api berdenyut tiap 0,24 dtk. Adonan beralih ke pizza matang pada 60–65% dan kembali ke papan. |
| 73,1–100% | Empat lintasan pemotong mulai pada 74,7%, berselang 4,9%. Delapan irisan merenggang pada 93,2–95%. Satu irisan di kanan atas terangkat pada 94,5–99%. |

Pada ponsel, langkah disusun mendatar di atas papan. Preferensi pengurangan gerak menonaktifkan Lenis, putaran, paralaks, kursor, gerakan berulang, WebGL dan semua panggung tertahan. Tombol langkah menampilkan tiap adegan secara langsung. Kotak ditampilkan dalam keadaan tersegel. Transisi yang diperlukan memakai pudar singkat.

### Peta bahan dan kunjungan

Kedua peta memakai data [OpenStreetMap](https://www.openstreetmap.org/copyright) melalui [OpenFreeMap](https://openfreemap.org/) dan [OpenMapTiles](https://openmaptiles.org/). Peta disajikan sebagai WebP lokal. [Catatan aset](../assets/IMAGE_PROMPTS.md) mencantumkan batas gambar dan sumber relief.

Pin mewakili daerah asal. Alamat petani dan kebun tidak tersedia. Tomat berada di [Bedugul](https://en.wikipedia.org/wiki/Bedugul), basil di [Baturiti](https://mapcarta.com/26455520), cabai di Tabanan dan garam di pesisir [Kusamba](https://www.wikidata.org/wiki/Q12488993). Bawang merah dan jeruk limau berbagi satu titik di [Kintamani](https://en.wikipedia.org/wiki/Kintamani,_Bali). Minyak kelapa memakai [Amlapura](https://mapcarta.com/36185576) untuk Karangasem dan madu memakai Melaya untuk Bali Barat. Tombol berdekatan dipisahkan dengan garis pendek agar tetap mudah disentuh. Garis putus-putus menghubungkan foto bahan dengan koordinatnya.

Peta kunjungan memperlihatkan jalan dan pesisir [Canggu](https://mapcarta.com/Canggu). Tombol “Buka peta” membuka area Canggu di Google Maps. BARA belum memiliki alamat jalan terverifikasi sehingga tidak ada pin toko atau petunjuk arah ke tempat rekaan.

## Keputusan untuk demonstrasi

Bagian ini menjelaskan demo saat ini. [Rencana produksi BARA](superpowers/specs/2026-12-16-bara-production-design.md) mencatat usulan penggantian checkout dan pelacakan simulasi, termasuk syarat sebelum menerima uang asli.

- Jam contoh setiap hari 16.00–23.00 WITA. Pilihan waktu adalah segera atau rentang satu jam selama jam buka. Tidak ada penjadwalan langsung.
- Tautan Instagram dan TikTok menuju beranda platform karena akun usaha dan nomor WhatsApp tidak diberikan. Tombol hijau menjaga pemesanan di situs ini.
- Harga tambahan per pizza adalah mozzarella Rp15.000, basil Rp5.000 dan sambal matah Rp10.000. Ukuran besar menambah Rp25.000. Kombinasi identik digabung hingga 99 buah per baris. Biaya antar mengikuti zona, mulai Rp15.000. Pengambilan gratis.
- Katalog di `src/order.ts` menjadi sumber harga. Semua angka ditampilkan dengan Intl.NumberFormat Indonesia. Keranjang lokal hanya menyimpan pilihan dan jumlah. Saat dimuat ulang, aplikasi memvalidasi pilihan dan menghitung ulang harga.
- Formulir menerima nomor HP seluler Indonesia. Gunakan data contoh. Nama, alamat dan nomor telepon hanya berada dalam memori selama checkout. Bukti terakhir disimpan dalam sessionStorage tanpa data kontak. Jika penyimpanan dinonaktifkan, data bertahan di memori sampai pemuatan ulang.
- Metode pembayaran dan status hanyalah simulasi lokal. Tidak ada uang yang dipindahkan, pesanan yang dikirim ke dapur atau layanan pengantaran. Pengambilan berakhir di status Siap diambil.
- Ilustrasi produk merupakan foto sintetis. [Daftar prompt dan ukuran](../assets/IMAGE_PROMPTS.md) mencatat setiap berkas. Potongan yang terangkat memakai bagian dari Margherita yang sama agar tepi dan topping tersambung. Foto satu potong digunakan di halaman 404.
- [Studi gerak](REFERENCE_ANALYSIS.md) menjelaskan durasi acuan dan penyesuaiannya. [Perbandingan versi](PARITY.md) mencatat bagaimana menu menyatu dengan panggung pertama. Penanda #menu tetap bisa dituju langsung.

## Identitas dan fotografi v2

[Lembar merek](BRAND.md) memuat proporsi dan ukuran minimum untuk tiga tanda di `src/brand`. Bentuk api muncul di ruang dalam huruf A. Tinta pada cap sedikit bergeser. Stiker suhu ditempel di sudut kotak dan nota dapur ada di sisi dalam. Warna dasar karusel berganti antara zaitun `#596C32`, terakota `#A3482A`, merah bata `#8D2922` dan biru kelabu `#385966`. Bagian cara membuat pizza berlatar hijau gelap `#243E2C`. Merah bara dipakai untuk aksi utama, cap dan aksen.

Delapan foto baru berupa potongan salami, jamur, ayam asap, cabai, bawang putih, papan bergagang, tekstur kayu dan penanda area. Satu penanda digunakan bersama enam area. Gambar basil, mozzarella dan kraft memakai berkas BARA yang sudah ada. Versi kecil mempercepat tampilan awal. Semua ukuran dan arahan foto ada di [daftar gambar](../assets/IMAGE_PROMPTS.md).

## Panggung dan teknologi

- Vite, TypeScript, React, React Router dan Tailwind tetap menjadi dasar. GSAP menggerakkan Lenis melalui ticker. ScrollTrigger menerima peristiwa gulir dan menghitung kemajuan tiap bagian. CSS sticky menahan panggung. Framer Motion memiliki semua transformasi DOM, penataan ulang, gerak antarrute dan dialog. Three.js hanya menggambar isi kanvas.
- Saat pengunjung membuka beranda langsung, penghitung mengikuti durasi adonan mengembang selama 1,44 detik. Nilainya menunjukkan kemajuan animasi. Tautan langsung ke bagian halaman melewatinya. Pada panggung 270svh, pizza bergerak ke piring yang diukur pada permukaan menu. Jarak tertahan 170svh. Ponsel menampilkan empat pilihan dalam dua kolom. Panggung bahan bergulir biasa dengan jejak melengkung menuju titik pilihan pada layar lebar.
- Modul Three.js dimuat dinamis dalam jarak 260 px. Kanvas hanya digambar ketika terlihat, halaman aktif dan adegan memerlukan gerak. Batas DPR 1,5 dan sisi terpanjang 1.600 piksel. Saat keluar, renderer, posisi gulir, pengamat, tekstur, geometri dan konteks dibersihkan. Kegagalan memuat aset atau hilangnya konteks mengembalikan foto.
- Perangkat dengan hingga empat inti logis, perender perangkat lunak yang terdeteksi, peramban tanpa WebGL2 dan pengguna yang memilih pengurangan gerak mendapat versi foto. Perubahan preferensi saat halaman terbuka langsung membongkar kanvas. Langkah dapat dijalankan dengan tombol. Tampilan isi karton dan tutup terakhir tetap tersedia.

### Asal dan lisensi model

Semua geometri, penempatan dan shader berikut dibuat untuk BARA di `src/depth`. Hak penggunaan mengikuti kode proyek BARA. Tidak ada model pihak ketiga, lisensi stok, berkas GLB atau tekstur dari situs acuan. Three.js berlisensi MIT. Geometri dibuat saat aplikasi berjalan sehingga unduhan berkas model 0 byte. Tekstur WebP tiap adegan berjumlah di bawah 1,5 MB.

| Adegan | Geometri dan bahan | Tekstur sumber |
| --- | --- | --- |
| Pizza utama | Silinder 96 sisi, cahaya hangat, bidang GLSL untuk uap | texture-wood |
| Dapur | 2.400 butir tepung dan 104 percikan berupa cakram instans, bidang dengan noise GLSL untuk api dan pembiasan panas | method-oven |
| Pengemasan | Dinding dan lipatan balok, engsel sumbu X, delapan juring 45° dengan tekstur bersama, getaran saat cap jatuh | texture-kraft, small/pizza-margherita |

Posisi irisan pada foto dan model Three.js mengikuti [perhitungan yang sama](../src/slices.ts). Bidang kamera dan kanvas kemasan diperlebar bersama agar sudut kanan tutup serta irisan yang melayang tetap utuh. Di versi foto, pizza melewati bagian depan tutup sebelum tutup mulai melipat.

## Pilihan pengunjung

Peracik memakai adonan 28 cm seharga Rp65.000. Dasar tomat atau minyak zaitun sudah termasuk. Pilih tanpa keju, mozzarella Rp12.000 atau keju ganda Rp22.000. Batas empat topping dihitung dari enam jenis. Daftar bahan, harga dan pemeriksaan data tersimpan berada di `src/order.ts`. Susunan pilihan yang sama digabung meski urutan ketukan berbeda. Penyaring mengikuti daftar bahan pada kartu. Matah termasuk pedas dan tanpa tomat.

| Area contoh | Ongkos | Perkiraan menit |
| --- | --- | --- |
| Canggu | Rp15.000 | 20–30 |
| Berawa | Rp18.000 | 25–35 |
| Pererenan | Rp20.000 | 25–40 |
| Seminyak | Rp25.000 | 35–50 |
| Kerobokan | Rp22.000 | 30–45 |
| Munggu | Rp23.000 | 30–45 |

Canggu adalah area awal. Perubahan di keranjang dan checkout memakai pilihan yang sama. Ringkasan menyimpan zona saat pesanan dibuat. Tautan WhatsApp menggunakan nomor contoh `6200000000000` dan hanya membuka pesan saat diketuk. Nama, nomor HP dan alamat tidak masuk ke pesan. Waktu buka dihitung dengan UTC+8. Di luar jam buka, label menghitung mundur ke pukul 16.00 WITA.

Suara kayu dibuat dengan Web Audio setelah tombol suara ditekan, awalnya mati. Ketik “bara” di luar kolom isian untuk menampilkan percikan. Dengan pengurangan gerak, percikan memudar di tempat.

## Fase 3 · Menu lokal dan penawaran

Web lokal mempertahankan urutan foto, komposisi racikan, navigasi, animasi dan versi 2D. TanStack Query membaca katalog dan gerai saat dibuka, saat kembali ke tab dan tiap 30 detik selama aktif. React Context tetap memegang isi keranjang. Harga, opsi dan status mengikuti server. Di gerai yang dijeda, pelanggan dapat menyusun keranjang untuk melihat harga, tetapi tidak bisa mendapat penawaran. Produk yang dinonaktifkan dan bahan habis tetap ditandai. Jam pada tungku dan bagian kunjungan mengikuti WITA server.

Tahap ketiga checkout lokal menampilkan waktu yang dijanjikan dan total di dekat tombol persetujuan meskipun ringkasan di ponsel tertutup. Jika harga berubah, tampilkan alasan dan total baru. Pilihan “Segera” menampilkan rentang setelah jumlah pizza diperiksa. Konfirmasi mempertahankan rentang tersebut. Perubahan area antar tidak memengaruhi ambil sendiri. Jika area alamat tersimpan dinonaktifkan, kolom area meminta pilihan baru. Kesalahan koneksi menawarkan percobaan ulang. Mulai fase 4, pelanggan dapat menyimpan pesanan dari penawaran yang masih berlaku. Build publik dan pratinjau mempertahankan simulasi.

Pemilik dan admin memakai formulir gerai yang mengikuti layar akses. Kontrol buka dan jeda selalu terlihat di atas jadwal. Bagian yang bisa dibuka per produk dan area menjaga daftar pendek saat ditinjau di ponsel. Tidak ada aset, token visual atau pemilik animasi baru.

## Fase 4 · Checkout dan bukti lokal

Tombol **Buat pesanan** mengikuti total terakhir dari server. Pemberitahuan di dekat tombol menjelaskan status uji, waktu penahanan 15 menit dan pembayaran yang belum aktif. Saat hasilnya belum pasti, checkout menawarkan pemeriksaan pesanan. Jika server memastikan pesanan belum dibuat, ia menutup penawaran lama sebelum pelanggan mengisi ulang. Tab hanya menyimpan ID penawaran dan kunci permintaan sementara. Kontak, alamat dan token tautan tidak disimpan di penyimpanan web. Keranjang hanya berkurang sesuai jumlah dan kombinasi yang dikonfirmasi server. Tab menyelaraskan perubahan keranjang dan membaca ulang isi terbaru sebelum mengurangi pesanan agar tambahan di tab lain tetap ada.

**Riwayat pesanan** tersedia dari keranjang dan akun. Bukti mengutamakan status, tenggat dan waktu WITA. Rincian harga dengan stempel BARA berada di sebelah kanan pada desktop dan di bawah informasi penerimaan pada ponsel. Pembatalan perlu konfirmasi kedua. Tamu dapat menyalin tautan baca yang berlaku sekali selama 10 menit. Penerima melihat label **Hanya baca** tanpa data pribadi atau kontrol perubahan. Pergantian halaman tetap memakai Framer Motion dan pengaturan gerak yang ada. Tidak ada aset atau token visual baru.

## Fase 5 · Bukti pembayaran dan pengembalian

Pada checkout lokal dengan Snap aktif, halaman penawaran menyebut Midtrans Sandbox dan batas 15 menit. Bukti menempatkan **Lanjutkan pembayaran** tepat di bawah batas waktu WITA. Hanya pemesan yang masih dapat membayar melihat tombol ini. Penerima tautan tetap hanya bisa membaca. Saat kembali dari Snap, judul dan riwayat mengikuti hasil verifikasi server. Pesan pemeriksaan meminta pembeli menunggu. Kelebihan bayar punya catatan sendiri agar pesanan yang sah tetap terlihat lunas.

Panel **Pembayaran dan pengembalian** memakai elemen buka-tutup bawaan browser di halaman staf. Nomor pesanan, nominal, transaksi asal dan status tetap berdekatan. Pembatalan berbayar membutuhkan centang konfirmasi. Hanya pemilik melihat kontrol persetujuan dan bukti. Tata letak mengikuti warna, huruf, fokus dan tombol yang sudah ada. Tidak ada animasi baru atau perubahan pada demo publik.

## Fase 6 · Operasional gerai lokal

Layar staf memakai satu kolom dengan judul peran yang lebih ringkas. Kasir dan dapur langsung melihat antrean masing-masing. Pemilik dan admin memakai [dashboard](#dashboard-staf). Tiket berwarna flour, angka jam sejajar, pengingat berwarna ember gelap dan tombol tindakan berlabel sesuai tahap. Filter dan keputusan pembatalan bisa dibuka dengan papan ketik. Kontak hanya diminta saat kasir membuka rincian. Instruksi dapur memakai kolom khusus.

Antrean mengikuti urutan persiapan WITA. Perubahan versi menutup formulir lama. Jika pembacaan gagal, tindakan menghilang sampai data terbaru tersedia. Bukti dan riwayat pembeli membedakan siap diambil, sedang diantar dan selesai. Perubahan tahap memakai teks dan pengumuman pembaca layar tanpa animasi baru. Tidak ada aset atau token visual baru.

## Fase 7 · Status pesanan

Bukti, antrean dan tiket menampilkan status koneksi dalam teks kecil beratribut `role="status"`. Saat jaringan putus, status pesanan mengikuti data terkonfirmasi terakhir hingga pembacaan berhasil atau layar menampilkan galat. Saat koneksi terganggu, bukti menampilkan jam pembacaan terakhir dalam WITA dan tombol “Coba lagi”. Layar memeriksa sesi dan memuat ulang data saat jaringan kembali. Dapur tetap melihat tiket dan catatan persiapan saja. Tidak ada perubahan token visual, aset atau animasi. Build staging yang dibuka di host yang salah menampilkan peringatan, tanpa mengaktifkan sesi.

## Akses yang mudah ditemukan

Ikon akun di header kini berlabel **Masuk**, atau **Akun saya** setelah pelanggan masuk. Menu ponsel memakai label yang sama. Label mengikuti petunjuk di `localStorage`. Hak akses tetap diperiksa server.  Halaman masuk staf menyediakan tautan ke situs pelanggan. Aktivasi staf menampilkan QR hitam di atas putih agar mudah dipindai, dengan kunci manual di sampingnya. Tidak ada animasi atau token visual baru. Build publik tetap tanpa tautan akun.

## Ukuran layar dan menu dinamis

Semua ukuran tetap memakai `rem`. Ukuran akar mengikuti `max(100%, min(100vw / 120, 100svh / 60))`, jadi tata letak 1920×960 membesar utuh di TV, layar 4K dan jendela yang diperkecil dengan zoom. Di bawah ukuran itu, breakpoint lama tetap berlaku. Jendela setinggi 400 piksel atau kurang menyembunyikan cincin nama dan jam oven. Daftar keranjang hanya bergulir ke bawah.

Hero dan menu mengikuti isi katalog, sampai 12 pizza. Nama tersebar rata di cincin. Lebih dari lima pizza memakai titik, dengan nama hanya pada pilihan aktif. Menu berisi lima atau enam pizza memakai satu baris, selebihnya dua baris. Di ponsel, baris bergulir ke samping. Empat pizza awal mempertahankan warnanya. Pizza baru memakai salah satu dari tiga warna cadangan: zaitun tua `#6b5526`, marun `#7a3b4a` atau hijau daun `#2f5d50`. Nama dibatasi 28 karakter dan ukuran judul turun menurut panjang nama.

## Dashboard staf

Pemilik dan admin memakai menu samping: Ringkasan, Pesanan, Dapur, Menu, Jadwal, Area antar, Pembayaran, Laporan dan Tim. Di bawah 900 piksel, menu berpindah ke tombol di kepala halaman. Kasir dan dapur tetap satu layar tanpa menu samping. Fraunces hanya untuk judul halaman. Isi lain memakai Manrope dengan ukuran tetap. Ember dipakai untuk tindakan utama, basil untuk status aktif dan grafik.

Daftar pizza berupa tabel berfoto. Halaman ubah memakai dua kolom dengan tombol simpan yang selalu terlihat. Tautan keluar meminta konfirmasi bila ada perubahan yang belum disimpan. Grafik dana masuk tujuh hari memakai satu warna, rincian saat disorot atau difokus, dan tabel sebagai pilihan lain. Tidak ada animasi baru selain sakelar dan warna saat disorot. Contoh pola yang dipelajari: daftar dan halaman rincian Shopify Polaris. Tidak ada kode atau aset yang diambil.

## Satu proyek di Vercel (29 Desember 2026)

- Web, `/staf` dan `/api` memakai satu alamat. Tampilan, token dan animasi tidak berubah.
- Di Vercel label pesanan berbunyi "Pembaruan berkala" dan data dibaca ulang setiap 10 detik.
- Foto menu di atas 4 MB dikecilkan di browser sebelum diunggah.

## Pembayaran, tim dan papan pesanan (29 Desember 2026)

Bagian ini menggantikan catatan dashboard, antrean fase 6 dan aktivasi staf di atas bila berbeda.

- **Bukti pesanan.** Foto pizza besar dikelilingi cincin. Cincin ember menyusut sampai batas bayar, lalu cincin basil terisi seiring tahap pesanan. Di sebelahnya ada status, lima langkah dan satu struk berisi pizza, pengantaran, total serta satu tombol bayar. Metode pembayaran dipilih di halaman Midtrans. Kontak dan riwayat berada di dalam Detail. Status sambungan hanya terlihat saat terputus. Bila siap diambil, kode lima karakter menempel di foto.
- **Papan pesanan.** Empat jalur: Belum bayar, Baru, Dapur, Siap. Kartu memakai foto pizza dan satu tombol untuk langkah berikutnya. Rincian terbuka di panel samping. Di ponsel satu jalur tampil per tab. Dapur memakai kartu yang sama dengan tiga jalur.
- **Ringkasan.** Api menyala saat layanan aktif, garis hari menunjukkan jam berjalan, empat hitungan jalur menuju papan pesanan.
- **Menu, jadwal, laporan, tim.** Kartu foto dengan sakelar, batang kuota per jam dengan tombol tambah dan kurang, batang pembagian dana dan pesanan, kartu anggota dengan inisial serta sakelar aktif.
- **Animasi.** Framer Motion memiliki masuknya kartu pesanan. CSS memiliki api, dialog, batang dan cincin. Semuanya berhenti pada `prefers-reduced-motion`.
- Teks bantuan dipangkas. Label pembaca layar tetap lengkap. Tidak ada aset atau token warna baru. Ikon digambar sendiri di `src/Icons.tsx`.
- **Dialog di layar lebar.** Batas lebar isi 90rem tidak berlaku untuk dialog, jadi latar gelap selalu menutup seluruh layar. Pada layar pendek, keterangan peran disembunyikan agar tombol simpan langsung terlihat. Galat di dalam dialog hanya tampil sekali.
- Angka per hari di Menu dan Jadwal disebut "Kuota" karena itu batas harian, bukan sisa.

## Halaman masuk (29 Desember 2026)

- `/akun` dan `/staf` memakai kerangka `Gate` di `src/Gate.tsx` dan `src/gate.css`: adegan besar di satu sisi, formulir di sisi lain. Pada layar tegak atau sempit, adegan pindah ke atas.
- Pelanggan melihat pizza besar di atas cakram warna dengan garis orbit dari hero. **Masuk** memakai Margherita hijau, **Akun baru** memakai Matah merah bata. Memilih salah satunya memutar roda pizza dan melebarkan cakram warna. Pemiliknya Framer Motion. Putaran pelan setiap pizza memakai CSS pada elemen `img` di dalamnya.
- Staf melihat foto oven dengan cahaya api dan percikan CSS pada latar gelap.
- Syarat sandi tampil sebagai delapan titik yang terisi saat mengetik, dengan teks pendek di sampingnya. Tombol mata menampilkan sandi.
- Dengan `prefers-reduced-motion`, roda langsung berpindah dan semua animasi CSS berhenti.
- Tidak ada aset atau token baru.
