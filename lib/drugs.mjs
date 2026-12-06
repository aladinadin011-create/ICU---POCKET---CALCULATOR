import {number as n, pick, bb, out, requireThat} from './model.mjs';
const dose=n('dose','Dosis sesuai order','',0,100000);
const mass=pick('mass','Satuan jumlah obat dalam sediaan',[[0,'mg'],[1,'mcg'],[2,'unit'],[3,'mEq']]);
const amount=n('amount','Jumlah total obat','',.0001,1000000);
const vol=n('vol','Volume akhir','mL',.01,10000);
const units=['mg','mcg','unit','mEq'];
const modes=['mcg/kg/menit','mg/kg/jam','mcg/menit','mg/jam','unit/kg/jam','unit/jam','mEq/jam','mcg/kg/jam','mg/kg/menit','unit/menit'];
const perKg=[true,true,false,false,true,false,false,true,true,false];
const perMinute=[true,false,true,false,false,false,false,false,true,true];
const doseMass=[1,0,1,0,2,2,3,1,0,2];
const doseUnit=pick('mode','Satuan dosis pada order',modes.map((x,i)=>[i,x]));
const infusionWeight={...bb('Berat dosis sesuai order'),when:d=>perKg[d.mode]};
const safety='Verifikasi obat, satuan, jenis berat, konsentrasi akhir, akses dan batas laju protokol. Lakukan pemeriksaan independen untuk obat high-alert sesuai kebijakan RS.';
function concentration(d) {
  const required=doseMass[d.mode];
  requireThat(d.mass===required||(d.mass<=1&&required<=1),'Dimensi satuan konsentrasi dan dosis harus cocok.');
  const conversion=d.mass===required?1:d.mass===0?1000:.001;
  return d.amount*conversion/d.vol;
}
const timeFactor=d=>perMinute[d.mode]?60:1;
const weightFactor=d=>perKg[d.mode]?d.kg:1;
export const drugs=[
 {id:'bolus',title:'Konversi dosis berbasis berat',fields:[bb('Berat dosis sesuai order'),pick('unit','Satuan dosis per kg',units.map((x,i)=>[i,x+'/kg'])),dose,n('conc','Konsentrasi akhir dalam satuan massa/aktivitas yang sama per mL','',.000001,1000000)],
  formula:'Dosis total = dosis/kg × BB · Volume = dosis total / konsentrasi.',clinical:'Masukkan konsentrasi dalam satuan yang sama dengan dosis (mg, mcg, unit atau mEq per mL).',safety,refs:['ismp'],
  run:({kg,unit,dose,conc})=>[out('Dosis total',kg*dose,units[unit],4),out('Volume',kg*dose/conc,'mL',4)]},
 {id:'dilute',title:'Pengenceran · C₁V₁ = C₂V₂',fields:[pick('unit','Satuan konsentrasi untuk stok dan target',[[0,'mg/mL'],[1,'mcg/mL'],[2,'% b/v'],[3,'unit/mL'],[4,'mEq/mL']]),n('stock','Konsentrasi stok','',.000001,1000000),n('target','Konsentrasi target','',.000001,1000000),vol],
  formula:'V stok = C target × volume akhir / C stok · V pelarut = volume akhir − V stok.',refs:['ismp'],
  clinical:'Gunakan satuan identik untuk kedua konsentrasi. Untuk persen b/v, 1% = 10 mg/mL.',
  safety:'Verifikasi kompatibilitas, pelarut, volume akhir aktual, stabilitas dan protokol farmasi.',
  run:({stock,target,vol})=>{requireThat(stock>=target,'Konsentrasi target harus ≤ stok.');const v=target*vol/stock;return [out('Volume stok',v,'mL',4),out('Volume pelarut',vol-v,'mL',4)];}},
 {id:'pump',title:'Syringe pump · dosis ke laju',fields:[doseUnit,infusionWeight,dose,mass,amount,vol],
  formula:'mL/jam = dosis × BB bila per kg × 60 bila per menit / konsentrasi dalam satuan dosis per mL.',refs:['ismp'],
  clinical:'Gunakan volume akhir, termasuk volume obat. Pembulatan akhir mengikuti resolusi pompa dan protokol.',safety,
  run:d=>{const c=concentration(d);const hourly=d.dose*weightFactor(d)*timeFactor(d);return [out('Konsentrasi akhir',c,units[doseMass[d.mode]]+'/mL',5),out('Dosis per jam',hourly,units[doseMass[d.mode]]+'/jam',5),out('Laju pompa',hourly/c,'mL/jam',4)];}},
 {id:'reverse',title:'Syringe pump · laju ke dosis',fields:[doseUnit,infusionWeight,n('rate','Laju pompa','mL/jam',0,10000),mass,amount,vol],
  formula:'Dosis = laju × konsentrasi / (BB bila per kg) / (60 bila per menit).',refs:['ismp'],
  clinical:'Berguna saat membaca infus yang sedang berjalan atau memeriksa kembali konversi order.',safety,
  run:d=>[out('Dosis terhitung',d.rate*concentration(d)/weightFactor(d)/timeFactor(d),modes[d.mode],5)]}
];
