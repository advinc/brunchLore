/* Bonelore offline cache. Stores the app's own files on this device so it works without a connection. */
const CACHE = 'bonelore-v14';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'engine.js', 'data-books.js', 'data-content.js', 'data-wonders.js', 'img/people/list.js', 'wonders.js', 'data-game.js', 'game.js', 'lib/math.js', 'lib/katex.min.js', 'lib/katex.min.css', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || !u.pathname.startsWith('/bonelore/')) return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
