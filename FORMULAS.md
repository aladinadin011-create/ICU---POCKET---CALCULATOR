# Rumus dan referensi · Electrolyte Update V1.2

Rumus setiap kalkulator, termasuk sembilan modul dari rilis sebelumnya, tersedia di layar **Rumus dan referensi**. Catatan ini merangkum bagian yang diperbarui.

## Hiponatremia

Gunakan TBW dalam L, Na dan K dalam mEq/L, serta volume dalam L kecuali dinyatakan lain.

| Keluaran | Rumus |
|---|---|
| TBW | BB (kg) × faktor (L/kg) |
| Target Na | Na awal + target kenaikan |
| Selisih Na teoritis (mEq) | TBW × (Na target − Na awal) |
| Adrogué–Madias, liter pertama | (C − Na awal) / (TBW + 1), dengan C = Na + K infusat |
| Volume infusat (L) | TBW × (Na target − Na awal) / (C − Na target). Jika C ≤ Na target, target tidak dapat dicapai dalam volume berhingga. |
| Laju model (mL/jam) | Volume (L) × 1.000 / 24 |
| Prediksi Na pada jam t | (Na awal × TBW + C × V(t)) / (TBW + V(t)), dengan V(t) = laju × t / 1.000 |
| Kecepatan aktual | (Na akhir − Na awal) / selang waktu dalam jam |
| Kenaikan kumulatif | Na jam 24 − Na jam 0; Na jam 48 − Na jam 0. Periksa juga Na jam 48 − Na jam 24. |

Komposisi model dalam mEq/L. NaCl 3% Na 513 + K 0. NaCl 0,9% Na 154 + K 0. Ringer Laktat Na 130 + K 4. Verifikasi label produk setempat.

Model mengasumsikan infusat sebagai satu-satunya perubahan neraca air, natrium dan kalium. Rumus tidak memodelkan aquaresis, koreksi K, perubahan TBW selain volume infusat, atau asupan/kehilangan lain. Laju teoritis dapat menghasilkan volume yang tidak layak secara klinis. Selisih natrium teoritis tidak digunakan sebagai dosis natrium.

Sasaran konservatif yang digunakan aplikasi adalah +4–6 mEq/L/24 jam. Sinyal ODS muncul bila >8 mEq/L/24 jam. Evaluasi 48 jam memakai +18 sebagai batas pemeriksaan pada risiko biasa dan +16 sebagai pemeriksaan tambahan konservatif pada risiko tinggi atau belum dinilai, dengan tetap menilai tiap jendela 24 jam dan semua sampel serial. Layar kalkulator memuat algoritma diagnostik, monitoring, dan bagian bolus terpisah.

### Referensi hiponatremia

- Spasovski. [Hyponatraemia—treatment standard 2024](https://doi.org/10.1093/ndt/gfae162).
- Sterns dkk. [Treatment Guidelines for Hyponatremia: Stay the Course](https://pubmed.ncbi.nlm.nih.gov/37379081/).
- Spasovski dkk. [European Clinical Practice Guideline on Diagnosis and Treatment of Hyponatraemia](https://doi.org/10.1530/EJE-13-1020).
- Wagner dkk. [Hypertonic Saline Infusion for Hyponatremia: Limitations of the Adrogué–Madias and Other Formulas](https://doi.org/10.34067/KID.0000000000000075).
- Verbalis dkk. [Diagnosis, evaluation, and treatment of hyponatremia: expert panel recommendations](https://pubmed.ncbi.nlm.nih.gov/24074529/).

## Hipokalemia

ΔK = K target − K aktual. Estimasi empiris kumulatif = ΔK × 100 mEq. Angka berdasarkan heuristik respons serum terhadap pemberian KCl. Estimasi tidak ditampilkan jika K ≤2,5 mEq/L, terdapat AKI/oliguria, atau fungsi ginjal dan diuresis belum dinilai. Aplikasi tidak mengisi dosis KCl dari angka estimasi.

Volume konsentrat sebelum pengenceran = dosis pilihan klinisi (mEq) / konsentrasi pada label (mEq/mL). KCl konsentrat wajib diencerkan sesuai protokol RS dan tidak boleh diberikan IV push. Formulir konversi konsentrasi akhir dan kiriman K dari V1.1 tetap tersedia di Genitourinary.

### Referensi hipokalemia

- Kim dkk. [Potassium Disorders: Hypokalemia and Hyperkalemia, AAFP 2023](https://www.aafp.org/afp/2023/0100/potassium-disorders-hypokalemia-hyperkalemia).
- Kardalas dkk. [Hypokalemia: A Clinical Update](https://pubmed.ncbi.nlm.nih.gov/29540487/).
- DailyMed. [Potassium chloride for injection concentrate, label dan peringatan](https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=559a0a8c-a8fe-40a5-b196-21f9308780ab).

