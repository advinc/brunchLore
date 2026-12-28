/* BeforeLore offline copy. Keeps the app's own files in this browser so it works without a connection. */
const CACHE = 'beforelore-58637682';
const FILES = ["./", "fonts/HankenGrotesk.ttf", "fonts/JosefinSans.ttf", "fonts/fonts.css", "img/apple-touch-icon.png", "img/brunchlore.webp", "img/icon-192.png", "img/icon-512.png", "img/icon-dark-192.png", "img/icon-maskable-512.png", "manifest.webmanifest", "photos/ask.webp", "photos/dates.webp", "photos/improve.webp", "photos/large/ask.webp", "photos/large/dates.webp", "photos/large/project.webp", "photos/large/proof.webp", "photos/large/sam.webp", "photos/large/settings.webp", "photos/large/tickets.webp", "photos/project.webp", "photos/proof.webp", "photos/sam.webp", "photos/settings.webp", "photos/tickets.webp", "privacy/", "support/"];
const WAIT_MS = 2500;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('beforelore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request, u = new URL(req.url), home = new URL('./', self.location);
  if (req.method !== 'GET' || u.origin !== home.origin || !u.pathname.startsWith(home.pathname)) return;
  const saved = () => caches.match(req, { ignoreSearch: true });
  const net = fetch(req).then((r) => { if (r.ok && !u.search) { /* a receipt code in the address is never kept */ const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; });
  e.waitUntil(net.catch(() => {}));
  // The newest copy from the network, unless it is slow or offline. Then the copy kept here.
  e.respondWith(new Promise((done) => {
    const timer = setTimeout(() => saved().then((r) => r && done(r)), WAIT_MS);
    net.then((r) => { clearTimeout(timer); done(r); }).catch(() => { clearTimeout(timer); saved().then((r) => done(r || Response.error())); });
  }));
});
