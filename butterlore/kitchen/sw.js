/* ButterLore offline cache. Stores the app's own files on this device so it works without a connection.
   Change a file? Raise its ?v= number in index.html and compact.html, then here, and raise CACHE. */
const CACHE = 'butterlore-kitchen-v69';
const PHOTOS = 'butterlore-photos-v1'; // photos stay when the pages change
const FILES = ['./', 'compact.html', 'classic.css?v=2', 'kitchen-app.css?v=12', 'facelift.css?v=15', 'fly.css?v=11', 'app.js?v=40', 'pages.js?v=10', 'fly.js?v=28', 'data.js?v=3',
  'content/core.json?v=7', 'content/more.json?v=12', 'content/lore.json?v=7', 'kitchen-knowledge.json?v=17', 'manifest.webmanifest', 'icon-192.png?v=2',
  'fonts/gloock.woff2', 'fonts/gloock-ext.woff2', 'img/chef-butter.svg', 'img/chef-butter-face.webp', 'img/header-seasons-tall.webp?v=1', 'img/special-made-at-homie.webp?v=2',
  '/butterlore/welcome.js?v=1', '/butterlore/welcome.css?v=1', 'img/chef-butter-3d.webp', '/butterlore/style.css?v=7', '/butterlore/history.json', '/butterlore/img/icon.png', '/butterlore/fonts/nunito-latin.woff2'];
// Shared with the other -Lore pages. The kitchen opens without them, so a missing one never stops the rest from being saved.
const SHARED = ['/assets/lore-plus.js?v=6', '/assets/lore-hint.js?v=1', '/assets/access.js?v=1', '/spread.json'];
const fresh = (f) => new Request(f, { cache: 'reload' });
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map(fresh)).then(() => Promise.all(SHARED.map((f) => c.add(fresh(f)).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => /^butterlore-(kitchen|photos)-/.test(k) && k !== CACHE && k !== PHOTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// The page sends the list of small photos once it is idle. A few at a time, and what is already here is skipped.
self.addEventListener('message', (e) => {
  const list = (e.data && e.data.photos || []).slice(); if (!list.length) return;
  e.waitUntil(caches.open(PHOTOS).then((c) => Promise.all([0, 1, 2, 3].map(async () => { for (let p; (p = list.shift());) { try { if (!(await c.match(p))) await c.add(p); } catch (x) {} } }))));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), kind = e.request.destination;
  if (e.request.method !== 'GET' || u.origin !== location.origin || kind === 'video' || kind === 'audio') return;
  const photo = /^\/butterlore\/.*\.(webp|jpg|png)$/.test(u.pathname);
  const save = (r) => { if (r.status === 200 && !r.redirected) { const copy = r.clone(); caches.open(photo ? PHOTOS : CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); } return r; };
  // A large photo that was never seen falls back to its small one.
  const kept = async () => (await caches.match(e.request, { ignoreSearch: true })) || (photo && await caches.match(u.pathname.replace('/kitchen/img/', '/kitchen/img/s/'))) || (e.request.mode === 'navigate' ? caches.match('./') : undefined);
  // Files with a version (?v=), photos and the font never change under the same address, so the saved copy answers at once.
  if (photo || u.searchParams.has('v') || /\.woff2$/.test(u.pathname)) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(save)).catch(() => kept()).then((r) => r || Response.error()));
    return;
  }
  // Everything else comes fresh. With a weak signal the saved copy answers after four seconds.
  const net = fetch(e.request).then(save);
  const slow = new Promise((ok) => setTimeout(ok, 4000)).then(kept).then((r) => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => kept().then((r) => r || Response.error())));
});
