/* BodyLore offline cache. Stores the app's own files on this device so it works without a connection. */
const CACHE = 'bodylore-v16';
const FILES = ["./", "compact.html", "classic.css?v=4", "compact.css?v=6", "art.css?v=2", "sky.css?v=1", "sky.js?v=1", "img/sky/lh95.webp", "img/sky/hudf.webp", "access.css?v=2", "start.css?v=1", "play/size.js?v=1", "manifest.webmanifest", "play/core.js?v=6", "play/welcome.js?v=3", "play/rooms.js?v=6", "play/figure.js?v=6", "play/play.css?v=6", "play/content.json?v=6", "data/lore-library.json", "data/wonders.json?v=5", "img/w/t/parthenon.webp", "img/w/t/boxers.webp", "img/w/t/discobolus.webp", "img/w/t/writer.webp", "img/w/t/weights.webp", "img/w/t/stadium.webp", "img/w/t/nimes.webp", "/assets/lore-app.css?v=3", "/assets/lore-app.js?v=1", "/assets/one-page.css?v=1", "/assets/one-page.js?v=1", "/assets/fold-all.js?v=2", "/assets/lore-voice.js", "/assets/lore-hint.js?v=1", "/assets/access.js?v=1", "/assets/lore-plus.js?v=6", "img/ares.webp", "img/athena.webp", "img/aphrodite.webp", "img/hermes.webp", "img/artemis.webp", "img/hygieia.webp", "img/siren.webp", "img/moon0.webp", "img/moon1.webp", "img/moon2.webp", "img/moon3.webp", "img/moon4.webp", "img/moon5.webp", "img/icon-176.webp", "img/t/coach.webp", "img/t/couple.webp", "img/t/devices.webp", "img/t/games-stadium.webp", "img/t/wonders.webp", "img/t/install.webp", "img/t/library.webp", "img/t/log.webp", "img/t/night.webp", "img/t/plus-laurel.webp", "img/t/practices.webp", "img/t/private.webp", "img/t/remember.webp"];
// On a slow or patchy connection, wait this long for the network before using the copy saved on this device.
const WAIT_MS = 2500;
// Nice to have offline, but BodyLore still installs if one of these is missing: the lettering Android uses, the paintings and the help pages.
const EXTRA = ["/bloomlore/guide/fonts/sans.woff2", "/bloomlore/guide/fonts/serif.woff2", "support/", "exercises/", "style.css", "icon-192.png", "icon-512.png", "apple-touch-icon.png", ...["banting", "hercules-lion", "milo-meynier", "pollice-verso", "pythagoreans-sunrise", "wrath-achilles", "zurkhaneh"].map((n) => `img/lore/${n}.webp`), ...["pantheon", "parthenon-west", "caryatids-near", "psyche", "hephaestus", "epidaurus", "stadium", "nimes", "sounion", "winds", "writer", "pont-du-gard", "colosseum"].map((n) => `img/w/${n}.webp`)];
const fresh = (u) => new Request(u, { cache: 'reload' });   // never an old copy from the browser's own cache
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map(fresh)).then(() => Promise.all(EXTRA.map((u) => c.add(fresh(u)).catch(() => {}))))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('bodylore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

function save(req, res) { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }
// Only BodyLore's own cache is read: the other apps on this site keep their own copies of the shared files. A page that was never saved opens the Sky.
const saved = (req) => caches.open(CACHE).then((c) => c.match(req).then((r) => r || c.match(req, { ignoreSearch: true })).then((r) => r || (req.mode === 'navigate' ? Response.redirect(new URL('./', location.href).href) : undefined)));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !/^\/(bodylore|assets|bloomlore\/guide\/fonts)\//.test(u.pathname)) return;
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
