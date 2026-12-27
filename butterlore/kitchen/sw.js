/* ButterLore offline cache. Stores the app's own files on this device so it works without a connection. */
const CACHE = 'butterlore-kitchen-v51';
const FILES = ['./', 'index.html', 'compact.html', 'classic.css?v=1', 'kitchen-app.css?v=8', 'app.js?v=33', 'pages.js?v=5', 'fly.js?v=22', 'fly.css?v=6', 'img/chef-butter.svg', 'data.js?v=3', 'content/core.json?v=6', 'content/more.json?v=10', 'kitchen-knowledge.json?v=3', 'icon-192.png?v=2', 'manifest.webmanifest', '/butterlore/style.css?v=4', '/butterlore/img/icon.png', '/butterlore/fonts/nunito-latin.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('butterlore-kitchen-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith('/butterlore/'))) return;
  const save = (r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; };
  // Files with a version (?v=), photos and the font never change under the same address, so the saved copy answers at once.
  // Change a file? Raise its ?v= number in index.html and CACHE above.
  const fixed = u.searchParams.has('v') || /\.(webp|woff2|png)$/.test(u.pathname);
  if (fixed) e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(save)).catch(() => caches.match(e.request, { ignoreSearch: true })));
  else e.respondWith(fetch(e.request).then(save).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
