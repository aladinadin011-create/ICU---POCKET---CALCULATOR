import {number as n,pick,out,requireThat} from './model.mjs';
const concentration=[2,1];
export const hypokalemia={
 id:'k',title:'Hipokalemia · evaluasi dan konversi KCl',short:'Kalium, dosis pilihan klinisi, volume konsentrat',
 fields:[n('k','Kalium aktual','mEq/L',.1,3.5),n('target','Target kalium','mEq/L',2.5,5),
  pick('renal','Fungsi ginjal dan produksi urine',[[0,'Adekuat'],[1,'AKI / oliguria'],[2,'Belum dievaluasi']]),
  pick('convert','Hitung volume berdasarkan dosis pilihan klinisi',[[0,'Lewati konversi'],[1,'Masukkan dosis dan konsentrasi']]),
  {...n('dose','Dosis KCl yang dipilih klinisi','mEq',.1,400),when:d=>d.convert===1},
  {...pick('stock','Konsentrasi KCl pada label',[[0,'2 mEq/mL'],[1,'1 mEq/mL'],[2,'Konsentrasi manual']]),when:d=>d.convert===1},
  {...n('manual','Konsentrasi sediaan manual','mEq/mL',.05,5),when:d=>d.convert===1&&d.stock===2}],
 defaults:{renal:2,convert:0},refs:['aafpK','hypok','kcl','ismp'],
 formula:'ΔK = K target − K aktual. Perkiraan empiris kumulatif = ΔK × 100 mEq berdasarkan pendekatan 10 mEq KCl ≈ kenaikan serum 0,1 mEq/L. Volume konsentrat = dosis pilihan klinisi / konsentrasi sediaan.',
 clinical:'Nilai EKG, magnesium, fungsi ginjal, produksi urine, status asam-basa, redistribusi dan kehilangan berkelanjutan. Lakukan koreksi bertahap sesuai protokol ICU dan periksa K serial untuk mengurangi risiko aritmia dan hiperkalemia.',
 safety:'KCl konsentrat wajib diencerkan sesuai protokol RS dan tidak boleh diberikan IV push. Estimasi empiris bukan dosis tunggal atau ukuran akurat defisit kalium tubuh. Volume yang dihitung adalah konsentrat sebelum pengenceran.',
 run(d) {
  requireThat(d.k<3.5,'K aktual harus <3,5 mEq/L untuk modul hipokalemia.');
  requireThat(d.target>d.k,'Target K harus lebih tinggi dari K aktual.');
  const severe=d.k<=2.5;
  const delta=d.target-d.k;
  const rows=[out('Derajat hipokalemia',severe?'Berat · evaluasi segera':d.k<3?'Sedang':'Ringan'),
   out('Selisih kalium (ΔK)',delta,'mEq/L')];
  const warnings=[];
  if(severe)warnings.push('K ≤2,5 mEq/L. Evaluasi segera dan koreksi sesuai protokol ICU, termasuk penilaian EKG.');
  if(d.renal!==0)warnings.push(d.renal===1?'AKI atau oliguria. Evaluasi segera sebelum koreksi dan gunakan protokol ICU.':'Fungsi ginjal dan produksi urine belum dievaluasi. Nilai segera sebelum menentukan koreksi.');
  if(!severe&&d.renal===0)rows.push(out('Estimasi empiris kumulatif · bukan dosis tunggal',delta*100,'mEq',1));
  else rows.push(out('Estimasi empiris kumulatif','Tidak ditampilkan karena risiko klinis'));
  if(d.convert===1) {
   const c=d.stock===2?d.manual:concentration[d.stock];
   rows.push(out('Dosis yang dimasukkan klinisi',d.dose,'mEq'),
    out('Volume konsentrat sebelum pengenceran',d.dose/c,'mL',3));
  }
  return {rows,warnings};
 }
};
