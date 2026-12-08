import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import vm from 'node:vm';
const root=new URL('../',import.meta.url);
const scope='https://example.test/ICU---POCKET---CALCULATOR/';
test('Manifest, ikon, embedded module cache dan pemuatan offline di subpath GitHub Pages',async()=>{
 const manifest=JSON.parse(await readFile(new URL('manifest.webmanifest',root)));
 assert.equal(manifest.start_url,'./');
 assert.equal(manifest.scope,'./');
 assert.equal(manifest.display,'standalone');
 for(const icon of [...manifest.icons,{src:'./icons/apple-touch.png',sizes:'180x180'}]) {
  const png=await readFile(new URL(icon.src,root));
  assert.equal(png.subarray(1,4).toString(),'PNG');
  assert.equal(png.readUInt32BE(16),Number(icon.sizes.split('x')[0]));
  assert.equal(png.readUInt32BE(20),Number(icon.sizes.split('x')[1]));
 }
 const listeners={};
 const cachesByName=new Map();
 const old='icu-pocket:'+scope+':1.2.0',foreign='icu-pocket:https://example.test/other/:old';
 const removed=new URL('lib/hypokalemia.mjs',scope).href;
 cachesByName.set(old,new Map([[removed,'cached V1.2 module']]));cachesByName.set(foreign,new Map());
 const self={registration:{scope},clients:{claim:async()=>{}},addEventListener:(name,fn)=>{listeners[name]=fn;}};
 const caches={
  keys:async()=>[...cachesByName.keys()],
  delete:async name=>cachesByName.delete(name),
  open:async name=>{
   if(!cachesByName.has(name))cachesByName.set(name,new Map());
   const cache=cachesByName.get(name);
   return {addAll:async requests=>{
    for (const {url} of requests) {
     assert.ok(url.startsWith(scope));
     const path=url.slice(scope.length)||'index.html';
     assert.ok(!cache.has(url));
     cache.set(url,await readFile(new URL(path,root),'utf8'));
    }
   },match:async url=>cache.get(url)};
  }
 };
 const online=()=>{throw Error('offline')};
 class WorkerRequest extends Request {
  constructor(path,opts){super(new URL(path,scope),opts);}
 }
 vm.runInNewContext(await readFile(new URL('sw.js',root),'utf8'),{URL,Request:WorkerRequest,self,caches,fetch:online});
 const complete=name=>new Promise(resolve=>listeners[name]({waitUntil:resolve}));
 await complete('install');await complete('activate');
 assert.ok(!cachesByName.has(old));assert.ok(cachesByName.has(foreign));
 assert.ok(cachesByName.has('icu-pocket:'+scope+':1.2.1'));
 const request=(path,mode='same-origin')=>new Promise(resolve=>listeners.fetch({request:{url:new URL(path,scope).href,method:'GET',mode},respondWith:resolve}));
 assert.match(await request('./?offline=1','navigate'),/ICU Pocket Calculator/);
 const visited=new Set();
 async function verifyModules(path) {
  if(visited.has(path))return;
  visited.add(path);
  const source=await request(path);
  for(const [,relative] of source.matchAll(/from '([.][^']+)'/g)) {
   await verifyModules(new URL(relative,new URL(path,scope)).href);
  }
 }
 await verifyModules('app.mjs');
 assert.equal(visited.size,13);
 assert.match(await request('app.mjs'),/V1\.2\.1/);
 assert.ok(!cachesByName.get('icu-pocket:'+scope+':1.2.1').has(removed));
 let interceptedRemoved=false;
 listeners.fetch({request:{url:removed,method:'GET'},respondWith:()=>{interceptedRemoved=true;}});
 assert.equal(interceptedRemoved,false);
 assert.match(await request('styles.css'),/prefers-color-scheme/);
 assert.match(await request('manifest.webmanifest'),/standalone/);
 await access(new URL('.nojekyll',root));
 let intercepted=false;
 listeners.fetch({request:{url:'https://example.test/unrelated',method:'GET'},respondWith:()=>{intercepted=true;}});
 assert.equal(intercepted,false);
});
