/* BowerLore offline cache. Stores the app's own files on this device so it works without a connection. */
const CACHE = 'bowerlore-v1';
const FILES = ["./", "compact.html", "manifest.webmanifest", "classic.css?v=1", "compact.css?v=1", "img/forest-head.webp", "img/sticks.webp", "img/forest.jpg", "data/state-standards.json?v=1", "data/florida-species.json?v=1", "play/data/start.json?v=1", "play/play.css?v=1", "play/compact.css?v=1", "play/core.js?v=1", "play/compact.js?v=1", "play/rooms.js?v=1", "play/weather.js?v=1", "play/tools.js?v=1", "play/wonders.js?v=1", "play/test.js?v=1", "play/data/grade-k.json?v=1", "play/data/grade-1.json?v=1", "play/data/grade-2.json?v=1", "play/data/grade-3.json?v=1", "play/data/grade-4.json?v=1", "play/data/grade-5.json?v=1", "play/data/grade-6.json?v=1", "play/data/grade-7.json?v=1", "play/data/grade-8.json?v=1", "play/data/grade-9.json?v=1", "play/data/grade-10.json?v=1", "play/data/grade-11.json?v=1", "play/data/grade-12.json?v=1", "/assets/one-page.css?v=1", "/assets/one-page.js?v=1", "/assets/lore-app.css?v=1", "/assets/lore-app.js?v=1", "/assets/lore-voice.js", "/assets/lore-hint.js?v=1", "/assets/lore-plus.js?v=2"];
// On a slow or patchy connection, wait this long for the network before using the copy saved on this device.
const WAIT_MS = 2500;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('bowerlore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

function save(req, res) { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }
const saved = (req) => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true }));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !/^\/(bowerlore|assets)\//.test(u.pathname)) return;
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
