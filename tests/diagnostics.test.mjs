import test from 'node:test';
import assert from 'node:assert/strict';
import {fmt,validate} from '../lib/model.mjs';
import {cards} from '../lib/catalog.mjs';
import {sodiumDiagnostics,osmolality,hypoDiagnostic,hyperDiagnostic} from '../lib/sodium-diagnostics.mjs';

const sodiumLow={severe:0,na:121,source:0,plasma:260,glucose:100,uosm:450,una:60,volume:1,duration:2,diuretic:0,renal:0};
const sodiumHigh={na:156,plasma:320,glucose:100,kg:60,period:1,daily:4000,uosm:150,hasUna:0,volume:1,duration:2,pituitary:0,mannitol:0,loading:0};
const hypo=(changes={})=>validate(hypoDiagnostic,{...sodiumLow,...changes});
const hyper=(changes={})=>validate(hyperDiagnostic,{...sodiumHigh,...changes});
const row=(result,label)=>result.rows.find(r=>r.label===label)?.value;
const all=result=>JSON.stringify(result);
const osm=(changes={})=>validate(osmolality,{na:118,glucose:100,nitrogen:0,urea:30,measured:0,...changes});

test('Osmolalitas · kasus 246,56 dan 241,56; BUN, gap bertanda dan opsional',()=>{
 const result=osm();
 assert.equal(fmt(row(result,'Osmolalitas total terhitung')),'246,56');
 assert.equal(fmt(row(result,'Osmolalitas efektif terhitung')),'241,56');
 assert.equal(row(result,'Interpretasi total'),'Rendah');
 assert.equal(row(result,'Interpretasi tonisitas'),'Hipotonik');
 assert.equal(row(result,'Osmolal gap'),undefined);
 const bun=osm({nitrogen:1,bun:'14,0',measured:1,plasma:250});
 assert.equal(fmt(row(bun,'Osmolal gap')),'3,44');
 assert.equal(bun.meters.length,3);
 assert.ok(row(osm({measured:1,plasma:240}),'Osmolal gap')<0);
 assert.match(all(osm({measured:1,plasma:210})),/Verifikasi/);
});
test('Osmolalitas · batas inklusif 275, 295 dan nilai di kedua sisi',()=>{
 for(const [na,glucose,label,tone] of [[135,89.82,'Rendah','Hipotonik'],[135,90,'Normal','Isotonik'],[145,90,'Normal','Isotonik'],[145,90.18,'Tinggi','Hipertonik']]){
  const result=osm({na,glucose,urea:0});
  assert.equal(row(result,'Interpretasi total'),label);
  assert.equal(row(result,'Interpretasi tonisitas'),tone);
 }
});
test('Hiponatremia · kasus SIADH dan CSWS beserta eksklusi',()=>{
 assert.match(all(hypo()),/Kemungkinan SIADH.*insufisiensi adrenal.*hipotiroidisme/);
 assert.match(all(hypo({na:125,plasma:265,uosm:500,una:100,volume:0})),/kehilangan natrium renal.*CSWS/i);
});
test('Hiponatremia · semua cabang volume dan batas Uosm/UNa',()=>{
 for(const [volume,una,pattern] of [[0,30,/Kehilangan ekstrarenal/],[0,30.01,/kehilangan natrium renal/i],[1,30,/Asupan natrium rendah/i],[1,31,/SIADH/],[2,30,/Gagal jantung/],[2,31,/Gangguan ginjal/],[3,60,/Status volume belum jelas/]]){
  assert.match(all(hypo({volume,una,uosm:100.01})),pattern);
 }
 assert.match(all(hypo({uosm:100,una:'',volume:''})),/Polidipsia primer/);
 assert.match(all(hypo({diuretic:1,renal:1})),/membatasi interpretasi/);
});
test('Hiponatremia · sumber, total berbeda dari tonisitas, data konflik, emergensi dan ODS',()=>{
 assert.match(all(hypo({source:1})),/diduga hipotonik/);
 assert.match(all(hypo({plasma:275})),/Ureum dapat menjelaskan/);
 assert.equal(row(hypo({plasma:295}),'Klasifikasi osmolalitas total'),'Normal');
 assert.match(all(hypo({na:134,glucose:180,plasma:285})),/pseudohiponatremia/);
 assert.match(all(hypo({glucose:1200,plasma:320})),/Pola hipertonik/);
 assert.match(all(hypo({plasma:210})),/tidak selaras/);
 assert.match(all(hypo({severe:1,na:135})),/protokol emergensi segera/);
 assert.equal(hypoDiagnostic.emergency.field,'severe');
 assert.match(all(hypo({na:105,plasma:235,duration:0})),/risiko ODS/);
});
test('Hipernatremia · kasus 4 L, input per jam, koreksi aktual dan konteks hipofisis',()=>{
 assert.match(all(hyper()),/Poliuria dengan urine encer, curigai diabetes insipidus/);
 const hourly=hyper({period:0,hourly:167,pituitary:1,hasUna:1,una:15,volume:0});
 assert.equal(row(hourly,'Urine per 24 jam'),4008);
 assert.match(all(hourly),/DDAVP/);
 assert.match(all(hourly),/operasi hipofisis/);
 assert.match(all(hourly),/ekstrapolasi/);
});
test('Hipernatremia · batas Na, Uosm, poliuria dan volume',()=>{
 assert.match(all(hyper({na:145})),/Kriteria hipernatremia tidak terpenuhi/);
 assert.match(all(hyper({plasma:290})),/tidak selaras/);
 assert.match(all(hyper({plasma:310})),/tidak selaras/);
 assert.match(all(hyper({daily:3000})),/tanpa poliuria/);
 assert.match(all(hyper({daily:3000.01})),/curigai diabetes insipidus/);
 assert.match(all(hyper({kg:40,daily:2000.01})),/curigai diabetes insipidus/);
 for(const uosm of [300,800])assert.match(all(hyper({uosm})),/Partial DI/);
 assert.match(all(hyper({uosm:800.01,daily:1000,volume:2,loading:1})),/kehilangan gastrointestinal/);
 assert.match(all(hyper({uosm:500,volume:3,mannitol:1})),/Status volume perlu dinilai ulang/);
 assert.match(all(hyper({uosm:500,volume:3,mannitol:1})),/mannitol/);
});
test('Input kosong, invalid dan semua link diagnostik terdaftar',()=>{
 assert.throws(()=>hypo({na:''}),/Lengkapi/);
 assert.throws(()=>hypo({una:-1}),/Periksa/);
 assert.throws(()=>hyper({daily:-1}),/Periksa/);
 assert.throws(()=>hyper({hasUna:1}),/Lengkapi/);
 assert.throws(()=>osm({measured:1}),/Lengkapi/);
 assert.throws(()=>osm({nitrogen:1,bun:'14mg'}),/Periksa/);
 for(const card of sodiumDiagnostics)for(const [id] of card.links??[])assert.ok(cards.some(c=>c.id===id));
});
