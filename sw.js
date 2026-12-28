// Network first, so visitors get your latest version; the saved copy is used when offline
const CACHE='sas-v21';
const ASSETS=['./','./about.html','./cad.css','./char.js','./city.html','./compound.html','./core3d.js','./draw.html','./draw.js','./icon.svg','./index.html','./making.html','./making.js','./manifest.webmanifest','./models.js','./nav.js','./services.html','./studio.html','./studio.js','./towers.html','./vehicles.html','./watch.html','./watch.js','./work.html','./world.js','https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE)
  .then(c=>c.addAll(ASSETS).then(()=>c.add('./hero.png').catch(()=>{}))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
  .then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith('http'))return;
  e.respondWith(fetch(e.request).then(res=>{
    if(res.ok||res.type==='opaque'){const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}
    return res}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
