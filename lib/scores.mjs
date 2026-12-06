import {number as n, pick, yes, out, pf} from './model.mjs';
const band=(value,bounds)=>bounds.find(([lower])=>value>=lower)?.[1]??0;
const sum=values=>values.reduce((a,b)=>a+b,0);
const resp=n('rr','Frekuensi napas','/menit',0,100,undefined,true);
const sbp=n('sbp','Tekanan sistolik','mmHg',0,350,undefined,true);
const gcs=n('gcs','GCS yang dapat dinilai','poin',3,15,undefined,true);
const fio=n('fio','FiO₂','%',21,100);
const pa=n('pa','PaO₂','mmHg',1,850);
const cr=n('cr','Kreatinin serum','mg/dL',.01,40);
const map=n('map','MAP terukur','mmHg',0,300);
function scoreRows(name, labels, points) {
  return [out(name,sum(points),'poin',0),...labels.map((label,i)=>out(label,points[i],'poin',0))];
}
export function sofaPoints(d) {
  const ratio=pf(d.pa,d.fio);
  const resp=ratio<100&&d.support?4:ratio<200&&d.support?3:ratio<300?2:ratio<400?1:0;
  const platelets=d.plt<20?4:d.plt<50?3:d.plt<100?2:d.plt<150?1:0;
  const liver=band(d.bili,[[12,4],[6,3],[2,2],[1.2,1]]);
  const pressor=Math.max(d.epi,d.norepi);
  const cv=pressor>.1||d.dopa>15?4:pressor>0||d.dopa>5?3:d.dopa>0||d.dobu?2:d.map<70?1:0;
  const cns=band(d.gcs,[[15,0],[13,1],[10,2],[6,3],[3,4]]);
  const cr=band(d.cr,[[5,4],[3.5,3],[2,2],[1.2,1]]);
  const uo=d.hasUo?(d.uo<200?4:d.uo<500?3:0):0;
  return [resp,platelets,liver,cv,cns,Math.max(cr,uo)];
}
export function newsPoints(d) {
  const rr=band(d.rr,[[25,3],[21,2],[12,0],[9,1],[0,3]]);
  const spo=d.scale===1?band(d.spo,[[96,0],[94,1],[92,2],[0,3]])
    :band(d.spo,[[97,d.o2?3:0],[95,d.o2?2:0],[93,d.o2?1:0],[88,0],[86,1],[84,2],[0,3]]);
  const pressure=band(d.sbp,[[220,3],[111,0],[101,1],[91,2],[0,3]]);
  const pulse=band(d.hr,[[131,3],[111,2],[91,1],[51,0],[41,1],[0,3]]);
  const temp=band(d.temp,[[39.1,2],[38.1,1],[36.1,0],[35.1,1],[0,3]]);
  return [rr,spo,d.o2?2:0,pressure,pulse,d.cvpu?3:0,temp];
}
export function apachePoints(d) {
  const temp=band(d.temp,[[41,4],[39,3],[38.5,1],[36,0],[34,1],[32,2],[30,3],[0,4]]);
  const map=band(d.map,[[160,4],[130,3],[110,2],[70,0],[50,2],[0,4]]);
  const hr=band(d.hr,[[180,4],[140,3],[110,2],[70,0],[55,2],[40,3],[0,4]]);
  const rr=band(d.rr,[[50,4],[35,3],[25,1],[12,0],[10,1],[6,2],[0,4]]);
  const ox=d.fio>=50?band(d.aa,[[500,4],[350,3],[200,2]]):d.pa>70?0:d.pa>=61?1:d.pa>=55?3:4;
  const acid=d.abg?band(d.ph,[[7.7,4],[7.6,3],[7.5,1],[7.33,0],[7.25,2],[7.15,3],[0,4]])
    :band(d.hco,[[52,4],[41,3],[32,1],[22,0],[18,2],[15,3],[0,4]]);
  const na=band(d.na,[[180,4],[160,3],[155,2],[150,1],[130,0],[120,2],[111,3],[0,4]]);
  const k=band(d.k,[[7,4],[6,3],[5.5,1],[3.5,0],[3,1],[2.5,2],[0,4]]);
  const cr=band(d.cr,[[3.5,4],[2,3],[1.5,2],[.6,0],[0,2]])*(d.arf?2:1);
  const hct=band(d.hct,[[60,4],[50,2],[46,1],[30,0],[20,2],[0,4]]);
  const wbc=band(d.wbc,[[40,4],[20,2],[15,1],[3,0],[1,2],[0,4]]);
  const age=band(d.age,[[75,6],[65,5],[55,3],[45,2],[0,0]]);
  return [temp,map,hr,rr,ox,acid,na,k,cr,hct,wbc,15-d.gcs,age,d.chronic];
}
export const scores=[
 {id:'qsofa',title:'Quick SOFA',short:'qSOFA',fields:[resp,sbp,yes('mental','Perubahan kesadaran akut')],
  formula:'Masing-masing 1 poin untuk RR ≥22, SBP ≤100 dan perubahan kesadaran.',refs:['sepsis'],
  clinical:'Pada dugaan infeksi, ≥2 menandai risiko luaran buruk dan mendukung evaluasi lebih lanjut.',
  safety:'Gunakan bersama penilaian klinis. Skor rendah tidak menyingkirkan sepsis.',
  run:({rr,sbp,mental})=>scoreRows('qSOFA',['Respirasi','Tekanan sistolik','Kesadaran'],[+(rr>=22),+(sbp<=100),mental])},
 {id:'sofa',title:'Sequential Organ Failure Assessment',short:'SOFA klasik',fields:[pa,fio,yes('support','Dukungan respirasi untuk SOFA'),n('plt','Trombosit','×10³/µL',0,2000),n('bili','Bilirubin total','mg/dL',0,100),map,
  n('dopa','Dopamin ≥1 jam (0 bila tidak)','mcg/kg/menit',0,100),yes('dobu','Dobutamin ≥1 jam'),
  n('epi','Epinefrin ≥1 jam (0 bila tidak)','mcg/kg/menit',0,25),n('norepi','Norepinefrin ≥1 jam (0 bila tidak)','mcg/kg/menit',0,25),
  gcs,cr,yes('hasUo','Urine 24 jam tersedia'),{...n('uo','Volume urine 24 jam','mL',0,30000),when:d=>d.hasUo===1}],
  formula:'Jumlah enam subs skor (0–4). Skor ginjal memakai nilai terburuk dari kreatinin dan urine 24 jam; konvensi titik batas ≥5,0 mg/dL untuk 4 poin.',
  refs:['sepsis','sofa2'],clinical:'Gunakan nilai terburuk setiap organ pada periode yang sama sesuai protokol. Sepsis-3 memakai kenaikan akut ≥2 poin pada dugaan infeksi. Ini implementasi SOFA klasik Sepsis-3.',
  safety:'Sedasi memengaruhi GCS. Jika urine 24 jam belum tersedia, skor ginjal sementara memakai kreatinin dan dapat terestimasi rendah.',
  run:d=>[...scoreRows(d.hasUo?'SOFA klasik':'SOFA klasik sementara',['Respirasi','Koagulasi','Hati','Kardiovaskular','CNS','Ginjal'],sofaPoints(d)),
   ...(d.hasUo?[]:[out('Komponen urine','Belum dinilai')])]},
 {id:'apache',title:'APACHE II',fields:[n('age','Usia','tahun',18,130,undefined,true),n('temp','Suhu inti','°C',20,46),map,n('hr','Frekuensi jantung','/menit',0,350),resp,fio,
  {...pa,when:d=>d.fio<50},{...n('aa','Gradien A–a yang diukur/dihitung','mmHg',-150,850),when:d=>d.fio>=50},
  yes('abg','pH arteri tersedia'),{...n('ph','pH arteri','',6.4,8),when:d=>d.abg===1},
  {...n('hco','Bikarbonat vena','mmol/L',1,80),when:d=>d.abg===0},
  n('na','Natrium serum','mmol/L',80,220),n('k','Kalium serum','mmol/L',1,15),cr,yes('arf','Gagal ginjal akut'),
  n('hct','Hematokrit','%',1,80),n('wbc','Leukosit','×10³/µL',0,350),gcs,
  pick('chronic','Status kesehatan kronis sebelum masuk',[[0,'Tanpa kriteria insufisiensi organ berat / imunokompromais'],[2,'Memenuhi kriteria · pascaoperasi elektif'],[5,'Memenuhi kriteria · nonoperatif / pascaoperasi emergensi']])],
  formula:'12 skor fisiologi + usia + kesehatan kronis. GCS: 15 − GCS. Kreatinin: poin ×2 pada gagal ginjal akut. Oksigenasi: A–a untuk FiO₂ ≥50%, PaO₂ untuk FiO₂ <50%. HCO₃⁻ vena menggantikan pH jika pH arteri tidak tersedia.',
  refs:['apache','knaus'],clinical:'Pilih nilai fisiologis yang menghasilkan poin terburuk dalam 24 jam pertama ICU. Total 0–71.',
  safety:'Gunakan definisi APACHE II untuk insufisiensi organ kronis, imunokompromais, dan penilaian GCS. Jangan gunakan skor untuk estimasi mortalitas individual tanpa model dan kalibrasi yang sesuai.',
  run:d=>scoreRows('APACHE II',['Suhu','MAP','Nadi','Respirasi','Oksigenasi','Asam-basa','Na','K','Kreatinin','Hematokrit','Leukosit','GCS','Usia','Kesehatan kronis'],apachePoints(d))},
 {id:'news2',title:'National Early Warning Score 2',short:'NEWS2',fields:[resp,n('spo','Saturasi SpO₂','%',0,100,undefined,true),
  pick('scale','Skala SpO₂',[[1,'Skala 1 · standar'],[2,'Skala 2 · indikasi terdokumentasi']]),yes('o2','Oksigen tambahan'),sbp,
  n('hr','Nadi','/menit',0,350,undefined,true),yes('cvpu','Kebingungan baru atau respons hanya terhadap suara, nyeri, atau tidak berespons'),
  n('temp','Suhu dalam satu desimal','°C',20,46)],
  formula:'Jumlah poin RR, SpO₂, O₂ tambahan, tekanan sistolik, nadi, kesadaran dan suhu.',refs:['news'],
  clinical:'Ikuti jalur eskalasi lokal. RCP menandai total ≥7 sebagai risiko tinggi, 5–6 sebagai risiko sedang, atau satu parameter 3 sebagai pemicu tersendiri.',
  safety:'Skala 2 hanya sesuai keputusan klinisi pada gagal napas hiperkapnik terkonfirmasi dengan target 88–92%. Pakai observasi pada waktu yang sama.',
  run:d=>{const points=newsPoints({...d,temp:Math.round(d.temp*10)/10});
    return [...scoreRows('NEWS2',['Respirasi','SpO₂','Oksigen tambahan','Tekanan sistolik','Nadi','Kesadaran','Suhu'],points),
      out('Kategori pemicu',sum(points)>=7?'Tinggi':sum(points)>=5?'Sedang':points.includes(3)?'Satu parameter 3':sum(points)>0?'Rendah':'Total 0')];}}
];
