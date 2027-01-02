/* BricoLore offline cache. Stores the app's own files on this device so it works without a connection. */
const CACHE = 'bricolore-v21';
const FILES = ['./', 'a11y.js?v=1', 'leave.js?v=1', 'web.js?v=4', 'plus.js?v=1', '/assets/lore-plus.js?v=6', 'room.js?v=2', 'lore.js?v=1', 'lore2.js?v=4', 'lore3.js?v=1', 'crossroads.js?v=2', 'draw.js?v=1', 'app.js?v=6', 'crafts.js?v=2', 'howto.js?v=1', 'rugs.js?v=2', 'covers.js?v=1', 'music.js?v=1', 'runway.js?v=3', 'hair.js?v=3', 'trademark/config.js?v=1', 'trademark/registries.js?v=1', 'trademark/core.js?v=1', 'trademark/lookup.js?v=1', 'trademark/bilklore.png', 'trademark/bilklore-dark.png', 'namecheck.js?v=2', 'lib/jspdf.umd.min.js', 'lib/three.min.js', 'icon.svg', 'img/lore/aryballos.jpg', 'img/lore/kohl-tube.jpg', 'img/icon.webp', 'img/a-bus.webp', 'img/t/design.webp', 'img/t/sew.webp', 'img/t/craft.webp', 'img/t/lore.webp', 'img/t/daily.webp', 'img/t/watch.webp', 'img/t/why.webp', 'img/t/plus.webp', 'img/t/private.webp', 'img/characters.jpg?v=2', 'img/patterns.webp', 'img/covers.jpg?v=2', 'img/crafts.webp', 'img/clay.jpg', 'img/rugs.jpg', 'img/lore.jpg?v=2', 'support/', '/assets/fold-all.js?v=2', 'support/help.css?v=1', 'manifest.webmanifest', '/assets/fonts/inter-latin.woff2', '/assets/fonts/space-grotesk-700-latin.woff2', '/assets/lore-voice.js', 'compact.html', 'compact.css?v=7', '/assets/one-page.css?v=1', '/assets/one-page.js?v=1', '/assets/lore-hint.js?v=1', '/assets/access.js?v=1', 'welcome.js?v=1', 'welcome.css?v=1', 'img/a-doll.webp', 'img/a-pattern.webp', 'img/a-clay.webp', 'img/a-hair.webp'];
// On a slow or patchy connection, wait this long for the network before using the copy saved on this device.
const WAIT_MS = 2500;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('bricolore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

function save(req, res) { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }
const saved = (req) => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true }));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !/^\/(bricolore|assets)\//.test(u.pathname)) return;
  // The vendored libraries (three.js and jsPDF) only change with a new CACHE name above, so a saved copy is used at once.
  if (u.pathname.startsWith('/bricolore/lib/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => save(req, r))));
    return;
  }
  const net = fetch(req).then((r) => save(req, r));
  e.waitUntil(net.catch(() => {}));
  // Everything else: the newest copy from the network, unless it is slow or offline, then the saved copy.
  e.respondWith(new Promise((done) => {
    let settled = false;
    const finish = (r) => { if (!settled && r) { settled = true; done(r); } };
    const timer = setTimeout(() => saved(req).then(finish), WAIT_MS);
    net.then((r) => { clearTimeout(timer); finish(r); })
      .catch(() => { clearTimeout(timer); saved(req).then((r) => { if (r) finish(r); else if (!settled) { settled = true; done(Response.error()); } }); });
  }));
});
