// SNOWFALLING V9 — çevrimdışı. Köke /sw.js olarak kopyalanır. HTML: önce ağ. Diğer her şey: önce önbellek, arkadan tazele.
const AD='snowfalling-v16-01012154',CEKIRDEK=['./','./index.html','./manifest.webmanifest','./veri/yukseklik.bin?v=14','./veri/maske.webp?v=14','./veri/kaya.webp?v=14','./veri/dag.json?v=14','./veri/buz.webp?v=14','./oyun/altin.json','./oyun/simge/simge-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(AD).then(c=>Promise.allSettled(CEKIRDEK.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(a=>a!==AD&&a.startsWith('snowfalling')).map(a=>caches.delete(a)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  const sakla=y=>{if(y&&y.status===200&&y.type==='basic'){const k=y.clone();caches.open(AD).then(c=>c.put(r,k)).catch(()=>{});}return y;};
  if(r.mode==='navigate'||(r.headers.get('accept')||'').includes('text/html')){e.respondWith(fetch(r).then(sakla).catch(()=>caches.match(r).then(c=>c||caches.match('./index.html'))));return;}
  const karma=/\/assets\/.+-[\w-]{8}\.\w+$/.test(new URL(r.url).pathname); // içerik karmalı dosya değişmez
  e.respondWith(caches.match(r).then(c=>{if(c&&karma)return c;const a=fetch(r).then(sakla).catch(()=>c||Response.error());return c||a;}));});
