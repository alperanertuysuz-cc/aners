// Topyekûn — çevrimdışı önbellek
const V = 'topyekun-v1';
const CORE = ['./', 'index.html', 'data.js', 'core.js', 'render.js', 'ui.js', 'flags.webp', 'icon-192.png', 'manifest.webmanifest',
  'paytone-one-latin-400-normal.woff2', 'paytone-one-latin-ext-400-normal.woff2', 'nunito-latin-600-normal.woff2', 'nunito-latin-800-normal.woff2', 'nunito-latin-ext-600-normal.woff2', 'nunito-latin-ext-800-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.apk')) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
