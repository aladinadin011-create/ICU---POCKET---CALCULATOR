# ICU Pocket Calculator V1.2.2

PWA berbahasa Indonesia untuk tenaga klinis dan pembelajaran. Aplikasi statis, tanpa backend, framework, CDN atau proses build. Hasil dihitung lokal. Penyimpanan browser dipakai untuk tema dan cache aplikasi. Input klinis tidak ditulis ke penyimpanan aplikasi.

## Cakupan

Tersedia 38 kalkulator dalam sembilan modul, termasuk 11 alat di Genitourinary. Diagnostic Tools berisi algoritma diagnosis banding hiponatremia, algoritma diagnosis banding hipernatremia, dan kalkulator osmolalitas. Correction & Monitoring memuat delapan alat sebelumnya.

| Modul | Kalkulator |
|---|---|
| CNS | CPP, GCS termasuk NT |
| Cardiovascular | MAP, CO dan CI, SVR, shock index |
| Respiratory | AGD terintegrasi, Winter, AG dan delta ratio, bikarbonat (Meylon), Horowitz, gradien A–a, ventilator, RSBI |
| Gastrointestinal | Target energi dan protein, nutrisi enteral kontinu |
| Genitourinary | Hipernatremia dengan simulasi 24 jam, natrium serial, hiponatremia dengan simulasi 24 jam dan koreksi aktual 24/48 jam, Adrogué–Madias, IWL, urine output, balance cairan |
| Hematology | EBV dan ABL, estimasi Hb pascatransfusi PRC |
| Drug Calculator | Konversi dosis, pengenceran, pompa dosis ke laju dan laju ke dosis |
| Body Weight | IBW Devine, PBW ARDSNet, LBW Janmahasatian, BMI |
| Clinical Scores | SOFA klasik, qSOFA, APACHE II, NEWS2 |

## GitHub Pages

1. Ekstrak ZIP. Buka [repository ICU Pocket Calculator](https://github.com/aladinadin011-create/ICU---POCKET---CALCULATOR).
2. Unggah **isi ZIP** ke root branch yang akan dipublikasikan, misalnya `main`. Pertahankan folder `lib/` dan `icons/`. Pastikan `index.html`, `sw.js`, `manifest.webmanifest` dan `.nojekyll` berada langsung di root repository. Jika unggahan web mengabaikan `.nojekyll`, buat file itu lewat **Add file → Create new file**. Tinjau file dengan nama sama sebelum commit.
3. Buka **Settings → Pages → Build and deployment**. Pilih **Deploy from a branch**, branch **main**, folder **/(root)**, lalu **Save**. [Dokumentasi GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
4. Gunakan URL HTTPS yang ditampilkan pada Settings → Pages. Untuk konfigurasi standar proyek ini, alamat yang diharapkan adalah `https://aladinadin011-create.github.io/ICU---POCKET---CALCULATOR/`.
5. Buka di Safari iPhone, tunggu status **Siap offline**, lalu pilih **Bagikan → Tambahkan ke Layar Utama**. Aktifkan **Buka sebagai App Web** bila tersedia. Buka dari ikon saat masih online dan tunggu status siap. Uji ulang dalam mode pesawat. [Petunjuk Apple](https://support.apple.com/guide/iphone/iphea86e5236/ios).

Mode offline memerlukan satu pemuatan online yang berhasil setelah pemasangan service worker. Referensi eksternal membutuhkan internet. Sistem operasi dapat menghapus cache. Saat versi baru siap, pilih Muat versi baru. Pada instalasi V1.0 yang belum menampilkan tombol ini, buka aplikasi saat online, lalu tutup semua jendela dan buka kembali agar cache baru aktif. Periksa label V1.2.2 pada dashboard atau bagian bawah sebelum menguji mode pesawat.

## Memperbarui instalasi lama

Ekstrak paket V1.2.2. Unggah seluruh isinya ke root sumber publikasi repository yang sama dan commit. Tunggu deployment GitHub Pages selesai. Buka alamat yang sama saat online dari ikon aplikasi, tunggu tombol **Muat versi baru**, lalu pilih tombol saat formulir tidak sedang digunakan. Jika tombol belum muncul, tutup seluruh jendela aplikasi dan tab Safari yang membuka alamat ini, lalu buka kembali secara online. Cek **V1.2.2** pada dashboard dan status **Siap offline** sebelum menguji mode pesawat. Cache versi rilis ini adalah 1.2.2.

Lihat [Changelog](CHANGELOG.md), [Laporan uji](TEST-REPORT.md), dan [Dokumentasi rumus](FORMULAS.md).

## Tinjauan klinis

- Lakukan verifikasi lokal sebelum dipakai untuk keputusan klinis. Pengujian matematis memeriksa implementasi terhadap kasus acuan dan batas, sedangkan validasi klinis memerlukan tinjauan tenaga kesehatan di fasilitas pengguna.
- AGD memakai aturan kompensasi pendekatan. Pastikan nilai berasal dari waktu pengambilan yang relevan dan pertimbangkan gangguan campuran.
- Meylon memakai koefisien 0,3 sesuai spesifikasi proyek. Pengguna memasukkan fraksi koreksi dan konsentrasi pada label. Volume produk berbeda dari volume akhir setelah pengenceran.
- Untuk natrium, model defisit dan Adrogué–Madias memakai asumsi TBW dan tidak memasukkan kehilangan berjalan.
- IWL, EBV dan target nutrisi menggunakan parameter yang dipilih pengguna sesuai populasi dan protokol. PRC memakai estimasi kenaikan Hb 1 g/dL per unit pada dewasa rata-rata yang stabil.
- SOFA memakai versi klasik Sepsis-3. Batas kreatinin 5,0 mg/dL masuk 4 poin untuk menutup celah pembulatan antar kategori. Jika data urine 24 jam kurang, hasil ditandai sementara. Gunakan data yang sesuai untuk SOFA, APACHE II dan NEWS2, termasuk GCS yang dapat dinilai serta skala saturasi yang tepat.
- Referensi per kalkulator ditampilkan melalui **Rumus dan referensi**. Daftar pustaka lengkap tersedia melalui menu **Referensi**.

## Pengembangan dan pengujian

Jalankan `npm test` dengan Node.js 20+ untuk kasus acuan seluruh kalkulator, validasi masukan, batas skor, konversi pompa dan simulasi cache. Dependensi tambahan tidak diperlukan. Jalankan `npm run preview`, lalu buka URL localhost yang muncul untuk memeriksa halaman dan service worker pada subpath proyek. Gunakan HTTPS atau localhost untuk menguji service worker.

- `lib/catalog.mjs` menyusun navigasi modul dan daftar kalkulator.
- `lib/basics.mjs`, `respiratory.mjs`, `fluids.mjs`, `drugs.mjs`, dan `scores.mjs` menyimpan definisi masukan, rumus, interpretasi dan peringatan.
- `lib/model.mjs` memvalidasi masukan dan memformat keluaran. `lib/references.mjs` menyimpan daftar pustaka.
- `app.mjs` membuat formulir dari definisi kartu. Tambahkan pengujian kasus acuan saat menambahkan kalkulator.
- `sw.js` mencantumkan aset yang tersedia offline. Masukkan aset baru ke daftar dan naikkan versi cache setiap kali membuat rilis.
- Gunakan koma atau titik sebagai tanda desimal, tanpa pemisah ribuan.

