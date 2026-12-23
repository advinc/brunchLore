/* BloomLore offline cache. Stores the guide's own files on this device so it works without a connection.
   It only manages its own caches. Anything the visitor saves lives in the browser's localStorage, which this file never touches. */
const PREFIX = 'bloomlore-web-', CACHE = PREFIX + 'v10', PHOTOS = PREFIX + 'photos'; // bump v1 when the files change; the photo cache stays across versions
const FILES = ['./', 'compact.html', 'guide/compact.css', 'guide/compact.js', 'guide/index.json', 'guide/fonts/sans.woff2', 'guide/fonts/serif.woff2', 'guide/guide.css', 'guide/guide.js', 'guide/guide.json', 'guide/credits.json', 'guide/lore.json', 'manifest.webmanifest', 'icon-192.png', 'style.css', 'support/'];
const WAIT_MS = 2500; // on a slow connection, wait this long before using the saved copy
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE && k !== PHOTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const save = (name, req, res) => { if (res.ok) { const copy = res.clone(); caches.open(name).then((c) => c.put(req, copy)).catch(() => {}); } return res; };
self.addEventListener('fetch', (e) => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith('/bloomlore/'))) return;
  if (/\/guide\/(?:thumbs|photos|shots)\//.test(u.pathname)) {
    // Photos: the saved copy at once, refreshed in the background; offline, a large photo falls back to its small copy.
    const net = fetch(req).then((r) => save(PHOTOS, req, r));
    e.waitUntil(net.catch(() => {}));
    e.respondWith(caches.match(req).then((hit) => hit || net.catch(() => caches.match(u.href.replace('/photos/', '/thumbs/').replace('.jpg', '.webp')).then((t) => t || Response.error()))));
    return;
  }
  // Everything else: the newest copy from the network, unless it is slow or offline, then the saved copy.
  const net = fetch(req).then((r) => save(CACHE, req, r));
  e.waitUntil(net.catch(() => {}));
  const saved = () => caches.match(req, { ignoreSearch: true });
  e.respondWith(Promise.race([net.catch(() => null), new Promise((ok) => setTimeout(ok, WAIT_MS)).then(saved)])
    .then((r) => r || saved()).then((r) => r || net));
});
