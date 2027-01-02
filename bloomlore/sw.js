/* BloomLore offline cache. Stores the guide's own files on this device so it works without a connection. A new guide/app.js or app.css that no longer fits the saved pages needs a new file name.
   It only manages its own caches. Anything the visitor saves lives in the browser's localStorage, which this file never touches. */
const PREFIX = 'bloomlore-web-', CACHE = PREFIX + 'v18', PHOTOS = PREFIX + 'photos'; // bump the number when the files change; the photo cache stays across versions
const FILES = ['./', 'compact.html', 'brunchlore.webp', 'guide/app.css?v=5', 'guide/compact.css?v=5', 'guide/core.js?v=2', 'guide/app.js?v=6', 'guide/welcome.js?v=1', 'guide/index.json', 'guide/plants.json', 'guide/lore.json', 'guide/credits.json', 'guide/home-collage.webp', 'guide/fonts/sans.woff2', 'guide/fonts/serif.woff2', 'manifest.webmanifest', 'icon-192.png', 'sample-log.csv', 'style.css', 'support/'];
const SHARED = ['/assets/lore-plus.js?v=6', '/assets/lore-voice.js?v=1', '/assets/lore-hint.js?v=1', '/assets/access.js?v=1', '/assets/one-page.css?v=1']; // the site's own shared files these pages use. One that is missing never stops the install.
const WAIT_MS = 2500; // on a slow connection, wait this long before using the saved copy
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))).then(() => Promise.all(SHARED.map((f) => c.add(f).catch(() => {}))))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE && k !== PHOTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const save = (name, req, res) => { if (res.ok) { const copy = res.clone(); caches.open(name).then((c) => c.put(req, copy)).catch(() => {}); } return res; };
self.addEventListener('fetch', (e) => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith('/bloomlore/') || SHARED.some((f) => f.split('?')[0] === u.pathname))) return;
  if (/\/guide\/(?:thumbs|photos|shots|scenes)\//.test(u.pathname)) {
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
