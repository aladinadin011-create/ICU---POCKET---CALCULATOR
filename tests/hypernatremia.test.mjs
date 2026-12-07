import test from 'node:test';
import assert from 'node:assert/strict';
import {validate} from '../lib/model.mjs';
import {hypernatremia,serialSodium,projectSodium,sampleHours} from '../lib/hypernatremia.mjs';
import {drawSodiumChart} from '../lib/sodium-chart.mjs';
const input={kg:60,profile:1,na:160,drop:8,fluid:0,mode:0};
const calc=data=>validate(hypernatremia,{...input,...data});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);

test('D5W · kasus acuan BB 60 kg, faktor 0,50, Na 160 turun 8',()=>{
 const {projection:p,warnings}=calc();
 near(p.tbw,30);near(p.goal,152);near(p.totalDeficit,30*20/140);
 near(p.dailyDeficit,30*8/152);near(p.autoRate,240/152*1000/24);
 near(p.simulationRate,p.autoRate);near(p.points.at(-1).na,152);
 near(p.adrogue,-160/31);
 assert.deepEqual(p.points.slice(1).map(pt=>pt.hour),[2,4,6,12,18,24]);
 for(const pt of p.points)near(pt.na,160*30/(30+240/152*pt.hour/24));
 assert.deepEqual(warnings,[]);
});
test('Faktor profil dan input manual menerima koma desimal',()=>{
 for(const [profile,expected] of [[0,36],[1,30],[2,27],[3,30],[4,24],[5,33]]){
  near(calc({profile,factor:'0,55'}).projection.tbw,expected);
 }
 assert.throws(()=>calc({profile:5,factor:''}),/Lengkapi/);
});
test('NaCl 0,45% dan Ringer Laktat memakai jumlah Na + K',()=>{
 for(const [fluid,c] of [[1,77],[2,134]]){
  const {projection:p}=calc({fluid});
  near(p.adrogue,(c-160)/31);near(p.volume,240/(152-c));near(p.points.at(-1).na,152);
 }
});
test('NaCl 0,9% jika target di bawah, sama dengan, atau di atas Na cairan',()=>{
 for(const drop of [8,6]){
  const {projection:p,warnings}=calc({fluid:3,drop});
  assert.equal(p.autoRate,null);assert.deepEqual(p.points,[]);
  assert.match(warnings.join(' '),/volume berhingga/);
 }
 const {projection:p}=calc({fluid:3,drop:5});
 near(p.autoRate,6250);near(p.points.at(-1).na,155);
});
test('Laju manual tetap berfungsi untuk target yang mustahil dan Na yang meningkat',()=>{
 const {projection:p,warnings}=calc({na:150,fluid:3,mode:1,rate:100});
 assert.equal(p.autoRate,null);near(p.simulationRate,100);
 near(p.points.at(-1).na,150+4*2.4/32.4);
 assert.match(warnings.join(' '),/kenaikan natrium/);
});
test('Peringatan target dan prediksi dinilai secara independen',()=>{
 assert.match(calc({drop:9}).warnings.join(' '),/melebihi batas konservatif 8/);
 assert.match(calc({drop:11,mode:1,rate:0}).warnings.join(' '),/Target penurunan melebihi 10/);
 assert.match(calc({mode:1,rate:150}).warnings.join(' '),/Penurunan hasil simulasi melebihi 10/);
 assert.match(calc({mode:1,rate:150}).warnings.join(' '),/melampaui target/);
 const zero=calc({mode:1,rate:0});
 assert.ok(zero.projection.points.every(p=>p.na===160));
 assert.match(zero.warnings.join(' '),/belum mencapai/);
});
test('Input tidak valid ditolak dan target Na 140 diterima',()=>{
 for(const values of [{na:145},{drop:0},{kg:0},{fluid:9},{mode:1,rate:-1},{na:146,drop:7}]){
  assert.throws(()=>calc(values));
 }
 near(calc({drop:20}).projection.goal,140);
 assert.throws(()=>calc({mode:1,rate:''}),/Lengkapi/);
});
test('Natrium serial: laju, kenaikan, batas 24 jam dan ekstrapolasi',()=>{
 const serial=data=>validate(serialSodium,data);
 assert.deepEqual(serial({first:160,last:158,hours:6}).rows.map(row=>row.value),[-2,1/3,8]);
 assert.deepEqual(serial({first:160,last:162,hours:6}).rows.map(row=>row.value),[2,-1/3,-8]);
 assert.match(serial({first:160,last:149,hours:24}).warnings[0],/Penurunan terukur melebihi 10/);
 assert.throws(()=>serial({first:160,last:158,hours:0}));
});
test('Grafik merespons pemilih waktu dan menampilkan semua interval',()=>{
 const output={},cursor={setAttribute(name,value){this[name]=value;}};
 const slider={value:'24',addEventListener(name,fn){this[name]=fn;}};
 const section={querySelector(s){return s==='input'?slider:s==='output'?output:cursor;}};
 const previous=globalThis.document;
 globalThis.document={createElement:()=>section};
 try {
   drawSodiumChart({replaceChildren(node){assert.equal(node,section);}},calc().projection);
   assert.match(output.textContent,/Jam 24 · 152 mEq\/L/);
   slider.value='0';slider.input();
   assert.match(output.textContent,/Jam 0 · 160 mEq\/L/);
   assert.equal(cursor.cx,48);
   assert.match(section.innerHTML,/chart-target/);
   assert.match(section.innerHTML,/chart-band/);
   for(const h of sampleHours)assert.match(section.innerHTML,new RegExp('scope="row">'+h+'</th>'));
 } finally {globalThis.document=previous;}
});
