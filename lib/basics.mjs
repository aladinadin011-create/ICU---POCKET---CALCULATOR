import {number as n, pick, out, bb, adultWeight, height, sex, pbw, requireThat} from './model.mjs';
const gcsFields = [
  pick('e','Mata E',[[4,'4 · Spontan'],[3,'3 · Terhadap suara'],[2,'2 · Terhadap tekanan'],[1,'1 · Tidak ada'],[0,'NT · Tidak dapat dinilai']]),
  pick('v','Verbal V',[[5,'5 · Orientasi baik'],[4,'4 · Bingung'],[3,'3 · Kata-kata'],[2,'2 · Suara'],[1,'1 · Tidak ada'],[0,'NT · Tidak dapat dinilai']]),
  pick('m','Motorik M',[[6,'6 · Mengikuti perintah'],[5,'5 · Melokalisasi'],[4,'4 · Fleksi normal'],[3,'3 · Fleksi abnormal'],[2,'2 · Ekstensi'],[1,'1 · Tidak ada'],[0,'NT · Tidak dapat dinilai']])
];
export const cns = [
 {id:'cpp', title:'Cerebral perfusion pressure', short:'CPP', fields:[n('map','MAP','mmHg',1,300),n('icp','ICP','mmHg',-30,150)],
  formula:'CPP = MAP − ICP', refs:['btf'], clinical:'Pada TBI berat dewasa, BTF menyarankan CPP 60–70 mmHg. Pertimbangkan autoregulasi dan tren ICP.',
  safety:'Samakan referensi pengukuran tekanan sesuai protokol.', run:({map,icp})=>[out('CPP',map-icp,'mmHg')]},
 {id:'gcs', title:'Glasgow Coma Scale', short:'GCS', fields:gcsFields, formula:'GCS = E + V + M jika ketiganya dapat dinilai.',refs:['gcs'],
  clinical:'Dokumentasikan ketiga komponen dan trennya. Nilai setelah resusitasi awal sesuai konteks.',
  safety:'Catat intubasi, sedasi atau hambatan pemeriksaan. Komponen NT menghalangi total.',
  run:({e,v,m})=>[out('E / V / M',[e,v,m].map(x=>x||'NT').join(' / ')),out('GCS',e&&v&&m?e+v+m:'NT','',0)]}
];
const sbp=n('sbp','Tekanan sistolik','mmHg',1,350), dbp=n('dbp','Tekanan diastolik','mmHg',0,250);
const hr=n('hr','Frekuensi jantung','/menit',1,350), co=n('co','Cardiac output terukur','L/menit',.1,35);
export const cv = [
 {id:'map',title:'Mean arterial pressure',short:'MAP',fields:[sbp,dbp],formula:'MAP ≈ (SBP + 2 × DBP) / 3',refs:['map'],
  clinical:'Gunakan MAP terukur bila tersedia dan nilai bersama tanda perfusi.', safety:'Akurasi dapat berkurang pada takikardia atau perubahan bentuk gelombang arteri.',
  run:({sbp,dbp})=>{requireThat(sbp>=dbp,'Tekanan sistolik harus ≥ diastolik.');return [out('MAP estimasi',(sbp+2*dbp)/3,'mmHg')];}},
 {id:'co',title:'Cardiac output dan cardiac index',short:'CO / CI',fields:[hr,n('sv','Stroke volume','mL/denyut',1,300),adultWeight(),height()],
  formula:'CO = HR × SV / 1.000 · BSA Mosteller = √(TB cm × BB kg / 3.600) · CI = CO / BSA',refs:['hemo','bsa'],
  clinical:'CI menormalkan CO terhadap luas permukaan tubuh. Tinjau bersama perfusi dan metode pengukuran SV.',
  run:({hr,sv,kg,cm})=>{const co=hr*sv/1000;const bsa=Math.sqrt(kg*cm/3600);return [out('CO',co,'L/menit'),out('BSA',bsa,'m²'),out('CI',co/bsa,'L/menit/m²')];}},
 {id:'svr',title:'Systemic vascular resistance',short:'SVR',fields:[n('map','MAP terukur','mmHg',1,300),n('cvp','CVP','mmHg',-20,80),co],
  formula:'SVR = 80 × (MAP − CVP) / CO',refs:['hemo'],clinical:'SVR membantu mendeskripsikan profil hemodinamik bersama CO dan status perfusi.',
  run:({map,cvp,co})=>{requireThat(map>cvp,'Periksa MAP dan CVP. Rumus memerlukan MAP > CVP.');return [out('SVR',80*(map-cvp)/co,'dyn·s/cm⁵',0)];}},
 {id:'shock',title:'Shock index',fields:[hr,sbp],formula:'SI = HR / SBP',refs:['shock'],clinical:'Evaluasi tren serta tanda hipoperfusi. Aritmia, obat kronotropik dan usia memengaruhi hasil.',
  run:({hr,sbp})=>[out('Shock index',hr/sbp)]}
];
export const weights=[{id:'weights', title:'IBW, PBW, LBW dan BMI',short:'Berat badan',fields:[sex(),height(),adultWeight()],
 formula:'BMI = BB / TB² (m) · IBW Devine = konstanta + 2,3 × (inci − 60) · PBW ARDSNet = konstanta + 0,91 × (cm − 152,4) · LBW Janmahasatian = 9.270 × BB / (a + b × BMI). Konstanta laki-laki/perempuan 50/45,5. a,b = 6.680,216 / 8.780,244.',
 refs:['ards','lbw','devine'],clinical:'Gunakan PBW untuk menormalkan volume tidal dewasa. Pemilihan berat untuk dosis obat bergantung pada obat dan protokol.',
 safety:'IBW Devine di bawah 152,4 cm merupakan ekstrapolasi. Rumus dewasa.',
 run:({sex,cm,kg})=>{const bmi=kg/(cm/100)**2;return [out('IBW Devine',(sex?50:45.5)+2.3*(cm/2.54-60),'kg'),out('PBW ARDSNet',pbw(cm,sex),'kg'),out('LBW Janmahasatian',9270*kg/((sex?6680:8780)+(sex?216:244)*bmi),'kg'),out('BMI',bmi,'kg/m²')];}}];
export const gi=[
 {id:'nutrition',title:'Target kalori dan protein',fields:[adultWeight(),n('energy','Target energi yang dipilih','kcal/kg/hari',1,80),n('protein','Target protein yang dipilih','g/kg/hari',.1,5),n('other','Kalori sumber lain termasuk propofol','kcal/hari',0,5000)],
  formula:'Target = BB acuan × target per kg · Sisa energi = target − kalori sumber lain.',refs:['espen'],
  clinical:'Gunakan berat acuan sesuai penilaian gizi. Pertimbangkan kalorimetri indirek, fase penyakit dan progresi pemberian nutrisi.',
  safety:'Pantau toleransi, fosfat, K dan Mg pada risiko refeeding.',
  run:({kg,energy,protein,other})=>[out('Target energi',kg*energy,'kcal/hari'),out('Target protein',kg*protein,'g/hari'),out('Sisa energi atau kelebihan bila negatif',kg*energy-other,'kcal/hari')]},
 {id:'enteral',title:'Nutrisi enteral kontinu',fields:[n('energy','Energi enteral yang direncanakan','kcal/hari',0,8000),n('density','Densitas energi produk','kcal/mL',.1,5),n('protein','Protein pada label','g/100 mL',0,50),n('hours','Waktu pemberian efektif','jam/hari',1,24)],
  formula:'Volume = energi / densitas · Laju = volume / jam · Protein = volume × (g/100 mL) / 100.',refs:['espen'],
  clinical:'Bandingkan protein yang tersedia dengan target. Perhitungkan jeda, flush serta cairan lain.',
  safety:'Verifikasi produk, akses enteral dan toleransi sebelum pemberian.',
  run:({energy,density,protein,hours})=>{const volume=energy/density;return [out('Volume',volume,'mL/hari'),out('Laju enteral',volume/hours,'mL/jam'),out('Protein',volume*protein/100,'g/hari')];}}
];
export const hematology=[
 {id:'blood',title:'Estimated blood volume dan allowable blood loss',short:'EBV / ABL',fields:[bb('Berat acuan untuk EBV'),n('factor','Koefisien EBV sesuai populasi dan protokol','mL/kg',30,120),n('initial','Hematokrit awal','%',5,75),n('minimum','Hematokrit batas yang dipilih','%',5,75)],
  formula:'EBV = BB × koefisien · ABL = EBV × (Hct awal − Hct batas) / Hct awal.',refs:['blood'],
  clinical:'Pendekatan linear untuk perencanaan perioperatif. Pemilihan koefisien mempertimbangkan usia, komposisi tubuh dan kehamilan.',
  safety:'Pada perdarahan aktif, keputusan transfusi mengikuti perfusi, laju perdarahan, hasil serial dan protokol. Hct awal dapat tertinggal.',
  run:({kg,factor,initial,minimum})=>{requireThat(initial>=minimum,'Hct batas harus ≤ Hct awal.');const ebv=kg*factor;return [out('EBV',ebv,'mL',0),out('ABL estimasi',ebv*(initial-minimum)/initial,'mL',0)];}},
 {id:'prc',title:'Perkiraan Hb setelah transfusi PRC',fields:[n('hb','Hb sebelum transfusi','g/dL',1,25),n('units','Jumlah unit dalam simulasi','unit',0,20,undefined,true)],
  formula:'Hb estimasi ≈ Hb awal + 1 g/dL per unit PRC pada dewasa rata-rata tanpa perdarahan.',refs:['prc'],
  clinical:'Periksa Hb dan respons klinis setelah transfusi sesuai protokol. Ukuran pasien, volume produk dan perdarahan memengaruhi respons.',
  safety:'Simulasi untuk dewasa stabil. Gunakan protokol tersendiri pada anak atau perdarahan aktif.',
  run:({hb,units})=>[out('Hb estimasi',hb+units,'g/dL',1)]}
];
