import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,fmt} from '../lib/model.mjs';
import {hyponatremia,hypoSerial} from '../lib/hyponatremia.mjs';
import {hypokalemia} from '../lib/hypokalemia.mjs';
import {drawSodiumChart} from '../lib/sodium-chart.mjs';
import {hyponatremiaGuide} from '../lib/hyponatremia-guide.mjs';

const initial={kg:60,profile:1,na:118,rise:6,fluid:0,risk:0,mode:0};
const sodium=(data={})=>validate(hyponatremia,{...initial,...data});
const potassium=(data={})=>validate(hypokalemia,{k:3,target:3.5,renal:0,convert:0,...data});
const get=(result,label)=>result.rows.find(row=>row.label===label)?.value;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);

test('Hiponatremia · kasus acuan dan tujuh titik prediksi',()=>{
 const result=sodium({profile:5,factor:'0,5'});
 assert.deepEqual(result.warnings,[]);
 near(get(result,'TBW'),30);
 near(get(result,'Na target 24 jam'),124);
 near(get(result,'Selisih natrium teoritis'),180);
 assert.equal(fmt(get(result,'Adrogué–Madias · ΔNa per liter pertama')),'12,74');
 assert.equal(fmt(get(result,'Volume infusat model 24 jam')),'462,72');
 assert.equal(fmt(get(result,'Estimasi laju infus')),'19,28');
 near(get(result,'Na prediksi jam ke-24'),124);
 near(get(result,'Rerata kenaikan prediksi'),.25);
 assert.deepEqual(result.projection.points.map(p=>p.hour),[0,2,4,6,12,18,24]);
 for(const {hour,na} of result.projection.points){
  const v=180/389*hour/24;
  near(na,(3540+513*v)/(30+v));
 }
});
test('Model Na memakai komposisi masing-masing cairan, termasuk K Ringer Laktat',()=>{
 for(const [i,c] of [[0,513],[1,154],[2,134]]){
  const result=sodium({fluid:i});
  near(result.projection.c,c);
  near(get(result,'Estimasi laju infus'),180*1000/(c-124)/24);
  near(result.projection.points.at(-1).na,124);
 }
});
test('Cairan tidak mencapai target jika C ≤ target, tetapi mode manual tetap tersedia',()=>{
 for(const rise of [4,5]){
  const data={na:130,rise,fluid:2};
  assert.deepEqual(sodium(data).projection.points,[]);
  assert.match(sodium(data).warnings.join(' '),/volume berhingga/);
  const result=sodium({...data,mode:1,rate:70});
  assert.ok(result.projection.points.at(-1).na<134);
 }
 assert.match(sodium({na:134.5,rise:1,fluid:2,mode:1,rate:10}).warnings.join(' '),/natrium turun/);
 assert.ok(sodium({mode:1,rate:0}).projection.points.every(p=>p.na===118));
});
test('Target dan simulasi dievaluasi secara independen pada ambang +6, +8 dan +10',()=>{
 assert.match(sodium({rise:6.01}).warnings.join(' '),/melampaui sasaran/);
 assert.doesNotMatch(sodium({rise:8}).warnings.join(' '),/melebihi 8/);
 assert.match(sodium({rise:8.01,risk:1}).warnings.join(' '),/Target kenaikan melebihi 8/);
 assert.match(sodium({mode:1,rate:40}).warnings.join(' '),/Kenaikan hasil simulasi melebihi 8/);
 assert.match(sodium({rise:11,mode:1,rate:0}).warnings.join(' '),/batas Eropa 10/);
 assert.match(sodium({na:105}).warnings.join(' '),/Risiko ODS tinggi/);
 for(const data of [{na:135},{na:134,rise:20},{kg:0},{mode:1,rate:''},{risk:9},{profile:5,factor:0}]){
  assert.throws(()=>sodium(data));
 }
});
test('Laju Na serial dan batas kumulatif 24/48 jam memakai data aktual',()=>{
 const result=validate(hypoSerial,{first:118,last:120,hours:4,risk:1,track:2,baseline:118,at24:127,at48:135});
 near(get(result,'Laju kenaikan aktual'),.5);
 near(get(result,'Kenaikan kumulatif 0–24 jam'),9);
 near(get(result,'Kenaikan 24–48 jam'),8);
 near(get(result,'Kenaikan kumulatif 0–48 jam'),17);
 assert.match(result.warnings.join(' '),/melampaui 16/);
 assert.match(result.warnings.join(' '),/hari pertama melebihi 8/);
 assert.doesNotMatch(result.warnings.join(' '),/hari kedua melebihi 8/);
 const ordinary=validate(hypoSerial,{first:118,last:136,hours:48,risk:0,track:2,baseline:118,at24:128,at48:136});
 assert.doesNotMatch(ordinary.warnings.join(' '),/melampaui 18/);
 const early=validate(hypoSerial,{first:118,last:127,hours:4,risk:0,track:0});
 assert.match(early.warnings.join(' '),/kurang dari 24 jam/);
 assert.throws(()=>validate(hypoSerial,{first:118,last:120,hours:0,risk:0,track:0}));
});
test('Hipokalemia · kasus 1 dan 2, estimasi tidak mengisi dosis atau volume otomatis',()=>{
 const result=potassium({k:'3,0',target:'3,5'});
 near(get(result,'Selisih kalium (ΔK)'),.5);
 near(get(result,'Estimasi empiris kumulatif · bukan dosis tunggal'),50);
 assert.equal(get(result,'Dosis yang dimasukkan klinisi'),undefined);
 assert.equal(get(result,'Volume konsentrat sebelum pengenceran'),undefined);
 near(get(potassium({convert:1,dose:20,stock:0}),'Volume konsentrat sebelum pengenceran'),10);
 near(get(potassium({convert:1,dose:'20,0',stock:2,manual:'2,0'}),'Volume konsentrat sebelum pengenceran'),10);
});
test('Hipokalemia · kasus 3 dan 4, batas derajat, AKI dan status belum dinilai',()=>{
 const severe=potassium({k:2.5,target:3});
 near(get(severe,'Selisih kalium (ΔK)'),.5);
 assert.match(get(severe,'Derajat hipokalemia'),/Berat/);
 assert.match(severe.warnings.join(' '),/Evaluasi segera/);
 for(const cutoff of [2.5,2.49]){
  assert.equal(get(potassium({k:cutoff,target:3}),'Estimasi empiris kumulatif · bukan dosis tunggal'),undefined);
 }
 assert.throws(()=>potassium({k:2.2,target:'18,5'}),/Periksa/);
 assert.throws(()=>potassium({k:3.5,target:4}));
 assert.throws(()=>potassium({target:3}));
 assert.throws(()=>potassium({convert:1,dose:20,stock:2,manual:0}));
 assert.equal(get(potassium({k:2.51}),'Derajat hipokalemia'),'Sedang');
 assert.equal(get(potassium({k:2.99}),'Derajat hipokalemia'),'Sedang');
 assert.equal(get(potassium({k:3.49}),'Derajat hipokalemia'),'Ringan');
 for(const renal of [1,2]){
  const result=potassium({renal,convert:1,dose:20,stock:0});
  assert.equal(get(result,'Estimasi empiris kumulatif · bukan dosis tunggal'),undefined);
  near(get(result,'Volume konsentrat sebelum pengenceran'),10);
  assert.ok(result.warnings.length);
 }
});
test('Grafik kenaikan memuat pita +4–6, garis +8, dan titik pembacaan interaktif',()=>{
 const output={},cursor={setAttribute(name,value){this[name]=value;}};
 const slider={value:'24',addEventListener(name,fn){this[name]=fn;}};
 const section={querySelector(s){return s==='input'?slider:s==='output'?output:cursor;}};
 const original=globalThis.document;
 globalThis.document={createElement:()=>section};
 try {
  drawSodiumChart({replaceChildren(){}},sodium().projection);
  assert.match(output.textContent,/Jam 24 · 124 mEq\/L/);
  slider.value='0';slider.input();
  assert.match(output.textContent,/Jam 0 · 118 mEq\/L/);
  assert.match(section.innerHTML,/Pita kenaikan 4–6/);
  assert.match(section.innerHTML,/chart-ceiling/);
  assert.match(section.innerHTML,/scope="row">0<\/th>/);
 } finally {globalThis.document=original;}
 const guide=hyponatremiaGuide();
 assert.match(guide,/100 mL IV dalam 10 menit/);
 assert.match(guide,/150 mL IV dalam 20 menit/);
 assert.match(guide,/DDAVP/);
});
