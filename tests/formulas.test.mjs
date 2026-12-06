import test from 'node:test';
import assert from 'node:assert/strict';
import {cards,modules} from '../lib/catalog.mjs';
import {fmt,validate} from '../lib/model.mjs';
import {references} from '../lib/references.mjs';
import {apachePoints,newsPoints,sofaPoints} from '../lib/scores.mjs';
const run=(id,data)=>validate(cards.find(c=>c.id===id),data).map(row=>row.value);
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' vs '+expected);
const abg={ph:7.29,co2:26,hco:12,tempo:0,na:140,cl:106,alb:2,base:12,pa:80,fio:40,pb:760,rq:.8};
const sofa={pa:100,fio:25,support:0,plt:150,bili:1.1,map:70,dopa:0,dobu:0,epi:0,norepi:0,gcs:15,cr:1.1,hasUo:1,uo:900};
const apache={age:44,temp:37,map:90,hr:80,rr:16,fio:21,pa:71,abg:1,ph:7.4,na:140,k:4,cr:1,arf:0,hct:40,wbc:8,gcs:15,chronic:0};
const news={rr:16,spo:97,scale:1,o2:0,sbp:120,hr:75,cvpu:0,temp:37};
const tests=[
 ['cpp',{map:80,icp:18},[62]],
 ['gcs',{e:4,v:5,m:6},['4 / 5 / 6',15]],
 ['map',{sbp:120,dbp:60},[80]],
 ['co',{hr:75,sv:80,cm:180,kg:80},[6,2,3]],
 ['svr',{map:80,cvp:5,co:5},[1200]],
 ['shock',{hr:110,sbp:100},[1.1]],
 ['abg',abg,['Asidemia','Komponen asidosis metabolik','24–28','Kompatibel dengan kompensasi Winter',22,27,1.25,'Pola dapat sesuai dengan asidosis metabolik gap tinggi',200,252.7,172.7]],
 ['winter',{hco:12,co2:29},['24–28','Asidosis respiratorik tambahan']],
 ['anion',{na:140,cl:106,hco:12,alb:2,base:12},[22,27,1.25,'Pola dapat sesuai dengan asidosis metabolik gap tinggi']],
 ['meylon',{kg:60,be:-10,fraction:.5,conc:1},[90,90]],
 ['pf',{pa:80,fio:40},[200]],
 ['aa',{pa:90,co2:40,fio:21,pb:760,rq:.8},[99.73,9.73]],
 ['vent',{cm:152.4,sex:1,vt:300,rr:20,vd:150,plat:25,peep:10},[50,6,300,'200–400',6,3,15,20]],
 ['rsbi',{rr:30,vt:300},[100]],
 ['nutrition',{kg:70,energy:25,protein:1.3,other:250},[1750,91,1500]],
 ['enteral',{energy:1440,density:1.2,protein:5,hours:20},[1200,60,60]],
 ['hyperna',{kg:60,factor:.5,na:156,target:145},[30,330/145]],
 ['hypona',{kg:60,factor:.5,na:120,target:125},[30,150]],
 ['adrogue',{kg:60,factor:.5,na:120,fluidNa:513,fluidK:0},[30,393/31]],
 ['k',{k:3,delta:1,amount:20,vol:100,rate:50},[200,400,200,10]],
 ['iwl',{kg:70,hours:24,factor:.5},[840]],
 ['urine',{kg:60,hours:6,urine:180},[.5]],
 ['balance',{hours:24,input:2400,urine:1400,other:400,iwl:700},[600,-100,25]],
 ['blood',{kg:70,factor:70,initial:40,minimum:30},[4900,1225]],
 ['prc',{hb:7,units:2},[9]],
 ['bolus',{kg:60,unit:0,dose:2,conc:10},[120,12]],
 ['dilute',{unit:2,stock:.75,target:.25,vol:10},[10/3,20/3]],
 ['pump',{mode:0,kg:8,dose:.175,mass:0,amount:3.5,vol:25},[140,84,.6]],
 ['reverse',{mode:0,kg:8,rate:.6,mass:0,amount:3.5,vol:25},[.175]],
 ['weights',{kg:100,cm:200,sex:1},[93.1023622047244,93.316,927000/12080,25]],
 ['qsofa',{rr:22,sbp:100,mental:1},[3,1,1,1]],
 ['sofa',sofa,[0,0,0,0,0,0,0]],
 ['apache',apache,[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
 ['news2',news,[0,0,0,0,0,0,0,0,'Total 0']]
];
for(const [id,input,expected] of tests)test(id+' · kasus acuan',()=>{
 const values=run(id,input);
 assert.equal(values.length,expected.length);
 expected.forEach((e,i)=>typeof e==='number'?near(values[i],e):assert.equal(values[i],e));
});
test('Inventaris, keunikan dan referensi seluruh kalkulator',()=>{
 assert.equal(modules.length,9);
 assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
 assert.deepEqual(new Set(tests.map(x=>x[0])),new Set(cards.map(c=>c.id)));
 for(const c of cards) {
  assert.ok(c.formula&&c.clinical&&c.refs.length,c.id);
  for(const key of c.refs)assert.match(references[key][1],/^https:\/\//);
 }
});
test('Validasi nilai kosong, negatif, parsial, desimal lokal dan pemisah ambigu',()=>{
 assert.throws(()=>run('map',{sbp:100,dbp:''}),/Lengkapi/);
 assert.throws(()=>run('urine',{kg:-60,hours:1,urine:25}),/Periksa/);
 assert.throws(()=>run('map',{sbp:'100xyz',dbp:60}),/Periksa/);
 assert.throws(()=>run('map',{sbp:'1.200,00',dbp:60}),/Periksa/);
 near(run('urine',{kg:'60,0',hours:'6,0',urine:180})[0],.5);
 assert.match(fmt(.00000053,2),/e-7/);
});
test('GCS NT, perlindungan pembagi, arah koreksi dan konsentrasi',()=>{
 assert.deepEqual(run('gcs',{e:4,v:0,m:6}),['4 / NT / 6','NT']);
 assert.throws(()=>run('map',{sbp:60,dbp:80}),/sistolik/);
 assert.throws(()=>run('aa',{...abg,rq:0}),/Periksa/);
 assert.throws(()=>run('hyperna',{kg:60,factor:.5,na:156,target:160}),/target/);
 assert.throws(()=>run('hypona',{kg:60,factor:.5,na:120,target:115}),/target/);
 assert.throws(()=>run('meylon',{kg:60,be:10,fraction:.5,conc:1}),/Periksa/);
 assert.throws(()=>run('dilute',{unit:2,stock:.25,target:.75,vol:10}),/target/);
 assert.throws(()=>run('pump',{mode:0,kg:70,dose:1,mass:2,amount:10,vol:50}),/Dimensi/);
});
test('AGD normal, campuran, pH inkonsisten dan batas Winter',()=>{
 const d={...abg,pa:95,fio:21,co2:40,hco:24,ph:7.4};
 assert.match(run('abg',d)[1],/Tinjau/);
 assert.match(run('abg',{...d,co2:55,hco:12,ph:6.96})[3],/Asidosis respiratorik/);
 assert.match(run('abg',{...d,ph:7.1})[1],/sampel/);
 assert.match(run('winter',{hco:12,co2:24})[1],/Kompatibel/);
 assert.match(run('winter',{hco:12,co2:28})[1],/Kompatibel/);
 assert.match(run('winter',{hco:12,co2:23})[1],/Alkalosis/);
});
test('Dua arah pompa untuk 10 pilihan satuan, termasuk NTG 10 mg/50 mL',()=>{
 const mass=[0,1,0,1,2,2,3,0,1,2];
 for(const [mode,m] of mass.entries()){
  const common={mode,mass:m,amount:100,vol:50,kg:70};
  const rate=run('pump',{...common,dose:.002})[2];
  near(run('reverse',{...common,rate})[0],.002);
 }
 near(run('pump',{mode:2,dose:20,mass:0,amount:10,vol:50})[2],6);
});
test('SOFA batas P/F, katekolamin, bilirubin, trombosit, kreatinin dan urine',()=>{
 assert.deepEqual(sofaPoints({...sofa,pa:100,fio:50,support:1,plt:20,bili:12,dopa:5,gcs:6,cr:5,uo:200}),[2,3,4,2,3,4]);
 assert.deepEqual(sofaPoints({...sofa,pa:49,fio:50,support:1,plt:19,bili:12,norepi:.1001,gcs:5,uo:199}),[4,4,4,4,4,4]);
 assert.equal(sofaPoints({...sofa,pa:49,fio:50})[0],2);
 for(const [dopa,points] of [[5,2],[5.01,3],[15,3],[15.01,4]])assert.equal(sofaPoints({...sofa,dopa})[3],points);
 assert.equal(sofaPoints({...sofa,epi:.1})[3],3);
 assert.equal(sofaPoints({...sofa,uo:500})[5],0);
 assert.match(run('sofa',{...sofa,hasUo:0,uo:''}).at(-1),/Belum/);
});
test('APACHE II usia, oksigenasi, HCO₃ alternatif dan maksimum 71',()=>{
 assert.deepEqual(apachePoints({...apache,age:45,fio:50,aa:350,cr:2,arf:1}).slice(4,13),[3,0,0,0,6,0,0,0,2]);
 assert.equal(run('apache',{...apache,fio:49,pa:70,abg:0,hco:17,ph:'',aa:''})[0],4);
 const severe={age:75,temp:41,map:160,hr:180,rr:50,fio:50,aa:500,abg:1,ph:7.1,na:180,k:7,cr:3.5,arf:1,hct:60,wbc:40,gcs:3,chronic:5};
 assert.equal(run('apache',severe)[0],71);
});
test('NEWS2 ambang kedua skala, O₂, satu parameter 3 dan maksimum 20',()=>{
 for(const [spo,expected] of [[83,3],[84,2],[86,1],[88,0],[92,0],[93,1],[95,2],[97,3]]) {
  assert.equal(newsPoints({...news,scale:2,spo,o2:1})[1],expected);
  assert.equal(newsPoints({...news,scale:2,spo,o2:0})[1],spo>=93?0:expected);
 }
 assert.equal(run('news2',{...news,rr:25}).at(-1),'Satu parameter 3');
 assert.equal(run('news2',{rr:25,spo:80,scale:1,o2:1,sbp:90,hr:131,cvpu:1,temp:35})[0],20);
});
