import test from 'node:test';
import assert from 'node:assert/strict';

test('Navigasi GU mengelompokkan alat diagnostik, pencarian berfungsi, dan gejala berat tampil sebelum input lengkap',async()=>{
 const screen={innerHTML:''}, theme={addEventListener(){}}, offline={};
 const listeners={}, search={}, matches={}, listing={}, result={}, urgent={};
 search.addEventListener=(name,fn)=>{search[name]=fn;};
 const fields=new Map();
 const form={
  querySelector(){return null;},
  elements:{namedItem(key){
    if(!fields.has(key))fields.set(key,{value:'',parentElement:{}});
    return fields.get(key);
  }},
  addEventListener(name,fn){this[name]=fn;}
 };
 screen.querySelector=()=>form;
 const elements={'#view':screen,'#theme':theme,'#offline':offline,'#find':search,'#matches':matches,'#module-list':listing,
  '#result':result,'#urgent-diagnostic':urgent,'#sodium-plot':null};
  Object.defineProperty(globalThis,'document',{configurable:true,value:{
   querySelector:key=>elements[key],documentElement:{dataset:{}}
  }});
  globalThis.location={hash:'#home'};
  globalThis.window={addEventListener:(name,fn)=>{listeners[name]=fn;},scrollTo(){}};
  try {
   await import('../app.mjs');
   search.value='diagnosis banding hiponatremia';search.input();
   assert.match(matches.innerHTML,/#c\/hypona-dx/);
   search.value='hipokalemia';search.input();
   assert.match(matches.innerHTML,/Belum ada hasil/);
   location.hash='#m/gu';listeners.hashchange();
   assert.ok(screen.innerHTML.indexOf('Diagnostic Tools')<screen.innerHTML.indexOf('Correction &amp; Monitoring'));
   assert.ok(screen.innerHTML.indexOf('#c/osmolality')<screen.innerHTML.indexOf('#c/hyperna"'));
   location.hash='#c/hypona-dx';listeners.hashchange();
   assert.equal(urgent.hidden,true);
   fields.get('severe').value='1';form.input();
   assert.equal(urgent.hidden,false);
   assert.match(urgent.textContent,/Jangan menunggu/);
   assert.match(result.innerHTML,/Lengkapi/);
  } finally {
   delete globalThis.document;
   delete globalThis.window;
   delete globalThis.location;
  }
});
