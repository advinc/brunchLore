/* BodyLore offline cache. Stores the app's own files on this device so it works without a connection. */
const CACHE = 'bodylore-v1';
const FILES = ["./", "compact.html", "classic.css?v=2", "compact.css?v=2", "manifest.webmanifest", "play/core.js?v=1", "play/rooms.js?v=1", "play/figure.js?v=1", "play/play.css?v=1", "play/content.json?v=1", "data/lore-library.json", "/assets/lore-app.css?v=1", "/assets/lore-app.js?v=1", "/assets/one-page.css?v=1", "/assets/one-page.js?v=1", "/assets/lore-voice.js", "/assets/lore-hint.js?v=1", "/assets/lore-plus.js?v=1", "img/ares.webp", "img/athena.webp", "img/aphrodite.webp", "img/hermes.webp", "img/artemis.webp", "img/hygieia.webp", "img/siren.webp", "img/moon0.webp", "img/moon1.webp", "img/moon2.webp", "img/moon3.webp", "img/moon4.webp", "img/moon5.webp", "img/icon-176.webp"];
// On a slow or patchy connection, wait this long for the network before using the copy saved on this device.
const WAIT_MS = 2500;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('bodylore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

function save(req, res) { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }
const saved = (req) => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true }));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !/^\/(bodylore|assets)\//.test(u.pathname)) return;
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
