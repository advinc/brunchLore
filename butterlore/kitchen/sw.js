/* ButterLore offline cache. Stores the app's own files on this device so it works without a connection. */
const CACHE = 'butterlore-kitchen-v4';
const FILES = ['./', 'index.html', 'kitchen.css?v=4', 'app.js?v=3', 'fly.js?v=1', 'kitchen-knowledge.json?v=1', 'data.js?v=2', 'icon-192.png?v=2', 'manifest.webmanifest', '/butterlore/style.css?v=2', '/butterlore/site.js?v=2', '/butterlore/img/icon.png', '/butterlore/fonts/nunito-latin.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('butterlore-kitchen-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith('/butterlore/'))) return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
