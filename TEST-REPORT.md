# Laporan pengujian ICU Pocket Calculator V1.1

**Hasil** — 51 pengujian otomatis lulus dengan Node.js. Jalankan `npm test` dari root paket untuk mengulang pengujian.

## Kasus acuan hipernatremia

BB 60 kg, faktor TBW 0,50, Na awal 160 mEq/L, target turun 8 mEq/L dalam 24 jam, D5W dan mode otomatis.

| Parameter | Acuan | Hasil |
|---|---:|---:|
| TBW | 30 L | 30 L |
| Defisit air bebas hingga Na 140 | 4,286 L | 4,286 L |
| Target Na 24 jam | 152 mEq/L | 152 mEq/L |
| Defisit air bebas untuk target 24 jam | 1,579 L | 1,579 L |
| Laju infus estimasi | 65,79 mL/jam | 65,79 mL/jam |
| Prediksi Na jam ke-24 | 152 mEq/L | 152 mEq/L |

Perhitungan internal memakai presisi penuh. Nilai pada tabel dibulatkan untuk tampilan.

## Cakupan

| Area | Verifikasi |
|---|---|
| Regresi | 33 kalkulator lain dari V1.0 diuji dengan kasus acuan. Sembilan modul dan referensi per kalkulator teridentifikasi. |
| Hipernatremia dan serial | Keempat cairan, pilihan faktor TBW, koma desimal, target yang tidak dapat dicapai, laju manual dan nol, tanda ΔNa serial, serta peringatan 8 dan 10 mEq/L. |
| Grafik | Pengujian dengan objek DOM tiruan memeriksa perubahan pembacaan dan penanda waktu serta keenam interval keluaran. |
| Offline | Simulasi service worker pada subpath GitHub Pages memeriksa cache aset, navigasi offline, dan penggantian cache 1.0.0 menjadi 1.1.0 tanpa menghapus cache proyek lain. |

Uji otomatis memeriksa rumus dan perilaku perangkat lunak. Instalasi, render, pembaruan cache, dan mode pesawat di Safari iPhone fisik masih memerlukan uji perangkat. Laju dan kurva adalah estimasi model tertutup yang perlu dinilai bersama pemeriksaan serial dan kondisi pasien.

