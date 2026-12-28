/* BowerLore offline cache. Stores the app's own files on this device so it works without a connection. */
const CACHE = 'bowerlore-v11';
const FILES = ["./", "compact.html", "manifest.webmanifest", "classic.css?v=4", "compact.css?v=4", "img/forest-head.webp", "img/sticks.webp", "img/forest.jpg", "img/t/today.webp", "img/t/yardlore.webp", "img/t/toolbox.webp", "img/t/look.webp", "img/t/plus.webp", "data/state-standards.json?v=3", "data/florida-species.json?v=3", "play/data/start.json?v=3", "play/play.css?v=4", "play/compact.css?v=3", "play/core.js?v=3", "play/compact.js?v=3", "play/rooms.js?v=3", "play/weather.js?v=3", "play/tools.js?v=3", "play/wonders.js?v=3", "play/more.js?v=3", "play/comfort.css?v=3", "icon-192.png", "icon-maskable-512.png", "support/", "states/", "/bloomlore/guide/fonts/sans.woff2", "/bloomlore/guide/fonts/serif.woff2", "play/test.js?v=3", "play/data/grade-k.json?v=3", "play/data/grade-1.json?v=3", "play/data/grade-2.json?v=3", "play/data/grade-3.json?v=3", "play/data/grade-4.json?v=3", "play/data/grade-5.json?v=3", "play/data/grade-6.json?v=3", "play/data/grade-7.json?v=3", "play/data/grade-8.json?v=3", "play/data/grade-9.json?v=3", "play/data/grade-10.json?v=3", "play/data/grade-11.json?v=3", "play/data/grade-12.json?v=3", "/assets/one-page.css?v=1", "/assets/one-page.js?v=1", "/assets/lore-app.css?v=3", "/assets/lore-app.js?v=1", "/assets/lore-voice.js", "/assets/lore-hint.js?v=1", "/assets/access.js?v=1", "/assets/fold-all.js?v=2", "/assets/lore-plus.js?v=6"];
// On a slow or patchy connection, wait this long for the network before using the copy saved on this device.
const WAIT_MS = 2500;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('bowerlore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

function save(req, res) { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }
// Only this app's own copies: the other -Lore sites keep theirs beside it.
const saved = (req) => caches.open(CACHE).then((c) => c.match(req).then((r) => r || c.match(req, { ignoreSearch: true })));
// Offline, a page that was never saved opens BowerLore instead of the browser's error.
const home = (req) => req.mode === 'navigate' ? caches.open(CACHE).then((c) => c.match('./')) : undefined;

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !/^\/(bowerlore|assets|bloomlore\/guide\/fonts)\//.test(u.pathname)) return;
  const net = fetch(req).then((r) => save(req, r));
  e.waitUntil(net.catch(() => {}));
  // Everything else: the newest copy from the network, unless it is slow or offline, then the saved copy.
  e.respondWith(new Promise((done) => {
    let settled = false;
    const finish = (r) => { if (!settled && r) { settled = true; done(r); } };
    const timer = setTimeout(() => saved(req).then(finish), WAIT_MS);
    net.then((r) => { clearTimeout(timer); finish(r); })
      .catch(() => { clearTimeout(timer); saved(req).then((r) => r || home(req)).then((r) => { if (r) finish(r); else if (!settled) { settled = true; done(Response.error()); } }); });
  }));
});

// A tap on the timer's notice brings BowerLore back.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((all) => { const w = all.find((c) => c.url.includes('/bowerlore/')); return w ? w.focus() : self.clients.openWindow('./#timer'); }));
});
