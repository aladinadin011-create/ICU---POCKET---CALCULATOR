import {number as n, pick, out, adultWeight, requireThat, fmt} from './model.mjs';

export const fluids = [
  {name:'D5W', sodium:0, potassium:0},
  {name:'NaCl 0,45%', sodium:77, potassium:0},
  {name:'Ringer Laktat', sodium:130, potassium:4},
  {name:'NaCl 0,9%', sodium:154, potassium:0}
];
export const sampleHours = [2,4,6,12,18,24];

export function conservativeNotice(drop, label) {
  if (drop > 10 + 1e-9) return label+' melebihi 10 mEq/L/24 jam. Tinjau segera terhadap hasil serial dan protokol.';
  if (drop > 8 + 1e-9) return label+' melebihi batas konservatif 8 dan masih dalam kisaran 8–10 mEq/L/24 jam.';
  return '';
}

export function projectSodium({kg, factor, na, drop, fluid, mode, rate}) {
  const tbw=kg*factor;
  const goal=na-drop;
  requireThat(na>145,'Masukkan natrium awal >145 mEq/L untuk modul ini.');
  requireThat(goal>=140-1e-9,'Target 24 jam harus ≥140 mEq/L pada modul ini.');
  const {name,sodium,potassium}=fluids[fluid];
  const c=sodium+potassium;
  const reachable=goal-c>1e-9;
  const volume=reachable?tbw*drop/(goal-c):null;
  const autoRate=reachable?volume*1000/24:null;
  const simulationRate=mode===1?rate:autoRate;
  const modelAt=hour=>{
    const liters=simulationRate*hour/1000;
    return na+(c-na)*liters/(tbw+liters);
  };
  return {
    tbw, na, goal, drop, c, name, sodium, potassium,
    totalDeficit:tbw*(na-140)/140, dailyDeficit:tbw*drop/goal,
    adrogue:(c-na)/(tbw+1), volume, autoRate, simulationRate,
    points:simulationRate===null?[]:[0,...sampleHours].map(hour=>({hour,na:modelAt(hour)}))
  };
}

export const hypernatremia={
  id:'hyperna',title:'Hipernatremia · koreksi 24 jam',short:'Defisit air dan prediksi natrium',
  fields:[
    adultWeight(),
    pick('profile','Profil untuk estimasi faktor TBW',[
      [0,'Laki-laki dewasa · 0,60'],
      [1,'Perempuan dewasa / laki-laki lebih tua · 0,50'],
      [2,'Perempuan lebih tua · 0,45'],
      [3,'Laki-laki dengan deplesi air · 0,50'],
      [4,'Perempuan dengan deplesi air · 0,40'],
      [5,'Faktor TBW manual']
    ]),
    {...n('factor','Faktor TBW manual','L/kg',.25,.75),when:d=>d.profile===5},
    n('na','Natrium aktual','mEq/L',145.01,220),
    n('drop','Target penurunan natrium 24 jam','mEq/L',.1,30,8),
    pick('fluid','Cairan infus',fluids.map((f,i)=>[i,f.name])),
    pick('mode','Mode laju simulasi',[[0,'Otomatis · laju model'],[1,'Manual · laju yang dimasukkan']])
  ],
  defaults:{mode:0},
  refs:['hyperna','hypermonitor','hyperclinical','fluidLR','fluidNS','fluidD5W'],
  formula:'TBW = BB × faktor. Na target = Na awal − target penurunan. Defisit air bebas hingga Na 140 = TBW × (Na awal/140 − 1). Defisit air bebas 24 jam = TBW × (Na awal/Na target − 1). C = Na + K infusat. Adrogué–Madias untuk 1 L: ΔNa = (C − Na awal)/(TBW + 1). Volume infusat untuk mencapai target = TBW × (Na awal − Na target)/(Na target − C), bila C < Na target. Laju otomatis = volume × 1.000/24. Pada jam t, V = laju × t/1.000 dan Na(t) = (TBW × Na awal + C × V)/(TBW + V).',
  clinical:'Nilai durasi, gejala neurologis, tonisitas, status volume dan penyebab. Pada syok atau hipotensi, utamakan resusitasi sirkulasi sesuai protokol. Pada dewasa dengan hipernatremia kronis atau durasi tidak diketahui, 8–10 mEq/L/24 jam dipakai di sini sebagai rentang konservatif. Kondisi akut dan beban natrium dapat memerlukan strategi berbeda.',
  safety:'Estimasi model tertutup, bukan resep infus definitif. Kondisi klinis, asupan dan kehilangan air atau elektrolit dapat mengubah natrium aktual. Verifikasi komposisi cairan pada label setempat.',
  run(data) {
    const result=projectSodium({...data,factor:data.profile===5?data.factor:[.60,.50,.45,.50,.40][data.profile]});
    const {na,goal,c,sodium,potassium,totalDeficit,dailyDeficit,adrogue,volume,autoRate,simulationRate,points}=result;
    const rows=[
      out('TBW',result.tbw,'L',3),out('Na target 24 jam',goal,'mEq/L',2),
      out('Defisit air bebas total hingga Na 140',totalDeficit,'L',3),
      out('Defisit air bebas untuk target 24 jam',dailyDeficit,'L',3),
      out('Na + K cairan',c,'mEq/L',2),
      out('Komposisi cairan','Na '+fmt(sodium)+' + K '+fmt(potassium),'mEq/L'),
      out('Adrogué–Madias · ΔNa per 1 L',adrogue,'mEq/L',3),
      out('Volume infusat model 24 jam',volume??'Target tidak dapat dicapai',volume===null?'':'L',3),
      out('Estimasi rata-rata laju infus',autoRate??'Tidak tersedia',autoRate===null?'':'mL/jam',2),
      out('Laju yang dipakai dalam simulasi',simulationRate??'Tidak tersedia',simulationRate===null?'':'mL/jam',2)
    ];
    const warnings=[conservativeNotice(result.drop,'Target penurunan')];
    if(autoRate===null) warnings.push('Target tidak dapat dicapai pada volume berhingga: Na + K cairan ≥ Na target. Pilih cairan yang sesuai setelah penilaian klinis. Mode manual tetap dapat memperlihatkan arah perubahan.');
    if(points.length) {
      const end=points.at(-1).na;
      warnings.push(conservativeNotice(na-end,'Penurunan hasil simulasi'));
      if(end<goal-1e-8) warnings.push('Simulasi melampaui target penurunan yang dimasukkan.');
      if(end>goal+1e-8) warnings.push('Simulasi belum mencapai target dalam 24 jam.');
      if(end>na+1e-8) warnings.push('Pada laju ini, model memprediksi kenaikan natrium.');
      rows.push(out('Na prediksi 24 jam',end,'mEq/L',2));
    }
    return {rows,projection:result,warnings:warnings.filter(Boolean)};
  }
};
hypernatremia.fields.push({...n('rate','Laju simulasi manual','mL/jam',0,2000),when:d=>d.mode===1});

export const serialSodium={
  id:'na-serial',title:'Natrium serial · koreksi aktual',short:'Kecepatan koreksi aktual',
  fields:[n('first','Natrium pengukuran awal','mEq/L',90,220),n('last','Natrium pengukuran berikutnya','mEq/L',90,220),
    n('hours','Selang waktu pengambilan sampel','jam',.1,24)],
  refs:['hyperna','hypermonitor','hyperclinical'],
  formula:'ΔNa aktual = Na berikutnya − Na awal. Laju penurunan = (Na awal − Na berikutnya) / selang jam. Ekstrapolasi linear = laju penurunan × 24.',
  clinical:'Prioritaskan perubahan yang benar-benar terukur pada tiap interval dan perubahan kumulatif sejak awal 24 jam. Bandingkan dengan arah prediksi dan tinjau input serta output cairan.',
  safety:'Ekstrapolasi mengasumsikan laju tetap. Gunakan sampel serial untuk menilai koreksi aktual. Tanda negatif pada laju penurunan berarti natrium naik.',
  run({first,last,hours}) {
    const drop=first-last;
    const normalized=drop*24/hours;
    return {rows:[out('ΔNa aktual (akhir − awal)',last-first,'mEq/L',2),
      out('Laju penurunan aktual',drop/hours,'mEq/L/jam',3),
      out(hours===24?'Penurunan terukur dalam 24 jam':'Ekstrapolasi laju ke 24 jam',normalized,'mEq/L',2)],
      warnings:[conservativeNotice(normalized,hours===24?'Penurunan terukur':'Ekstrapolasi laju')].filter(Boolean)};
  }
};
