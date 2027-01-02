/* BrunchLore app offline cache. Keeps the app and the latest cards on this device so it opens without a connection. Nothing is sent anywhere. */
const CACHE = 'brunchlore-app-v15';
const FILES = ['./', 'index.html', 'app.css?v=2', 'app.js?v=2', '/assets/lore-view.js?v=1', '/assets/lore-view.css?v=3', '/assets/one-page.css?v=1', '/assets/lore-hint.js?v=1', '/assets/access.js?v=1', '/assets/lore-welcome.js?v=1', '/assets/lore-welcome.css?v=1', 'manifest.webmanifest', '/feed.json', '/spread.json', 'icon-192.png?v=2', '/assets/fonts/inter-latin.woff2', '/assets/fonts/space-grotesk-700-latin.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('brunchlore-app-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (!(u.pathname.startsWith('/app/') || u.pathname === '/feed.json' || u.pathname === '/spread.json' || u.pathname.startsWith('/assets/spread/') || u.pathname.startsWith('/assets/fonts/') || u.pathname.startsWith('/assets/lore-') || u.pathname === '/assets/one-page.css' || u.pathname === '/assets/access.js')) return;
  // Network first, so new cards show up right away; the saved copy is the fallback when offline.
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
