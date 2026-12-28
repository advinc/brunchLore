/* BoneLore offline cache. Stores the app's own files on this device so it works without a connection. */
const CACHE = 'bonelore-v57';
const PEOPLE = 'agnesi archimedes aryabhata banneker cantor descartes erdos euclid euler fermat fibonacci gauss germain ishango johnson khayyam khwarizmi kovalevskaya leibniz lovelace newton noether ramanujan riemann tao turing zu'.split(' ');
const FILES = ['./', 'index.html', 'compact.html', 'compact.css?v=11', 'home-compact.js?v=6', 'support/', '/assets/one-page.css', '/assets/lore-voice.js', '/assets/access.js?v=1', '/assets/fold-all.js?v=2', 'style.css?v=26', 'a11y.css?v=4', 'a11y.js?v=3', 'windowed.js', 'gc.js', 'welcome.css?v=1', 'welcome.js?v=1', 'app.js?v=32', 'ask.js?v=1', 'engine.js?v=22', 'data-books.js?v=22', 'data-content.js?v=22', 'data-wonders.js?v=21', 'img/people/list.js', 'crossroads.js?v=22', 'wonders.js?v=22', 'premium.js?v=23', 'data-game.js?v=21', 'game.js?v=26', 'data-daily.js?v=21', 'home.js?v=24', 'lib/math.js', 'lib/katex.min.js', 'lib/katex.min.css', ...['AMS-Regular', 'Caligraphic-Bold', 'Caligraphic-Regular', 'Fraktur-Bold', 'Fraktur-Regular', 'Main-Bold', 'Main-BoldItalic', 'Main-Italic', 'Main-Regular', 'Math-BoldItalic', 'Math-Italic', 'SansSerif-Bold', 'SansSerif-Italic', 'SansSerif-Regular', 'Script-Regular', 'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular', 'Typewriter-Regular'].map((f) => `lib/fonts/KaTeX_${f}.woff2`), ...PEOPLE.map((p) => `img/people/${p}.jpg`), 'icon-192.png', 'manifest.webmanifest'];
// Files every -Lore page shares, saved here too so the mic button, Expand All and the help page work offline.
const SHARED = ['/assets/one-page.css', '/assets/lore-voice.js', '/assets/fold-all.js', '/assets/access.js'];
// On a slow or patchy connection, wait this long for the network before using the copy saved on this device.
const WAIT_MS = 2500;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('bonelore-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

function save(req, res) { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }
// A page that is not saved (the calculator how-to, for example) opens BoneLore itself while there is not a connection.
const away = (req) => (req.mode === 'navigate' ? Response.redirect(new URL(req.url).pathname.startsWith('/bonelore/calculators') ? '/bonelore/#calculators' : '/bonelore/') : Response.error());
const saved = (req) => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true }));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith('/bonelore/') || SHARED.includes(u.pathname))) return;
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
      .catch(() => { clearTimeout(timer); saved(req).then((r) => { if (r) finish(r); else if (!settled) { settled = true; done(away(req)); } }); });
  }));
});
