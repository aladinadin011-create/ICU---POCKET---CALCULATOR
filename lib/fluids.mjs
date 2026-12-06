import {number as n, pick, out, bb, adultWeight, requireThat} from './model.mjs';
const na=n('na','Natrium serum saat ini','mmol/L',90,220);
const targetNa=n('target','Natrium target simulasi','mmol/L',100,190);
const tbw=n('factor','Fraksi total body water yang dipilih','L/kg',.25,.75);
const hours=n('hours','Durasi pengukuran','jam',.1,168);
const sodiumSafety='Gunakan nilai serial dan protokol sesuai gejala, durasi dan risiko. Estimasi tidak mencakup kehilangan atau asupan berjalan.';
export const gu=[
 {id:'hyperna',title:'Hipernatremia · defisit air bebas',fields:[adultWeight(),tbw,na,targetNa],
  formula:'TBW = BB × fraksi · Defisit air = TBW × (Na saat ini / Na target − 1).',refs:['hyperna'],
  clinical:'Pilih fraksi TBW berdasarkan komposisi tubuh dan status hidrasi. Evaluasi kehilangan berjalan, volume sirkulasi dan kemungkinan diabetes insipidus.',
  safety:sodiumSafety+' Hasil adalah defisit estimasi untuk target yang dimasukkan, bukan laju infus.',
  run:({kg,factor,na,target})=>{requireThat(na>145&&target<na,'Masukkan Na >145 dan target di bawah Na saat ini.');return [out('TBW',kg*factor,'L'),out('Defisit air bebas',kg*factor*(na/target-1),'L')];}},
 {id:'hypona',title:'Hiponatremia · selisih natrium teoretis',fields:[adultWeight(),tbw,na,targetNa],formula:'Selisih teoretis = TBW × (Na target − Na saat ini).',refs:['hypona'],
  clinical:'Tentukan tonisitas, gejala, durasi dan etiologi. Waspadai kenaikan cepat saat diuresis air, terutama pada risiko demielinisasi osmotik.',
  safety:sodiumSafety+' Selisih teoretis bukan jumlah natrium yang harus diberikan. Koreksi K turut memengaruhi Na.',
  run:({kg,factor,na,target})=>{requireThat(na<135&&target>na,'Masukkan Na <135 dan target di atas Na saat ini.');return [out('TBW',kg*factor,'L'),out('Selisih teoretis',kg*factor*(target-na),'mmol')];}},
 {id:'adrogue',title:'Prediksi perubahan Na · Adrogué–Madias',fields:[adultWeight(),tbw,na,n('fluidNa','Na infusat','mmol/L',0,1500),n('fluidK','K infusat','mmol/L',0,250)],
  formula:'ΔNa untuk 1 L = (Na infusat + K infusat − Na serum) / (TBW + 1).',refs:['hyperna','hypona'],
  clinical:'Model tertutup untuk membandingkan tonisitas infusat. Fungsi ginjal dan urine yang berubah dapat menyebabkan deviasi besar.',
  safety:sodiumSafety+' Model memakai satu liter sebagai pembanding matematis.',
  run:({kg,factor,na,fluidNa,fluidK})=>[out('TBW',kg*factor,'L'),out('ΔNa simulasi per 1 L',(fluidNa+fluidK-na)/(kg*factor+1),'mmol/L')]},
 {id:'k',title:'Hipokalemia · perkiraan defisit dan konversi infus',fields:[n('k','Kalium serum','mmol/L',1,3.49),n('delta','Selisih terhadap acuan K untuk estimasi defisit','mmol/L',.1,2.5),n('amount','KCl total dalam volume akhir sesuai order','mEq',.1,400),n('vol','Volume akhir','mL',1,3000),n('rate','Laju pompa sesuai order','mL/jam',0,1000)],
  formula:'Heuristik deplesi = ΔK × 200–400 mEq · Kadar = mEq/volume akhir · Kiriman K = kadar × laju pompa.',refs:['hypok','kcl','ismp'],
  clinical:'Perkiraan deplesi sangat kasar dan tidak berlaku pada redistribusi murni. Evaluasi EKG, Mg, diuresis, fungsi ginjal serta K serial.',
  safety:'Defisit total bukan dosis pengganti. KCl konsentrat harus diencerkan dan tidak boleh diberikan IV push. Verifikasi akses, kadar, laju dan monitoring dengan protokol RS.',
  run:({k,delta,amount,vol,rate})=>{requireThat(k+delta<=4.5,'Acuan K untuk estimasi harus ≤4,5 mmol/L.');return [
    out('Defisit kasar batas bawah',delta*200,'mEq'),out('Defisit kasar batas atas',delta*400,'mEq'),
    out('Kadar akhir',amount/vol*1000,'mEq/L'),out('Kiriman K dari order',amount/vol*rate,'mEq/jam')];}},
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
