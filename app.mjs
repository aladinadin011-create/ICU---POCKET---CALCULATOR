import {hyponatremiaGuide} from './lib/hyponatremia-guide.mjs';
import {drawSodiumChart,sodiumFollowup} from './lib/sodium-chart.mjs';
import {modules,cards} from './lib/catalog.mjs';
import {references} from './lib/references.mjs';
import {fmt,validate} from './lib/model.mjs';
const view=document.querySelector('#view');
const theme=document.querySelector('#theme');
const status=document.querySelector('#offline');
const paths={
 brain:'M11 4a3 3 0 0 0-5 2 3 3 0 0 0-2 5 4 4 0 0 0 2 6 3 3 0 0 0 5 3V4Zm2 0a3 3 0 0 1 5 2 3 3 0 0 1 2 5 4 4 0 0 1-2 6 3 3 0 0 1-5 3V4Z',
 heart:'M20.8 8.6c0 4.4-8.8 9.5-8.8 9.5S3.2 13 3.2 8.6a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2ZM2 12h5l2-3 3 6 2-3h8',
 lungs:'M12 3v9m0-5-3 4m3-4 3 4M9 6C6 7 3 12 3 17v2h4c2 0 3-1 3-4v-3m5-6c3 1 6 6 6 11v2h-4c-2 0-3-1-3-4v-3',
 gut:'M8 3v4c0 1 1 3 3 3 3 0 2-5 5-5 3 0 5 3 5 7 0 5-4 8-8 8h-3c-2 0-3 1-3 2M4 21c0-4 2-5 6-5h3',
 drop:'M12 3C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-12Zm-3 12c0 2 1 3 3 3',
 blood:'M6 4h12v12a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V4Zm3 0V2m6 2V2m-3 18v2m0-15c-1 2-3 3-3 5a3 3 0 1 0 6 0c0-2-2-3-3-5Z',
 syringe:'m18 3 3 3m-8 2 6-4m-6 1 6 6m-3-3-9 9H4v-3l9-9M4 17l-2 3m6-7 2 2m1-5 2 2',
 scale:'M5 4h14l2 16H3L5 4Zm3 7a4 4 0 0 1 8 0m-4 0 2-3',
 list:'M7 4h10v17H5V4h2m2 0V2h6v4H9V4Zm0 6h5m-5 4h5m-5 4h3'
};
function icon(name) {
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
}
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
function pref(key,value) {
 try {if(value!==undefined)localStorage.setItem(key,value);else return localStorage.getItem(key);}
 catch {return null;}
}
function applyTheme(value) {
 theme.value=value;
 document.documentElement.dataset.theme=value;
}
const saved=pref('icu-theme');
applyTheme(['light','dark','system'].includes(saved)?saved:'system');
theme.addEventListener('change',()=>{applyTheme(theme.value);pref('icu-theme',theme.value);});
function referenceList(keys) {
 return '<ul class="refs">'+keys.map(key=>{const [label,url]=references[key];return '<li><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a></li>';}).join('')+'</ul>';
}
function searchIndex(query) {
 return cards.filter(card=>{
   const group=modules.find(row=>row[4].includes(card));
   const key=[card.id,card.title,card.short,card.formula,group[1]].join(' ').toLocaleLowerCase('id');
   return query.split(/\s+/).every(word=>key.includes(word));
 });
}
function home() {
 view.innerHTML='<section class="hero"><div class="hero-content"><p class="eyebrow">PERANGKAT KLINIS ICU · V1.2.2</p><h1>ICU Pocket<br>Calculator</h1><p>Kalkulator ICU dengan rumus, satuan dan konteks klinis di setiap hasil.</p></div><div class="hero-cross" aria-hidden="true"></div></section>'+
  '<section class="search-area"><label for="find">Cari kalkulator</label><input id="find" type="search" placeholder="Misalnya AGD, syringe pump atau SOFA" autocomplete="off"><div id="matches" aria-live="polite"></div></section>'+
  '<section id="module-list"><h2>Modul klinis</h2><div class="grid">'+modules.map(([id,title,desc,glyph,items])=>'<a class="tile" href="#m/'+id+'"><span class="glyph">'+icon(glyph)+'</span><div><h3>'+title+'</h3><p>'+desc+'</p><small>'+items.length+' kalkulator</small></div><span class="arrow" aria-hidden="true">›</span></a>').join('')+'</div></section>'+
  '<p class="notice">Alat bantu untuk tenaga klinis dan pembelajaran. Verifikasi input, dosis, keputusan klinis, dan protokol setempat sebelum digunakan.</p>';
 const input=document.querySelector('#find');
 input.addEventListener('input',()=>{
   const q=input.value.trim().toLocaleLowerCase('id');
   document.querySelector('#module-list').hidden=Boolean(q);
   const matches=q?searchIndex(q):[];
   document.querySelector('#matches').innerHTML=q
     ?matches.length?'<div class="link-list">'+matches.map(card=>'<a href="#c/'+card.id+'">'+esc(card.title)+' <span aria-hidden="true">›</span></a>').join('')+'</div>':'<p>Belum ada hasil pencarian.</p>'
     :'';
 });
}
function modulePage(row) {
 const [id,title,desc,glyph,items]=row;
 const links=list=>'<div class="link-list">'+list.map(card=>'<a href="#c/'+card.id+'">'+esc(card.title)+' <span aria-hidden="true">›</span></a>').join('')+'</div>';
 const listing=id==='gu'
  ?'<section class="gu-group"><h2>Diagnostic Tools</h2>'+links(items.filter(card=>card.diagnostic))+'</section>'+
   '<section class="gu-group"><h2>Correction &amp; Monitoring</h2>'+links(items.filter(card=>!card.diagnostic))+'</section>'
  :links(items);
 view.innerHTML='<a class="back" href="#home">‹ Semua modul</a><section class="section-heading"><span class="glyph">'+icon(glyph)+'</span><h1>'+title+'</h1><p>'+desc+'</p></section>'+
  listing;
}
function formField(field,defaultValue) {
 const label='<label for="field-'+field.key+'">'+esc(field.label)+(field.unit?' <span class="unit">'+esc(field.unit)+'</span>':'')+'</label>';
 if(field.options) return '<div class="field" data-key="'+field.key+'">'+label+'<select id="field-'+field.key+'" name="'+field.key+
  '"><option value="">Pilih…</option>'+field.options.map(([value,text])=>'<option value="'+value+'"'+(value===defaultValue?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select></div>';
 return '<div class="field" data-key="'+field.key+'">'+label+'<input id="field-'+field.key+'" name="'+field.key+
  '" type="text" inputmode="'+(field.min<0?'text':field.integer?'numeric':'decimal')+'" autocomplete="off" spellcheck="false" value="'+esc(field.value??'')+'"></div>';
}
function diagnosticOutput(calculated) {
 const flow=calculated.flow;
 const meters=calculated.meters;
 return (flow?.length?'<section class="dx-flow"><h3>Alur interpretasi</h3><ol>'+
  flow.map(([label,body])=>'<li><details open><summary>'+esc(label)+'</summary><p>'+esc(body)+'</p></details></li>').join('')+'</ol></section>':'')+
  (meters?.length?'<section class="dx-meter"><h3>Indikator osmolalitas</h3>'+
   meters.map(([label,value])=>{
    const pos=Math.max(0,Math.min(100,(value-245)/80*100));
    const bucket=value<275?'rendah':value<=295?'normal':'tinggi';
    return '<p>'+esc(label)+' · <strong>'+esc(fmt(value))+' mOsm/kg · '+bucket+'</strong></p>'+
     '<div class="dx-track" aria-hidden="true"><span style="left:'+pos+'%"></span></div>';
   }).join('')+
   '<div class="dx-legend"><span>&lt;275</span><span>275–295</span><span>&gt;295</span></div>'+
   '<small>Posisi indikator dibatasi pada skala 245–325 mOsm/kg.</small></section>':'');
}
function calculator(card) {
 const parent=modules.find(row=>row[4].includes(card));
 view.innerHTML='<a class="back" href="#m/'+parent[0]+'">‹ '+parent[1]+'</a><div class="section-heading"><h1>'+esc(card.title)+'</h1></div>'+
  (card.emergency?'<p class="notice" id="urgent-diagnostic" role="alert" hidden></p>':'')+
  (card.safety?'<p class="notice">'+esc(card.safety)+'</p>':'')+
  '<div class="calc-grid"><form class="panel" novalidate><h2>Data masukan</h2><div class="fields">'+card.fields.map(field=>formField(field,card.defaults?.[field.key])).join('')+'</div>'+
  '<button class="reset" type="reset">Kosongkan dan reset</button></form><section class="panel results" aria-labelledby="res-title"><h2 id="res-title">Hasil</h2><div id="result" aria-live="polite"></div></section></div>'+
  (['hyperna','hypona'].includes(card.id)?'<div id="sodium-plot"></div>':'')+
  '<div class="info"><section><h2>Interpretasi dan pemantauan</h2><p>'+esc(card.clinical)+'</p></section>'+
  (card.id==='hyperna'?sodiumFollowup():card.id==='hypona'?hyponatremiaGuide():card.id==='hypona-serial'?'<section><a href="#c/hypona">Kembali ke simulasi hiponatremia</a></section>':card.id==='na-serial'?'<section><a href="#c/hyperna">Kembali ke simulasi hipernatremia</a></section>':'')+
  (card.links?'<section><h2>Kalkulator terkait</h2><ul class="refs">'+card.links.map(([id,label])=>'<li><a href="#c/'+id+'">'+esc(label)+'</a></li>').join('')+'</ul></section>':'')+
  '<details><summary>Rumus dan referensi</summary><p class="formula">'+esc(card.formula)+'</p>'+referenceList(card.refs)+'</details></div>';
 const form=view.querySelector('form');
 const result=document.querySelector('#result');
 const plot=document.querySelector('#sodium-plot');
 const update=()=>{
  plot?.replaceChildren();
  if(card.emergency) {
    const urgent=document.querySelector('#urgent-diagnostic');
    const show=form.elements.namedItem(card.emergency.field).value==='1';
    urgent.hidden=!show;
    urgent.textContent=show?card.emergency.message:'';
  }
  const data={};
  let ready=true;
  for (const field of card.fields) {
   const input=form.elements.namedItem(field.key);
   const visible=!field.when||field.when(data);
   input.disabled=!visible;
   input.parentElement.hidden=!visible;
   if(visible) {
     data[field.key]=input.value.trim()===''?undefined:Number(input.value.replace(',','.'));
     if (data[field.key]===undefined) ready=false;
   }
  }
  if(!ready) {result.innerHTML='<p class="muted">Lengkapi semua input yang terlihat untuk menghitung.</p>';return;}
  try {
   const calculated=validate(card,Object.fromEntries(new FormData(form)));
   const rows=Array.isArray(calculated)?calculated:calculated.rows;
   result.innerHTML='<dl>'+rows.map(row=>'<div><dt>'+esc(row.label)+'</dt><dd>'+esc(fmt(row.value,row.digits))+(row.unit?' <small>'+esc(row.unit)+'</small>':'')+'</dd></div>').join('')+'</dl>';
   if(card.diagnostic) result.insertAdjacentHTML('beforeend',diagnosticOutput(calculated));
   for(const warning of calculated.warnings??[]) {
     if(warning===card.emergency?.message) continue;
     const message=document.createElement('p');
     message.className='notice';
     message.textContent=warning;
     result.append(message);
   }
   if(plot&&calculated.projection) drawSodiumChart(plot,calculated.projection);
  } catch(error) {result.innerHTML='<p class="notice">'+esc(error.message)+'</p>';}
 };
 form.addEventListener('input',update);
 form.addEventListener('change',update);
 form.addEventListener('submit',event=>event.preventDefault());
 form.addEventListener('reset',()=>setTimeout(update,0));
 update();
}
function guide() {
 view.innerHTML='<a class="back" href="#home">‹ Semua modul</a><div class="section-heading"><h1>Panduan penggunaan</h1></div>'+
 '<section class="panel guide"><h2>Pasang di iPhone</h2><ol><li>Buka alamat GitHub Pages di Safari saat terhubung ke internet.</li><li>Tunggu indikator <strong>Siap offline</strong>.</li><li>Pilih Bagikan → Tambahkan ke Layar Utama. Aktifkan Buka sebagai App Web bila opsi tersedia.</li><li>Buka ikon ICU Pocket saat masih online dan tunggu indikator siap. Uji kembali dalam mode pesawat.</li></ol></section>'+
 '<section class="panel guide"><h2>Keselamatan klinis</h2><p>Periksa satuan dan waktu data. Cocokkan hasil dengan penilaian klinis, label produk dan protokol RS. Gunakan pemeriksaan independen untuk infus high-alert.</p><p>Input klinis berada di formulir selama halaman terbuka. Aplikasi menyimpan preferensi tema dan cache aset lokal. Referensi web membutuhkan koneksi.</p><p>Untuk membuka pembaruan, sambungkan perangkat dan buka kembali aplikasi. Sistem dapat menghapus cache saat ruang penyimpanan terbatas.</p></section>';
}
function render() {
 const route=location.hash.slice(1);
 const [type,id]=route.split('/');
 const group=modules.find(row=>row[0]===id);
 const card=cards.find(item=>item.id===id);
 if(type==='m'&&group)modulePage(group);
 else if(type==='c'&&card)calculator(card);
 else if(route==='panduan')guide();
 else if(route==='referensi') view.innerHTML='<a class="back" href="#home">‹ Semua modul</a><div class="section-heading"><h1>Referensi klinis</h1></div><section class="panel">'+referenceList(Object.keys(references))+'</section>';
 else home();
 document.title=(card&&type==='c'?card.title+' · ':'')+'ICU Pocket Calculator';
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',render);
render();
async function offlineStatus() {
 if(!('serviceWorker' in navigator)) {status.textContent='Offline tidak tersedia';return;}
 try {
  const registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
  const update=document.querySelector('#update-app');
  let requested=false;
  function offerUpdate() {
    update.hidden=!(registration.waiting&&navigator.serviceWorker.controller);
  }
  update.addEventListener('click',()=>{
    if(!registration.waiting)return;
    requested=true;
    registration.waiting.postMessage({type:'ACTIVATE_UPDATE'});
  });
  registration.addEventListener('updatefound',()=>{
    registration.installing?.addEventListener('statechange',offerUpdate);
  });
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(requested)location.reload();
  });
  offerUpdate();
  const show=()=>{status.textContent=navigator.serviceWorker.controller?(navigator.onLine?'Siap offline':'Mode offline'):'Menyiapkan offline…';};
  if (!registration.active&&registration.installing) registration.installing.addEventListener('statechange',event=>{
    if(event.target.state==='redundant'&&!navigator.serviceWorker.controller) status.textContent='Cache offline belum siap';
  });
  navigator.serviceWorker.addEventListener('controllerchange',show);
  window.addEventListener('online',show);window.addEventListener('offline',show);
  show();
 } catch {status.textContent='Offline tidak tersedia';}
}
offlineStatus();
