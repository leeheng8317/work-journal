const VERSION='2.10';
const SCOPE=self.registration.scope;
const PREFIX='work-journal-shell:'+SCOPE+':';
const CACHE=PREFIX+VERSION;
const FILES=['./','./index.html','./style.css','./app.js','./daily.js','./update.js','./word.js','./manifest.json','./icon-192.png','./icon-512.png'];
const URLS=FILES.map(f=>new URL(f,SCOPE).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(URLS.map(u=>new Request(u,{cache:'reload'})));
})()));
self.addEventListener('message',e=>{
  if(e.data?.type==='SKIP_WAITING')e.waitUntil(self.skipWaiting());
  if(e.data?.type==='GET_VERSION')e.ports[0]?.postMessage(VERSION);
});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()){
    if(k===CACHE)continue;
    if(k.startsWith(PREFIX)){await caches.delete(k);continue;}
    if(/^work-journal-v\d+(\.\d+)*$/.test(k)){
      const old=await caches.open(k), keys=await old.keys();
      if(keys.length&&keys.every(r=>r.url.startsWith(SCOPE)))await caches.delete(k);
    }
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||!u.href.startsWith(SCOPE))return;
  if(e.request.mode==='navigate'){
    e.respondWith(caches.open(CACHE).then(c=>c.match(new URL('index.html',SCOPE).href)).then(r=>r||fetch(e.request)));return;
  }
  if(URLS.includes(u.href))e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)));
});
