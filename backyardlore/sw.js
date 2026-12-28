/* BackyardLore offline cache. Stores the guide's own files on this device so it works without a connection.
   It only manages its own caches. Anything the visitor saves lives in the browser's localStorage and IndexedDB, which this file never touches. */
const PREFIX = 'backyardlore-web-', CACHE = PREFIX + 'v4', PHOTOS = PREFIX + 'photos'; // bump this when the files change; the photo cache stays across versions
const FILES = ['./', 'compact.html', 'classic.css?v=4', 'compact.css?v=4', 'extras.css?v=2', 'extras.js?v=2', 'tour.js?v=1', 'compact.js?v=8', 'manifest.webmanifest', 'data/guide.json', 'data/lore.json', 'data/credits.json', 'fonts/fraunces-latin.woff2', '/bloomlore/guide/fonts/sans.woff2', '/bloomlore/guide/fonts/serif.woff2', '/assets/fonts/inter-latin.woff2', 'img/icon-104.webp', 'img/icon-48.png', 'img/icon-192.png', 'img/planet.webp', 'img/ocean.webp', 'img/sand.webp', 'style.css?v=3', 'support/', 'privacy/', '/assets/one-page.css?v=1', '/assets/lore-voice.js', '/assets/lore-hint.js?v=1', '/assets/access.js?v=1'];
const SHARED = FILES.filter((f) => f[0] === '/').map((f) => f.split('?')[0]); // the few files this guide uses from other folders
const WAIT_MS = 2500; // on a slow connection, wait this long before using the saved copy
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE && k !== PHOTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const save = (name, req, res) => { if (res.ok) { const copy = res.clone(); caches.open(name).then((c) => c.put(req, copy)).catch(() => {}); } return res; };
self.addEventListener('fetch', (e) => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith('/backyardlore/') || SHARED.includes(u.pathname))) return;
  if (/\/img\/(?:web|thumbs|photos|tracks)\//.test(u.pathname)) {
    // Photos: the saved copy at once, refreshed in the background; offline, a large photo falls back to its small copy.
    const net = fetch(req).then((r) => save(PHOTOS, req, r));
    e.waitUntil(net.catch(() => {}));
    e.respondWith(caches.match(req).then((hit) => hit || net.catch(() => caches.match(u.href.replace('/web/', '/thumbs/')).then((t) => t || Response.error()))));
    return;
  }
  // Everything else: the newest copy from the network, unless it is slow or offline, then the saved copy.
  const net = fetch(req).then((r) => save(CACHE, req, r));
  e.waitUntil(net.catch(() => {}));
  const saved = () => caches.match(req, { ignoreSearch: true });
  e.respondWith(Promise.race([net.catch(() => null), new Promise((ok) => setTimeout(ok, WAIT_MS)).then(saved)])
    .then((r) => r || saved()).then((r) => r || net));
});
