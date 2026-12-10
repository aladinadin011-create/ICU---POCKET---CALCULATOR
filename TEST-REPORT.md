# Laporan pengujian ICU Pocket Calculator V1.2.2

**Hasil** — 64 pengujian lulus otomatis. Jalankan `npm test` dari root paket dengan Node.js 20+.

## Kasus acuan hiponatremia

Perempuan, BB 60 kg, faktor TBW 0,50, Na awal 118 mEq/L, target +6 mEq/L dalam 24 jam, NaCl 3%, mode otomatis.

| Parameter | Hasil |
|---|---:|
| TBW | 30 L |
| Na target | 124 mEq/L |
| Selisih natrium teoritis | 180 mEq |
| Adrogué–Madias | +12,74 mEq/L pada 1 L pertama |
| Volume model 24 jam | 462,72 mL |
| Laju estimasi | 19,28 mL/jam |
| Na prediksi jam ke-24 | 124 mEq/L |
| Kenaikan rata-rata model | 0,25 mEq/L/jam |

## Cakupan teknis

- Kasus acuan dan batas skor pada seluruh 35 kalkulator dalam sembilan modul serta daftar delapan kalkulator Genitourinary. Kalkulator hipernatremia V1.1 dan hiponatremia V1.2 tetap diuji.
- Mode otomatis dan manual, ketiga komposisi cairan, target yang tidak dapat dicapai, batas koreksi, serta koreksi aktual dan kumulatif Na 24/48 jam.
- Grafik kedua arah dengan DOM tiruan, pemilih waktu dan tabel interval. Cache offline diuji melalui simulasi service worker pada subpath GitHub Pages, termasuk penggantian 1.2.0 ke 1.2.1 dan penghapusan aset lama.
- Pengujian teknis memeriksa rumus dan perilaku perangkat lunak. Uji instalasi, pembaruan, tampilan dan mode pesawat pada perangkat fisik serta validasi klinis end-to-end masih diperlukan.


## Regresi dan kasus diagnostik V1.2.2

| Skenario | Hasil uji |
|---|---|
| Na 118, glukosa 100, ureum 30 | Total 246,56 mOsm/kg, efektif 241,56 mOsm/kg, rendah dan hipotonik |
| Na 121, plasma 260, urine 450, UNa 60, euvolemik | Kemungkinan SIADH dan eksklusi adrenal, tiroid, gangguan ginjal, dan diuretik |
| Na 125, plasma 265, urine 500, UNa 100, hipovolemik | Kemungkinan kehilangan natrium renal, termasuk CSWS |
| Na 156, plasma 320, BB 60, urine 4.000 mL/hari, Uosm 150 | Poliuria dengan urine encer, curiga DI |

Uji mencakup input kosong atau invalid, data bertentangan, dua satuan diuresis, status volume belum diketahui, dan batas Na, osmolalitas, Uosm, UNa, serta poliuria. Simulasi DOM memeriksa urutan bagian Genitourinary, pencarian, serta notifikasi emergensi sebelum formulir lengkap. Simulasi service worker menguji migrasi cache 1.2.1 → 1.2.2 dan pemuatan modul baru offline. Regresi menjalankan kasus acuan untuk 35 kalkulator yang dipertahankan.

Pengujian ini bersifat teknis dan memakai data sintetis. Validasi klinis dan pengujian pada perangkat fisik iPhone atau Android belum dilakukan.
