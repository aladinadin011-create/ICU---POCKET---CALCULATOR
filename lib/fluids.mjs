import {sodiumDiagnostics} from './sodium-diagnostics.mjs';
import {hyponatremia,hypoSerial} from './hyponatremia.mjs';
import {hypernatremia, serialSodium} from './hypernatremia.mjs';
import {number as n, pick, out, bb, adultWeight, requireThat} from './model.mjs';
const na=n('na','Natrium serum saat ini','mmol/L',90,220);

const tbw=n('factor','Fraksi total body water yang dipilih','L/kg',.25,.75);
const hours=n('hours','Durasi pengukuran','jam',.1,168);
const sodiumSafety='Gunakan nilai serial dan protokol sesuai gejala, durasi dan risiko. Estimasi tidak mencakup kehilangan atau asupan berjalan.';
export const gu=[
 ...sodiumDiagnostics,
 hypernatremia, serialSodium,
 hyponatremia, hypoSerial,
 {id:'adrogue',title:'Prediksi perubahan Na · Adrogué–Madias',fields:[adultWeight(),tbw,na,n('fluidNa','Na infusat','mmol/L',0,1500),n('fluidK','K infusat','mmol/L',0,250)],
  formula:'ΔNa untuk 1 L = (Na infusat + K infusat − Na serum) / (TBW + 1).',refs:['hyperna','hypona'],
  clinical:'Model tertutup untuk membandingkan tonisitas infusat. Fungsi ginjal dan urine yang berubah dapat menyebabkan deviasi besar.',
  safety:sodiumSafety+' Model memakai satu liter sebagai pembanding matematis.',
  run:({kg,factor,na,fluidNa,fluidK})=>[out('TBW',kg*factor,'L'),out('ΔNa simulasi per 1 L',(fluidNa+fluidK-na)/(kg*factor+1),'mmol/L')]},
 {id:'iwl',title:'Insensible water loss',short:'IWL',fields:[adultWeight(),hours,n('factor','Koefisien yang dipilih','mL/kg/jam',0,3)],
  formula:'IWL estimasi = BB × jam × koefisien.',refs:['iwl'],
  clinical:'Koefisien ditentukan sesuai praktik lokal. Demam, takipnea, humidifikasi, luka dan lingkungan memengaruhi estimasi.',
  safety:'Dokumentasikan IWL sebagai estimasi terpisah dari keluaran terukur.',
  run:({kg,hours,factor})=>[out('IWL estimasi',kg*hours*factor,'mL')]},
 {id:'urine',title:'Urine output',fields:[bb(),hours,n('urine','Volume urine','mL',0,40000)],formula:'UO = volume urine / (BB × jam).',refs:['kdigo'],
  clinical:'Pada dewasa, UO <0,5 mL/kg/jam selama sedikitnya 6 jam memenuhi kriteria urine output awal KDIGO untuk AKI. Cek tren, kreatinin dan pengukuran.',
  run:({kg,hours,urine})=>[out('Urine output',urine/(kg*hours),'mL/kg/jam',3)]},
 {id:'balance',title:'Balance cairan',fields:[hours,n('input','Seluruh cairan masuk','mL',0,100000),n('urine','Urine','mL',0,100000),n('other','Keluaran terukur lain (drain, GI, ultrafiltrasi neto)','mL',0,100000),n('iwl','IWL yang ingin disimulasikan','mL',0,50000)],
  formula:'Balance terukur = masuk − urine − keluaran lain · Balance estimasi = balance terukur − IWL.',
  refs:['iwl','kdigo'],clinical:'Balance positif berarti input interval melebihi output. Tinjau berat harian, edema, perfusi, kebutuhan oksigen dan indikasi terapi.',
  safety:'Gunakan interval yang sama. Hindari menghitung keluaran dua kali.',
  run:({hours,input,urine,other,iwl})=>[out('Balance terukur',input-urine-other,'mL'),out('Balance dengan IWL',input-urine-other-iwl,'mL'),out('Laju balance terukur',(input-urine-other)/hours,'mL/jam')]}
];
