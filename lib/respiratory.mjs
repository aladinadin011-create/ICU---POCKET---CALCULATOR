import {number as n, pick, out, adultWeight, height, sex, pf, pbw, requireThat, fmt} from './model.mjs';
const ph=n('ph','pH arteri','',6.5,8);
const co2=n('co2','PaCO₂','mmHg',5,200);
const hco=n('hco','HCO₃⁻','mmol/L',1,80);
const na=n('na','Na','mmol/L',80,220);
const cl=n('cl','Cl','mmol/L',50,180);
const albumin=n('alb','Albumin','g/dL',.1,7);
const baseline=n('base','AG normal acuan laboratorium','mmol/L',4,20,12);
const pa=n('pa','PaO₂','mmHg',10,850);
const fio=n('fio','FiO₂','%',21,100);
const pb=n('pb','Tekanan barometrik','mmHg',350,850,760);
const rq=n('rq','Respiratory quotient','',.6,1.3,.8);
const agFormula='AG = Na − Cl − HCO₃⁻ · AGc = AG + 2,5 × (4 − albumin) · Δ ratio = (AGc − AG acuan) / (24 − HCO₃⁻).';
const winterFormula='PaCO₂ ekspektasi = 1,5 × HCO₃⁻ + 8 ± 2 mmHg.';
const aaFormula='PAO₂ ≈ FiO₂ fraksi × (PB − 47) − PaCO₂/RQ · A–a = PAO₂ − PaO₂.';
function gaps({na,cl,hco,alb,base}) {
  const ag=na-cl-hco;
  const corrected=ag+2.5*(4-alb);
  const ratio=corrected>base && hco<24 ? (corrected-base)/(24-hco) : 'Khusus AGc meningkat dan HCO₃⁻ <24';
  const note=typeof ratio==='number'
    ? ratio<.8?'Pertimbangkan komponen asidosis metabolik non-gap':ratio>2?'Pertimbangkan alkalosis metabolik atau asidosis respiratorik kronis':'Pola dapat sesuai dengan asidosis metabolik gap tinggi'
    : 'Interpretasikan terhadap AG acuan dan status asam-basa.';
  return [out('Anion gap',ag,'mmol/L'),out('AG terkoreksi albumin',corrected,'mmol/L'),out('Delta ratio',ratio),out('Pola delta ratio',note)];
}
function winter({hco,co2}) {
  const target=1.5*hco+8;
  return [out('PaCO₂ ekspektasi',fmt(target-2)+'–'+fmt(target+2),'mmHg'),
    out('Komponen respiratorik',co2>target+2?'Asidosis respiratorik tambahan':co2<target-2?'Alkalosis respiratorik tambahan':'Kompatibel dengan kompensasi Winter')];
}
export function aa({pa,fio,pb,rq,co2}) {
  const alveolar=fio/100*(pb-47)-co2/rq;
  return [out('PAO₂ estimasi',alveolar,'mmHg'),out('Gradien A–a',alveolar-pa,'mmHg'),
    ...(alveolar<pa?[out('Periksa hasil','Gradien negatif. Cek waktu sampel, FiO₂, PB, RQ dan asumsi rumus.')]:[])];
}
function acidBase({ph,co2,hco,tempo}) {
  const entries=[];
  const state=ph<7.35?'Asidemia':ph>7.45?'Alkalemia':'pH dalam rentang 7,35–7,45';
  const estimatedPh=6.1+Math.log10(hco/(.03*co2));
  entries.push(out('Status pH',state));
  if (Math.abs(ph-estimatedPh)>.07)
    return [...entries,out('Konsistensi AGD','Periksa pH, PaCO₂ dan HCO₃⁻ dari sampel yang sama sebelum interpretasi.' )];
  if ((ph<7.4 && hco<24) || (hco<22 && co2>45)) {
    entries.push(out('Pola','Komponen asidosis metabolik'),...winter({hco,co2}));
  } else if (ph>7.4 && hco>26) {
    const expected=40+.7*(hco-24);
    entries.push(out('Pola','Komponen alkalosis metabolik'),out('PaCO₂ ekspektasi',fmt(expected-2)+'–'+fmt(expected+2),'mmHg'),
      out('Komponen respiratorik',co2>expected+2?'Pertimbangkan asidosis respiratorik tambahan':co2<expected-2?'Pertimbangkan alkalosis respiratorik tambahan':'Kompatibel dengan kompensasi estimasi'));
  } else if (co2>45 || co2<35) {
    const high=co2>45;
    const delta=(co2-40)/10;
    entries.push(out('Pola',high?'Komponen asidosis respiratorik':'Komponen alkalosis respiratorik'));
    const range=(low,high)=>[24+delta*low,24+delta*high].sort((a,b)=>a-b).map(x=>fmt(x)).join('–');
    if (tempo!==2) entries.push(out('HCO₃⁻ ekspektasi akut',range(1,2),'mmol/L'));
    if (tempo!==1) entries.push(out('HCO₃⁻ ekspektasi kronis',range(high?3:4,high?4:5),'mmol/L'));
  } else {
    entries.push(out('Pola','Tinjau ketiga nilai dan anion gap untuk gangguan ringan atau campuran.'));
  }
  return entries;
}
export const respiratory=[
 {id:'abg',title:'Analisis gas darah terintegrasi',short:'AGD',fields:[ph,co2,hco,pick('tempo','Durasi gangguan respiratorik',[[0,'Belum diketahui'],[1,'Akut'],[2,'Kronis']]),na,cl,albumin,baseline,pa,fio,pb,rq],
  formula:'pH estimasi = 6,1 + log₁₀(HCO₃⁻ / (0,03 × PaCO₂)). '+winterFormula+' Alkalosis metabolik: 40 + 0,7 × (HCO₃⁻ − 24) ± 2. '+agFormula+' P/F = PaO₂ / FiO₂ fraksi. '+aaFormula,
  refs:['abg','aa','ards'],clinical:'Gunakan sampel arteri dan elektrolit pada waktu yang berdekatan. Tinjau laktat, fungsi ginjal, ventilasi dan konteks klinis.',
  safety:'Interpretasi bersifat heuristik. pH normal masih dapat menyertai gangguan campuran. P/F dan A–a dipengaruhi FiO₂, dukungan napas dan ketinggian.',
  run:d=>[...acidBase(d),...gaps(d),out('Horowitz P/F',pf(d.pa,d.fio),'mmHg'),...aa(d)]},
 {id:'winter',title:'Kompensasi Winter',fields:[hco,co2],formula:winterFormula,refs:['abg'],
  clinical:'Gunakan saat asidosis metabolik sudah diidentifikasi.',run:winter},
 {id:'anion',title:'Anion gap dan delta ratio',fields:[na,cl,hco,albumin,baseline],formula:agFormula,refs:['abg','delta'],
  clinical:'Gunakan AG acuan laboratorium yang tidak memasukkan K. Interpretasi delta ratio bersifat pendekatan.',
  run:gaps},
 {id:'meylon',title:'Estimasi bikarbonat (Meylon)',fields:[adultWeight(),n('be','Base excess arteri','mmol/L',-40,-.1),n('fraction','Fraksi koreksi yang dipilih','',.01,1),n('conc','Kadar NaHCO₃ pada label','mEq/mL',.05,2)],
  formula:'Estimasi = 0,3 × BB × (−BE) × fraksi · Volume produk = estimasi / kadar. NaHCO₃ 8,4% = 1 mEq/mL.',
  refs:['bicarb','bicarbGuideline'],clinical:'Koefisien 0,3 adalah pendekatan V1.0 yang disepakati. Ruang distribusi dan respons aktual bervariasi.',
  safety:'Simulasi, hanya untuk base excess negatif. Tentukan indikasi menurut etiologi dan protokol. Periksa label aktual, ventilasi, natrium, K, Ca terionisasi dan AGD serial. Hasil adalah volume produk, sebelum pengenceran.',
  run:({kg,be,fraction,conc})=>{const mEq=.3*kg*(-be)*fraction;return [out('Estimasi NaHCO₃',mEq,'mEq'),out('Volume produk',mEq/conc,'mL')];}},
 {id:'pf',title:'Horowitz index (PaO₂/FiO₂)',fields:[pa,fio],formula:'P/F = PaO₂ / (FiO₂ % / 100)',refs:['ards'],
  clinical:'Nilai bersama PEEP, dukungan respirasi, infiltrat, onset dan etiologi sebelum mengklasifikasikan ARDS.',
  run:({pa,fio})=>[out('P/F',pf(pa,fio),'mmHg')]},
 {id:'aa',title:'Gradien A–a oksigen',fields:[pa,co2,fio,pb,rq],formula:aaFormula,refs:['aa'],
  clinical:'Gradien meningkat dapat terjadi pada gangguan V/Q, shunt atau difusi. Rumus gas alveolar yang disederhanakan makin terbatas pada FiO₂ tinggi.',
  run:aa},
 {id:'vent',title:'Ventilasi mekanik dan volume tidal',fields:[height(),sex(),n('vt','Tidal volume ekspirasi','mL',1,2000),n('rr','Frekuensi napas total','/menit',1,100),n('vd','Dead space estimasi','mL',0,1500),n('plat','Pplat saat inspiratory hold','cmH₂O',0,100),n('peep','PEEP total','cmH₂O',0,50)],
  formula:'V̇E = VT × RR / 1.000 · V̇A = (VT − VD) × RR / 1.000 · ΔP = Pplat − PEEP total · Crs = VT / ΔP.',
  refs:['ards','driving'],clinical:'Bandingkan VT aktual dengan PBW. Tampilan 4–8 mL/kg PBW memberi konteks ventilasi protektif pada ARDS dewasa.',
  safety:'Pplat/PEEP total harus terukur dengan manuver yang valid dan tanpa usaha pasien yang mengganggu.',
  run:({cm,sex,vt,rr,vd,plat,peep})=>{requireThat(vt>vd,'Dead space harus < VT.');requireThat(plat>peep,'Pplat harus > PEEP total.');const w=pbw(cm,sex);return [
    out('PBW',w,'kg'),out('VT aktual/PBW',vt/w,'mL/kg'),out('VT pada 6 mL/kg',6*w,'mL',0),
    out('VT pada 4–8 mL/kg',fmt(4*w,0)+'–'+fmt(8*w,0),'mL'),out('Ventilasi menit',vt*rr/1000,'L/menit'),
    out('Ventilasi alveolar estimasi',(vt-vd)*rr/1000,'L/menit'),out('Driving pressure',plat-peep,'cmH₂O'),out('Compliance statik',vt/(plat-peep),'mL/cmH₂O')];}},
 {id:'rsbi',title:'Rapid shallow breathing index',short:'RSBI',fields:[n('rr','Frekuensi napas spontan','/menit',1,100),n('vt','VT spontan','mL',1,2000)],
  formula:'RSBI = RR / VT dalam liter',refs:['rsbi'],clinical:'Interpretasikan bersama kondisi saat pengukuran dan hasil SBT.',
  safety:'Pedoman AARC menyarankan penentuan kesiapan SBT dapat dilakukan tanpa RSBI.',
  run:({rr,vt})=>[out('RSBI',rr/(vt/1000),'napas/menit/L')]}
];
