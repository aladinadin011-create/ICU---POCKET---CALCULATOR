# Laporan pengujian ICU Pocket Calculator V1.2

**Hasil** — 58 pengujian otomatis. Jalankan `npm test` dari root paket dengan Node.js 20+.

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

## Kasus acuan hipokalemia

| Kondisi | Hasil |
|---|---|
| K 3,0 → 3,5 dengan ginjal adekuat | ΔK 0,5 mEq/L. Estimasi empiris kumulatif 50 mEq. Kolom dosis pilihan klinisi tidak terisi otomatis. |
| Dosis pilihan klinisi 20 mEq, sediaan 2 mEq/mL | Volume konsentrat 10 mL sebelum pengenceran. |
| K 2,5 → 3,0 | ΔK 0,5 mEq/L, peringatan berat, estimasi empiris numerik disembunyikan. |
| K 2,2 → 18,5 | Ditolak, tanpa estimasi KCl. |

## Cakupan teknis

- Kasus acuan dan batas skor pada seluruh sembilan modul. Kalkulator hipernatremia V1.1 dan konversi infus kalium lama tetap diuji.
- Mode otomatis dan manual, ketiga komposisi cairan, target yang tidak dapat dicapai, batas koreksi, serta koreksi aktual dan kumulatif Na 24/48 jam.
- Batas derajat hipokalemia, input desimal titik dan koma, kadar manual, AKI/oliguria dan fungsi ginjal belum dievaluasi.
- Grafik kedua arah dengan DOM tiruan, pemilih waktu dan tabel interval. Cache offline diuji melalui simulasi service worker pada subpath GitHub Pages, termasuk penggantian 1.1.0 ke 1.2.0.
- Pengujian teknis memeriksa rumus dan perilaku perangkat lunak. Uji instalasi, pembaruan, tampilan dan mode pesawat pada perangkat fisik serta validasi klinis end-to-end masih diperlukan.

