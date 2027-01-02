/* BricoLore offline cache. Stores the app's own files on this device so it works without a connection. */
const CACHE = 'burrowlore-v10';
const FILES = ["./", "classic.css?v=2", "look.js?v=3", "weather-compact.js?v=1", "manifest.webmanifest", "play/content.json?v=2", "play/play.css?v=3", "compact.html", "compact.css?v=3", "play/compact.js?v=1", "play/compact.css?v=3", "/assets/one-page.css?v=1", "/assets/one-page.js?v=1", "audio/voice.json", "audio/star-chime.mp3", "/assets/lore-app.css?v=3", "/assets/lore-app.js?v=1", "/assets/lore-voice.js", "/assets/lore-hint.js?v=1", "/assets/access.js?v=1", "play/core.js?v=2", "play/captions.js?v=1", "play/little.js?v=2", "play/earth.js?v=2", "play/sky.js?v=2", "play/music.js?v=2", "play/night.js?v=2", "play/big.js?v=2", "play/boards.js?v=2", "play/grown.js?v=2", "img/app/cloud-a.webp", "img/app/cloud-b.webp", "img/app/cloud-c.webp", "img/app/meadow.webp", "img/app/garden-wide.webp", "img/app/garden-tall.webp", "img/app/garden-long.webp", "img/app/soil.jpg", "data/weather.json", "data/short-words.json", "support/", "/assets/fold-all.js?v=2", "img/t/big-kids.webp", "img/t/burrow.webp", "img/t/garden.webp", "img/t/grown-ups.webp", "img/t/languages.webp", "img/t/make.webp", "img/t/music.webp", "img/t/play.webp", "img/t/private.webp", "img/t/rhymes.webp", "img/t/see.webp", "img/t/sky.webp", "img/t/up.webp", "img/t/weather.webp", "img/app/moon.webp", "img/app/on-letters.webp", "img/app/on-numbers.webp", "img/app/on-shapes.webp", "img/app/on-guess.webp", "img/app/on-trace.webp", "img/app/on-experiments.webp"];
// On a slow or patchy connection, wait this long for the network before using the copy saved on this device.
const WAIT_MS = 2500;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('burrowlore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

function save(req, res) { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }
const saved = (req) => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true }));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !/^\/(burrowlore|assets)\//.test(u.pathname)) return;
  // Music and the voice are big and arrive in pieces, so the browser fetches those itself.
  if (u.pathname.startsWith('/burrowlore/audio/') && !/voice\.json$|star-chime\.mp3$/.test(u.pathname)) return;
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
