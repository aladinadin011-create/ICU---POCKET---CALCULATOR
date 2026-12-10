import {number as n,pick,yes,out,adultWeight} from './model.mjs';

const na=n('na','Natrium serum','mEq/L',60,230);
const glucose=n('glucose','Glukosa darah','mg/dL',1,2000);
const osmUnit='mOsm/kg';
const plasma=n('plasma','Osmolalitas plasma','mOsm/kg',100,700);
const uosm=n('uosm','Osmolalitas urine','mOsm/kg',1,1600);
const una=n('una','Natrium urine','mEq/L',0,400);
const volumeLabels=['Hipovolemik','Euvolemik','Hipervolemik','Belum dapat ditentukan'];
const volume=pick('volume','Status volume',volumeLabels.map((x,i)=>[i,x]));
const duration=pick('duration','Durasi',[[0,'Akut <48 jam'],[1,'Kronis ≥48 jam'],[2,'Belum diketahui']]);
const range=x=>x<275?'Rendah':x<=295?'Normal':'Tinggi';
const tone=x=>x<275?'Hipotonik':x<=295?'Isotonik':'Hipertonik';
const effective=(na,glucose)=>2*na+glucose/18;
const sodiumLinks={hypo:[['hypona','Simulasi koreksi hiponatremia']],hyper:[['hyperna','Simulasi koreksi hipernatremia'],['na-serial','Koreksi natrium aktual']]};
const hypoUrgent='Gejala neurologis berat dengan dugaan hiponatremia simptomatik memerlukan protokol emergensi segera. Jangan menunggu pemeriksaan lengkap untuk memulai penanganan bila indikasi klinis terpenuhi.';
const hyperUrgent='Jika ada hipoperfusi atau syok, stabilisasi hemodinamik dengan resusitasi isotonik sesuai protokol sebelum koreksi defisit air bebas.';
const steps=(...items)=>items;
const hypotonicPath=d=>d.na<135 && d.plasma<275 && effective(d.na,d.glucose)<275 &&
 d.plasma>=effective(d.na,d.glucose)-5;
const urineSodiumPath=d=>hypotonicPath(d)&&d.uosm>100;

export const osmolality={
 id:'osmolality',title:'Osmolalitas plasma dan tonisitas',short:'Ureum BUN osmolal gap',diagnostic:true,
 fields:[na,glucose,pick('nitrogen','Analit nitrogen pada hasil laboratorium',[[0,'Ureum'],[1,'BUN']]),
  {...n('urea','Ureum','mg/dL',0,1000),when:d=>d.nitrogen===0},
  {...n('bun','BUN','mg/dL',0,500),when:d=>d.nitrogen===1},
  yes('measured','Osmolalitas terukur tersedia'),{...plasma,when:d=>d.measured===1}],
 defaults:{measured:0},refs:['osmFormula','osmRange','osmLab','osmPhys','euroNa','hyperna'],
 formula:'Total estimasi = 2 × Na + glukosa/18 + ureum/6 atau BUN/2,8. Efektif = 2 × Na + glukosa/18. Gap = total terukur − total estimasi. Glukosa, ureum dan BUN dimasukkan dalam mg/dL.',
 clinical:'Ureum mengukur massa molekul urea utuh. BUN mengukur massa nitrogen dalam urea. Ureum dalam mg/dL kira-kira 2,14 × BUN dalam mg/dL. Ureum ikut menambah osmolalitas total, tetapi umumnya dikeluarkan dari tonisitas efektif. Rentang konvensional 275–295 mOsm/kg dapat berbeda dari rentang laboratorium.',
 safety:'Rumus estimasi tidak menggantikan osmolalitas terukur. Rumus tonisitas tidak memasukkan mannitol atau osmole eksogen lain; gunakan data dari waktu pengambilan yang sama.',
 run(d) {
  const eff=effective(d.na,d.glucose);
  const total=eff+(d.nitrogen===0?d.urea/6:d.bun/2.8);
  const rows=[out('Osmolalitas total terhitung',total,osmUnit),out('Interpretasi total',range(total)),
   out('Osmolalitas efektif terhitung',eff,osmUnit),out('Interpretasi tonisitas',tone(eff))];
  const warnings=[];
  if(d.measured) {
   rows.push(out('Osmolalitas total terukur',d.plasma,osmUnit),out('Interpretasi terukur',range(d.plasma)),
    out('Osmolal gap',d.plasma-total,osmUnit));
   if(Math.abs(d.plasma-total)>10)warnings.push('Selisih absolut >10 mOsm/kg. Tinjau metode, rentang gap laboratorium dan osmole yang tidak dihitung. Nilai gap saja tidak menentukan penyebab.');
   if(d.plasma+5<eff)warnings.push('Total terukur lebih rendah daripada estimasi efektif. Verifikasi satuan, metode dan kesesuaian sampel.');
  }
  rows.push(out('Kaitan dengan natrium',d.na<135
   ?'Na rendah. Gunakan hasil terukur, tonisitas dan konteks glukosa, ureum, mannitol serta metode ISE untuk menentukan cabang.'
   :d.na>145?'Na tinggi. Evaluasi tonisitas, status volume dan pemekatan urine. Tinjau hasil yang tidak konsisten.'
   :'Na berada pada rentang 135–145 mEq/L. Osmolalitas dapat berubah karena glukosa, ureum atau osmole lain.'));
  return {rows,warnings,meters:[['Total terhitung',total],['Efektif terhitung',eff],...(d.measured?[['Total terukur',d.plasma]]:[])]};
 }
};

const hypoContexts=[
 ['Kehilangan ekstrarenal, misalnya diare, muntah atau third spacing.','Telusuri kehilangan GI dan tanda perfusi. Pertimbangkan klorida urine pada muntah atau alkalosis.','Pulihkan volume sesuai status hemodinamik dan tangani sumber kehilangan. Pantau aquaresis setelah volume pulih.'],
 ['Kehilangan natrium renal, termasuk diuretik, cerebral salt wasting (CSWS) bila ada penyakit SSP, atau insufisiensi adrenal.','Telaah obat, fungsi adrenal, balance dan bukti hipovolemia. UNa tinggi saja tidak membuktikan CSWS.','Atasi penyebab dan pulihkan volume serta natrium bila terbukti berkurang. Ikuti protokol krisis adrenal bila dicurigai.'],
 ['Volume arteri efektif rendah yang belum dikenali atau asupan natrium rendah.','Nilai ulang perfusi, asupan solut dan pengaruh obat.','Sesuaikan terapi dengan etiologi dan status volume setelah dinilai ulang.'],
 ['Kemungkinan SIADH setelah menyingkirkan insufisiensi adrenal, hipotiroidisme berat, gangguan ginjal dan efek diuretik.','Tinjau obat, kortisol sesuai konteks, TSH/FT4 dan fungsi ginjal.','Atasi pemicu. Pertimbangkan pembatasan cairan bila SIADH stabil terkonfirmasi dan pantau Na.'],
 ['Gagal jantung, sirosis atau sindrom nefrotik dengan volume arteri efektif rendah.','Nilai kongesti, fungsi jantung/hati, albumin dan proteinuria sesuai konteks.','Tangani penyakit dasar serta keseimbangan cairan dan natrium sesuai status kongesti.'],
 ['Gangguan ginjal atau pengaruh diuretik.','Tinjau kreatinin, diuresis, waktu pemberian diuretik dan tanda kongesti.','Sesuaikan pengelolaan volume dengan fungsi ginjal dan kondisi klinis.'],
 ['Status volume belum jelas. UNa rendah mendukung volume arteri efektif rendah, sedangkan UNa tinggi dapat menyertai kehilangan renal, diuretik atau SIADH.','Ulangi penilaian klinis, balance, obat dan sampel serum/urine yang berdekatan.','Tentukan etiologi dan status volume sebelum memilih terapi pemeliharaan.']
];

export const hypoDiagnostic={
 id:'hypona-dx',title:'Algoritma diagnosis banding hiponatremia',short:'SIADH CSWS osmolalitas urine',diagnostic:true,
 emergency:{field:'severe',message:hypoUrgent},links:sodiumLinks.hypo,
 fields:[yes('severe','Gejala neurologis berat terkait dugaan hiponatremia'),na,
  pick('source','Sumber osmolalitas plasma',[[0,'Terukur'],[1,'Terhitung']]),plasma,glucose,{...uosm,when:hypotonicPath},{...una,when:urineSodiumPath},{...volume,when:urineSodiumPath},duration,
  yes('diuretic','Menggunakan diuretik'),yes('renal','Ada gangguan fungsi ginjal')],
 refs:['euroNa','hypona','koreanNa','stayCourse','osmPhys'],
 formula:'Na <135. Osmolalitas total <275 rendah, 275–295 normal, >295 tinggi. Tonisitas estimasi = 2 × Na + glukosa/18. Pada pola hipotonik, Uosm ≤100 bercabang sebelum UNa; bila Uosm >100, gunakan UNa ≤30 atau >30 dan status volume.',
 clinical:'Kumpulkan sampel plasma dan urine sedekat mungkin. Diagnosis akhir memerlukan korelasi klinis. Ureum dapat menaikkan osmolalitas total tanpa menaikkan tonisitas efektif.',
 safety:'Nilai gejala berat segera. Pada koreksi aktif, periksa Na serial dan aquaresis. Na ≤105, hipokalemia, malnutrisi, gangguan penggunaan alkohol dan penyakit hati lanjut meningkatkan risiko ODS.',
 run(d) {
  const eff=effective(d.na,d.glucose);
  const rows=[out('Na serum',d.na,'mEq/L'),
   out('Osmolalitas total '+(d.source===0?'terukur':'terhitung'),d.plasma,osmUnit),
   out('Klasifikasi osmolalitas total',range(d.plasma)),out('Tonisitas efektif terhitung',eff,osmUnit),
   out('Klasifikasi tonisitas estimasi',tone(eff)),out('Durasi',['Akut <48 jam','Kronis ≥48 jam','Belum diketahui'][d.duration])];
  const warnings=[];
  if(d.severe)warnings.push(hypoUrgent);
  if(d.na>=135)return {rows:[...rows,out('Klasifikasi','Na ≥135 mEq/L. Kriteria hiponatremia tidak terpenuhi.')],warnings};
  if(d.duration!==0||d.na<=105)warnings.push('Tinjau risiko ODS; gunakan batas koreksi konservatif sesuai protokol terutama bila kronis, durasi tidak diketahui, atau ada faktor risiko tinggi.');
  if(d.diuretic||d.renal)warnings.push('Diuretik dan gangguan ginjal membatasi interpretasi Uosm dan UNa. Pola urine perlu dikonfirmasi dengan konteks klinis.');
  if(d.plasma<eff-5) {
   warnings.push('Data tidak selaras: total plasma lebih rendah dari estimasi efektif. Verifikasi sampel, satuan dan metode sebelum memilih cabang.');
   return {rows:[...rows,out('Klasifikasi','Hiponatremia dengan data tidak selaras')],warnings,
    flow:steps(['Verifikasi','Ulangi Na, glukosa dan osmolalitas terukur pada sampel yang berdekatan. Tinjau metode Na.'])};
  }
  if(d.plasma>=275||eff>=275) {
   const interpretation=eff>295
    ?'Pola hipertonik. Tinjau hiperglikemia dan pemberian mannitol atau osmole efektif lain.'
    :eff>=275?'Tonisitas estimasi isotonik. Pertimbangkan pseudohiponatremia bila osmolalitas terukur normal dan Na diukur dengan indirect ISE.'
    :'Tonisitas estimasi rendah dengan total normal/tinggi. Ureum dapat menjelaskan selisih; mannitol atau osmole efektif lain tetap perlu disingkirkan.';
   return {rows:[...rows,out('Klasifikasi',interpretation)],warnings,
    flow:steps(['Konfirmasi tonisitas','Tinjau glukosa, ureum, mannitol, osmolal gap, lipid dan protein. Pertimbangkan direct ISE bila curiga pseudohiponatremia.'],
     ['Prinsip tatalaksana','Tangani hiperglikemia atau paparan osmole bila relevan. Konfirmasi bentuk hipotonik sejati sebelum memilih jalur koreksi natrium.'])};
  }
  const dilute=d.uosm<=100;
  const [diff,checks,care]=dilute
   ?['Polidipsia primer, asupan solut rendah atau kelebihan asupan air.','Telusuri asupan air, nutrisi/solut dan perubahan diuresis.','Atasi kelebihan asupan air dan penyebab. Bila asupan solut rendah, awasi koreksi cepat saat solut diberikan kembali.']
   :hypoContexts[d.volume===3?6:d.volume*2+Number(d.una>30)];
  if(d.source===1)warnings.push('Pola hipotonik masih bersifat estimasi. Konfirmasi osmolalitas terukur jika tersedia, terutama bila curiga osmole eksogen.');
  return {rows:[...rows,out('Klasifikasi',d.source===0?'Hiponatremia hipotonik':'Hiponatremia diduga hipotonik')],
   warnings,flow:steps(['Alasan interpretasi',dilute?'Uosm ≤100 mOsm/kg menunjukkan urine encer.':'Uosm >100 mOsm/kg; UNa '+(d.una<=30?'≤30':'>30')+' mEq/L. Status volume: '+volumeLabels[d.volume]+'.'],
   ['Diagnosis banding',diff],['Pemeriksaan lanjutan',checks],['Prinsip tatalaksana',care])};
 }
};

export const hyperDiagnostic={
 id:'hyperna-dx',title:'Algoritma diagnosis banding hipernatremia',short:'DI diuresis osmotik volume',diagnostic:true,links:sodiumLinks.hyper,
 fields:[na,plasma,glucose,adultWeight(),pick('period','Satuan urine output',[[0,'mL/jam'],[1,'mL/24 jam']]),
  {...n('hourly','Urine output','mL/jam',0,3000),when:d=>d.period===0},
  {...n('daily','Urine output','mL/24 jam',0,72000),when:d=>d.period===1},uosm,
  yes('hasUna','Natrium urine tersedia'),{...una,when:d=>d.hasUna===1},volume,duration,
  yes('pituitary','Riwayat operasi hipofisis'),yes('mannitol','Paparan mannitol'),yes('loading','Riwayat sodium loading')],
 defaults:{period:1,hasUna:0},refs:['hyperna','cranialDi','osmPhys'],
 formula:'Na >145. Tonisitas estimasi = 2 × Na + glukosa/18. Output harian = mL/jam ×24 atau volume 24 jam terukur; indeks = mL/24 jam ÷ BB. Sinyal poliuria: >3.000 mL/hari atau >50 mL/kg/hari. Rentang sekitar 40–50 mL/kg/hari perlu dinilai menurut tren.',
 clinical:'Interpretasikan volume dan Uosm bersama. Urine output singkat yang diekstrapolasi ke 24 jam dapat berbeda dari volume harian aktual.',
 safety:hyperUrgent,
 run(d) {
  const eff=effective(d.na,d.glucose);
  const daily=d.period===0?d.hourly*24:d.daily;
  const indexed=daily/d.kg;
  const poly=daily>3000||indexed>50;
  const rows=[out('Na serum',d.na,'mEq/L'),out('Osmolalitas plasma terukur',d.plasma,osmUnit),
   out('Tonisitas efektif terhitung',eff,osmUnit),out('Interpretasi tonisitas',tone(eff))];
  const warnings=[];
  if(d.na<=145)return {rows:[...rows,out('Klasifikasi','Na ≤145 mEq/L. Kriteria hipernatremia tidak terpenuhi.')],warnings};
  if(d.plasma<=295||d.plasma<eff-5) {
   warnings.push('Data tidak selaras. Periksa glukosa dan ulangi Na serta osmolalitas dengan sampel berdekatan. Pertimbangkan direct ISE bila curiga artefak.');
   return {rows:[...rows,out('Klasifikasi','Na tinggi; hipertonisitas perlu dikonfirmasi')],warnings};
  }
  const pattern=['Kehilangan air dan Na, dengan kehilangan air lebih besar.','Kehilangan air bebas lebih dominan.','Peningkatan natrium tubuh relatif terhadap air.','Status volume perlu dinilai ulang sebelum menetapkan mekanisme.'][d.volume];
  const ddavp='Jika central DI dicurigai, libatkan tim endokrin/ICU untuk evaluasi DDAVP dengan pemantauan ketat Na, diuresis dan Uosm. Peningkatan pemekatan urine mendukung respons; periksa risiko koreksi cepat.';
  let diff,checks,care;
  if(d.uosm<300&&poly) {
   diff='Poliuria dengan urine encer, curigai diabetes insipidus (DI) sentral atau nefrogenik.'+(d.pituitary?' Riwayat operasi hipofisis mendukung kecurigaan DI sentral.':'');
   checks='Pastikan diuresis serial dan telaah obat, termasuk lithium bila relevan, K, Ca, glukosa dan fungsi ginjal.';
   care=ddavp+' Pada DI nefrogenik, atasi pemicu obat, elektrolit dan gangguan ginjal sesuai penilaian.';
  } else if(d.uosm<300) {
   diff='Urine encer tanpa poliuria yang terdokumentasi. Verifikasi catatan urine, perfusi dan fungsi ginjal. Deplesi volume berat dapat menyamarkan poliuria pada DI.';
   checks='Ulangi diuresis dan Uosm setelah penilaian perfusi. '+(d.pituitary?'Riwayat hipofisis tetap memerlukan evaluasi DI.':'');
   care=hyperUrgent+' '+(d.pituitary?ddavp:'Tinjau penyebab setelah data terverifikasi.');
  } else if(d.uosm<=800) {
   diff='Partial DI, diuresis osmotik atau gangguan pemekatan urine karena gangguan ginjal.';
   checks='Hitung ekskresi osmole harian dari Uosm × volume urine dalam L/hari bila ada koleksi representatif. Periksa glukosuria, ureum, fungsi ginjal dan obat.';
   care='Tangani pemicu diuresis osmotik atau gangguan ginjal. '+ddavp;
  } else {
   diff=poly?'Urine pekat dengan poliuria. Evaluasi diuresis osmotik atau beban solut selain kehilangan ekstrarenal, asupan air rendah dan sodium loading.'
    :'Urine pekat. Pertimbangkan kehilangan gastrointestinal atau insensible, akses/asupan air yang rendah, dan sodium loading.';
   checks='Telaah diare/drain, demam, takipnea, kemampuan minum, cairan dan natrium yang diberikan.';
   care='Hentikan beban natrium berlebih bila ada, atasi sumber kehilangan dan rencanakan penggantian air sesuai status volume.';
  }
  if(d.mannitol||d.glucose>=200)warnings.push('Tinjau diuresis osmotik akibat mannitol dan/atau hiperglikemia sesuai data. Mannitol tidak tercakup dalam estimasi tonisitas.');
  if(d.loading)warnings.push('Riwayat sodium loading: audit NaCl hipertonik, bikarbonat atau sumber natrium lain dan nilai kongesti.');
  if(d.period===0)warnings.push('Volume harian adalah ekstrapolasi dari mL/jam. Konfirmasi dengan tren atau catatan 24 jam.');
  if(d.hasUna) {
   rows.push(out('Natrium urine',d.una,'mEq/L'));
   if(d.volume===0)checks+=' Pada hipovolemia, UNa <20 dapat mendukung retensi Na; diuretik, diuresis osmotik dan gangguan ginjal dapat mengaburkan pola.';
  }
  rows.push(out('Klasifikasi volume',volumeLabels[d.volume]),out('Urine per 24 jam',daily,'mL'),
   out('Urine per kg per hari',indexed,'mL/kg/hari'),out('Interpretasi urine',poly?'Poliuria':indexed>40?'Rentang sekitar 40–50 mL/kg/hari; nilai tren':'Poliuria belum terdokumentasi'),
   out('Uosm',d.uosm,osmUnit),out('Durasi',['Akut <48 jam','Kronis ≥48 jam','Belum diketahui'][d.duration]));
  return {rows,warnings,flow:steps(['Pola volume',pattern],['Diagnosis banding',diff],
   ['Pemeriksaan lanjutan',checks],['Prinsip tatalaksana',care+' Sesuaikan rencana koreksi dengan durasi, kehilangan berjalan dan Na serial.'])};
 }
};
export const sodiumDiagnostics=[hypoDiagnostic,hyperDiagnostic,osmolality];
