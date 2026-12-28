/* BrothLore offline cache. Stores the shelf on this device so it opens without a connection. Links to the books themselves still need one.
   Change a file? Raise its ?v= number in index.html and compact.html, then here, and raise CACHE. */
const CACHE = 'brothlore-shelf-v9';
const PHOTOS = 'brothlore-photos-v1'; // photos stay when the pages change
const FILES = ['./', 'compact.html', 'shelf.css?v=19', 'text.css?v=1', 'compact.css?v=12', 'compact.js?v=1', 'extra.css?v=3', 'shelf.js?v=13', 'extra.js?v=1', 'welcome.js?v=1', 'welcome.css?v=1', 'globe.js?v=7', 'globe.json?v=1', 'manifest.webmanifest',
  'fonts/gloock.woff2', 'fonts/gloock-ext.woff2', 'fonts/nunito.woff2', 'img/icon-192.png', 'img/chef.webp', 'img/chef-donut.webp', 'img/chef-face.webp', 'img/donut.webp', 'img/donut-kitchen.webp', 'img/globe-tile.webp', 'img/pal0.webp', 'img/pal1.webp', 'img/pal2.webp',
  'img/made-at-homie.jpg', 'img/naan-your-bread-loaf.jpg', 'img/earth-2k.webp?v=1', 'img/lights-2k.webp?v=1'];
// Shared with the other -Lore pages. If one moves, the rest is still saved.
const SHARED = ['/assets/lore-app.css?v=3', '/assets/lore-app.js?v=1', '/assets/one-page.css?v=1', '/assets/one-page.js?v=1', '/assets/lore-voice.js', '/assets/lore-hint.js?v=1', '/assets/access.js?v=1'];
const fresh = f => new Request(f, { cache: 'reload' });
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(fresh)).then(() => Promise.all(SHARED.map(f => c.add(fresh(f)).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^brothlore-(shelf|photos)-/.test(k) && k !== CACHE && k !== PHOTOS).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// The page sends the list of small photos once it is idle. A few at a time, and what is already here is skipped.
self.addEventListener('message', e => {
  const list = (e.data && e.data.photos || []).slice(); if (!list.length) return;
  e.waitUntil(caches.open(PHOTOS).then(c => Promise.all([0, 1, 2, 3].map(async () => { for (let p; (p = list.shift());) { try { if (!(await c.match(p))) await c.add(p); } catch (x) {} } }))));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), kind = e.request.destination;
  if (e.request.method !== 'GET' || u.origin !== location.origin || kind === 'video' || kind === 'audio') return;
  const photo = /^\/brothlore\/(photos|flags|img)\//.test(u.pathname);
  const save = r => { if (r.status === 200 && !r.redirected) { const copy = r.clone(); caches.open(photo ? PHOTOS : CACHE).then(c => c.put(e.request, copy)).catch(() => {}); } return r; };
  // A large photo that was never seen falls back to its small one.
  const kept = async () => (await caches.match(e.request, { ignoreSearch: true })) || (photo && await caches.match(u.pathname.replace('/photos/l/', '/photos/s/'))) || (e.request.mode === 'navigate' ? caches.match('./') : undefined);
  // Photos, fonts and files with a version (?v=) never change under the same address, so the saved copy answers at once.
  if (photo || u.searchParams.has('v') || /\.woff2$/.test(u.pathname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(save)).catch(kept).then(r => r || Response.error()));
    return;
  }
  // Everything else comes fresh. With a weak signal the saved copy answers after four seconds.
  const net = fetch(e.request).then(save), slow = new Promise(ok => setTimeout(ok, 4000)).then(kept).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(() => kept().then(r => r || Response.error())));
});
