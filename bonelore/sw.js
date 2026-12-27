/* BoneLore offline cache. Stores the app's own files on this device so it works without a connection. */
const CACHE = 'bonelore-v40';
const FILES = ['./', 'index.html', 'style.css?v=22', 'a11y.css?v=1', 'a11y.js?v=1', 'windowed.js', 'gc.js', 'app.js?v=26', 'engine.js?v=22', 'data-books.js?v=21', 'data-content.js?v=21', 'data-wonders.js?v=21', 'img/people/list.js', 'crossroads.js?v=21', 'wonders.js?v=22', 'premium.js?v=23', 'data-game.js?v=21', 'game.js?v=24', 'data-daily.js?v=21', 'home.js?v=22', 'lib/math.js', 'lib/katex.min.js', 'lib/katex.min.css', ...['Main-Regular', 'Main-Bold', 'Math-Italic', 'AMS-Regular', 'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular'].map((f) => `lib/fonts/KaTeX_${f}.woff2`), 'icon-192.png', 'manifest.webmanifest'];
// On a slow or patchy connection, wait this long for the network before using the copy saved on this device.
const WAIT_MS = 2500;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('bonelore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

function save(req, res) { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }
const saved = (req) => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true }));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/bonelore/')) return;
  // The vendored libraries (math.js, KaTeX and its fonts, the photo reader) only change with a new CACHE name above, so a saved copy is used at once.
  if (u.pathname.startsWith('/bonelore/lib/')) {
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
