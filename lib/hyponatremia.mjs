import {number as n,pick,out,adultWeight,requireThat,fmt} from './model.mjs';
import {sampleHours,fluids as hyperFluids} from './hypernatremia.mjs';

const fluids=[{name:'NaCl 3%',sodium:513,potassium:0},hyperFluids[3],hyperFluids[2]];
const profiles=[['Laki-laki dewasa',.60],['Perempuan dewasa / laki-laki lebih tua',.50],
 ['Perempuan lebih tua',.45],['Laki-laki dengan deplesi air',.50],['Perempuan dengan deplesi air',.40]];
const risk=pick('risk','Risiko ODS',[[0,'Tidak ada faktor yang teridentifikasi'],[1,'Ada faktor risiko tinggi'],[2,'Belum dievaluasi']]);
const refs=['hypona','stayCourse','euroNa','naLimits','usNa','fluid3','fluidNS','fluidLR'];
const epsilon=1e-8;

function dailyWarnings(rise,label,risk) {
  const warnings=[];
  if(rise>6+epsilon)warnings.push(label+' melampaui sasaran konservatif 4–6 mEq/L/24 jam.');
  if(rise>8+epsilon)warnings.push(label+' melebihi 8 mEq/L/24 jam dan memicu peringatan risiko ODS'+
    (risk!==0?' pada status risiko tinggi atau belum dinilai.':'.'));
  if(rise>10+epsilon)warnings.push(label+' juga melebihi batas Eropa 10 mEq/L pada 24 jam pertama.');
  return warnings;
}
const riskNotice='Nilai Na awal ≤105 mEq/L, hipokalemia, gangguan penggunaan alkohol, malnutrisi, dan penyakit hati lanjut sebagai faktor risiko ODS.';
function riskCategory(selected,na) {
  return na<=105?1:selected;
}
export const hyponatremia={
 id:'hypona',title:'Hiponatremia · koreksi 24 jam',short:'Koreksi natrium dan simulasi NaCl 3%',
 fields:[
  adultWeight(),pick('profile','Profil untuk estimasi faktor TBW',[
   ...profiles.map(([label,factor],i)=>[i,label+' · '+fmt(factor,2)]),[5,'Faktor TBW manual']]),
  {...n('factor','Faktor TBW manual','L/kg',.25,.75),when:d=>d.profile===5},
  n('na','Natrium aktual','mEq/L',70,135),n('rise','Target kenaikan dalam 24 jam','mEq/L',.1,25,6),
  pick('fluid','Cairan simulasi',fluids.map((f,i)=>[i,f.name+' · Na + K '+(f.sodium+f.potassium)+' mEq/L'])),
  risk,pick('mode','Mode laju simulasi',[[0,'Otomatis · laju model'],[1,'Manual · laju yang dimasukkan']]),
  {...n('rate','Laju simulasi manual','mL/jam',0,2000),when:d=>d.mode===1}
 ],
 defaults:{mode:0},refs,
 formula:'TBW = BB × faktor. Na target = Na awal + target kenaikan. Selisih Na teoritis = TBW × (Na target − Na awal). C = Na + K infusat. Adrogué–Madias: ΔNa 1 L = (C − Na awal)/(TBW + 1). Volume infusat (L) = TBW × (Na target − Na awal)/(C − Na target) jika C > Na target. Laju = volume (mL)/24. Na(t) = (Na awal × TBW + C × V)/(TBW + V) dengan V = laju × waktu/1.000.',
 clinical:'Untuk simulasi hiponatremia hipotonik dewasa. Gunakan acuan konservatif +4 sampai +6 mEq/L dalam 24 jam, selaraskan sasaran dengan konteks dan risiko ODS. '+riskNotice,
 safety:'Simulasi bukan resep infus definitif. Model tidak memasukkan aquaresis, asupan, kehilangan berjalan, atau koreksi K. Tinjau kelayakan volume infusat terhadap status volume dan risiko overload. Pada kejang, koma, atau gejala neurologis berat yang terkait hiponatremia, gunakan protokol bolus kegawatdaruratan dan pemantauan intensif.',
 run(d) {
  const {kg,na,rise,fluid,mode,rate}=d;
  const goal=na+rise;
  requireThat(na<135,'Masukkan Na aktual <135 mEq/L.');
  requireThat(goal<=145,'Na target harus ≤145 mEq/L.');
  const tbw=kg*(d.profile===5?d.factor:profiles[d.profile][1]);
  const {sodium,potassium}=fluids[fluid];
  const c=sodium+potassium;
  const volume=c-goal>epsilon?tbw*rise/(c-goal):null;
  const auto=volume===null?null:volume*1000/24;
  const simulationRate=mode===1?rate:auto;
  const at=hour=>{
   const liters=simulationRate*hour/1000;
   return na+(c-na)*liters/(tbw+liters);
  };
  const points=simulationRate===null?[]:[0,...sampleHours].map(hour=>({hour,na:at(hour)}));
  const effectiveRisk=riskCategory(d.risk,na);
  const rows=[out('TBW',tbw,'L',3),out('Na target 24 jam',goal,'mEq/L'),
   out('Selisih natrium teoritis',tbw*rise,'mEq'),out('Na + K cairan',c,'mEq/L'),
   out('Adrogué–Madias · ΔNa per liter pertama',(c-na)/(tbw+1),'mEq/L'),
   out('Volume infusat model 24 jam',volume===null?'Target tidak dapat dicapai':volume*1000,volume===null?'':'mL',2),
   out('Estimasi laju infus',auto??'Tidak tersedia',auto===null?'':'mL/jam',2),
   out('Laju simulasi',simulationRate??'Tidak tersedia',simulationRate===null?'':'mL/jam',2)];
  const warnings=dailyWarnings(rise,'Target kenaikan',effectiveRisk);
  if(effectiveRisk===1)warnings.push('Risiko ODS tinggi. Batas acuan +8 mEq/L dalam setiap 24 jam; sasaran +4–6. '+riskNotice);
  if(effectiveRisk===2)warnings.push('Skrining faktor risiko ODS sebelum menafsirkan laju simulasi.');
  if(volume===null)warnings.push('Target tidak tercapai pada volume berhingga karena Na + K infusat ≤ Na target. Mode manual dapat menunjukkan arah perubahan jika cairan tetap disimulasikan.');

  if(points.length) {
   const end=points.at(-1).na;
   const increase=end-na;
   rows.push(out('Na prediksi jam ke-24',end,'mEq/L'),out('Kenaikan prediksi 24 jam',increase,'mEq/L'),
    out('Rerata kenaikan prediksi',increase/24,'mEq/L/jam',3));
   warnings.push(...dailyWarnings(increase,'Kenaikan hasil simulasi',effectiveRisk));
   if(increase<rise-epsilon)warnings.push('Simulasi belum mencapai target kenaikan yang dimasukkan.');
   if(increase>rise+epsilon)warnings.push('Simulasi melampaui target kenaikan yang dimasukkan.');
   if(increase<-epsilon)warnings.push('Model memprediksi natrium turun dengan cairan dan laju ini.');
  }
  return {rows,warnings,projection:{na,goal,tbw,c,simulationRate,points,direction:'up'}};
 }
};
const serum=(key,label)=>n(key,label,'mEq/L',70,220);
export const hypoSerial={
 id:'hypona-serial',title:'Hiponatremia · laju aktual dan koreksi kumulatif',short:'Na serial 24 dan 48 jam, ODS',
 fields:[serum('first','Na awal interval serial'),serum('last','Na akhir interval serial'),n('hours','Selang waktu interval serial','jam',.1,48),
  risk,pick('track','Evaluasi kumulatif sejak awal koreksi',[[0,'Data waktu tetap belum tersedia'],[1,'Data awal dan 24 jam tersedia'],[2,'Data awal, 24 dan 48 jam tersedia']]),
  {...serum('baseline','Na pada awal koreksi (jam 0)'),when:d=>d.track>0},
  {...serum('at24','Na aktual pada jam ke-24'),when:d=>d.track>0},
  {...serum('at48','Na aktual pada jam ke-48'),when:d=>d.track===2}],
 defaults:{track:0},refs:['hypona','stayCourse','euroNa'],
 formula:'Kenaikan interval = Na akhir − Na awal. Laju aktual = kenaikan interval / jam. Untuk data kumulatif: hari pertama = Na24 − Na0; hari kedua = Na48 − Na24; total 48 jam = Na48 − Na0.',
 clinical:'Acuan konservatif +4–6 mEq/L/24 jam. Aplikasi memberi sinyal ODS pada >8. Panduan Eropa membatasi +10 pada 24 jam pertama dan +8 pada tiap 24 jam berikutnya. Panel AS/Irlandia membatasi +8 dalam setiap 24 jam pada risiko tinggi dan +18 dalam 48 jam pada risiko biasa.',
 safety:'Gunakan waktu pengambilan aktual. Sampel jam 0, 24 dan 48 tidak menangkap puncak antar sampel atau semua jendela 24 jam bergulir; nilai seluruh tren serial. +16 per 48 jam adalah pemeriksaan tambahan dari dua batas +8/hari, bukan ambang resmi pengganti.',
 run(d) {
  const {first,last,hours,track,baseline,at24,at48}=d;
  const category=riskCategory(d.risk,Math.min(first,last,baseline??Infinity));
  const rise=last-first;
  const rows=[out('Kenaikan aktual pada interval',rise,'mEq/L'),out('Laju kenaikan aktual',rise/hours,'mEq/L/jam',3)];
  const warnings=[];
  if(hours===24)warnings.push(...dailyWarnings(rise,'Kenaikan terukur pada interval 24 jam',category));
  if(hours<24&&rise>8)warnings.push('Kenaikan >8 mEq/L sudah terukur dalam waktu kurang dari 24 jam. Tinjau potensi overcorrection segera.');
  if(hours===48&&rise>(category===0?18:16))warnings.push('Kenaikan pada interval 48 jam melewati batas pemeriksaan untuk profil risiko ini.');
  if(track>0) {
   rows.push(out('Kenaikan kumulatif 0–24 jam',at24-baseline,'mEq/L'));
   warnings.push(...dailyWarnings(at24-baseline,'Kenaikan hari pertama',category));
  }
  if(track===2) {
   const second=at48-at24;
   const total=at48-baseline;
   const cap=category===0?18:16;
   rows.push(out('Kenaikan 24–48 jam',second,'mEq/L'),out('Kenaikan kumulatif 0–48 jam',total,'mEq/L'),
    out('Batas pemeriksaan 48 jam',cap,'mEq/L'));
   warnings.push(...dailyWarnings(second,'Kenaikan hari kedua',category));
   if(total>cap)warnings.push('Koreksi kumulatif 48 jam melampaui '+cap+' mEq/L.');
  }
  return {rows,warnings};
 }
};
