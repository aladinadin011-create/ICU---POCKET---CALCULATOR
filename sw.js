const prefix='icu-pocket:'+self.registration.scope+':';
const cacheName=prefix+'1.2.2';
const assets=[
 './','./index.html','./styles.css','./app.mjs','./manifest.webmanifest',
 './lib/model.mjs','./lib/catalog.mjs','./lib/basics.mjs','./lib/respiratory.mjs',
 './lib/fluids.mjs','./lib/sodium-diagnostics.mjs','./lib/hypernatremia.mjs','./lib/hyponatremia.mjs','./lib/hyponatremia-guide.mjs','./lib/sodium-chart.mjs','./lib/drugs.mjs','./lib/scores.mjs','./lib/references.mjs',
 './icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png','./icons/apple-touch.png'
];
const shell=new URL('./index.html',self.registration.scope).href;
const known=new Set(assets.map(asset=>new URL(asset,self.registration.scope).href));
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets.map(asset=>new Request(asset,{cache:'reload'})))));
});
self.addEventListener('message',event=>{
 if(event.data?.type==='ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
   for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
   await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const {request}=event;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(!url.href.startsWith(self.registration.scope))return;
 const key=request.mode==='navigate'&&(url.pathname===new URL(shell).pathname||url.pathname===new URL(self.registration.scope).pathname)?shell:url.href;
 if(!known.has(key))return;
 event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(key))||fetch(request)));
});
