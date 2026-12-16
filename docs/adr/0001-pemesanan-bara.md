# Satu backend untuk pemesanan BARA

**Pilihan arsitektur disetujui pada 16 Desember 2026.** Rincian implementasi dan peluncuran mengikuti [rancangan produksi](../superpowers/specs/2026-12-16-bara-production-design.md).

Pertahankan React dan Vite. Gunakan satu aplikasi NestJS yang dibagi per fungsi, Prisma dan PostgreSQL. Toko, staf, dan dapur mengakses API yang sama. Backend berjalan di VPS melalui Docker, web di Vercel. Pembayaran menggunakan Midtrans Snap. Gerai mengurus pengantaran dengan kurir sendiri.

| Alternatif | Manfaat | Biaya atau batas |
| --- | --- | --- |
| React + NestJS, dipilih | Tim tetap memakai TypeScript. Perubahan pesanan, kuota, dan tiket dapat memakai satu transaksi database. | Tim perlu mengelola pembaruan VPS, pencadangan, dan pemulihan. |
| React + Supabase Functions | Infrastruktur awal lebih sedikit untuk dikelola. | Hak akses, pekerjaan terjadwal dan pemrosesan pembayaran mengikuti lingkungan layanan tersebut. |
| Next.js dengan API terpadu | Web dan API dapat berbagi kerangka kerja. | Perlu migrasi rute dan proses build dari Vite serta pengujian ulang pengalaman 2D dan 3D. |

Satu gerai membutuhkan konsistensi data dan alur pemulihan sederhana. Tinjau kembali pemisahan layanan hanya jika ada bukti masalah kapasitas atau kebutuhan operasi independen. Jika tim tidak dapat menangani pemulihan database, tinjau PostgreSQL terkelola sebelum menerima pembayaran.
