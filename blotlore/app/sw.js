// Keeps BlotLore on this device so it works without the internet. It never sees anyone's writing: the page doesn't ask the network for anything that holds it.
const CACHE = 'blotlore-app-9b2984b02b', FILES = ["./","app.css?v=9b2984b02b","main.js?v=9b2984b02b","worker.js?v=9b2984b02b","data/rulebook.json?v=9b2984b02b","data/words.json?v=9b2984b02b","data/emoji-names.json?v=9b2984b02b","inter-latin.woff2","space-grotesk-700-latin.woff2","icons/icon-32.png","icons/icon-96.png","manifest.webmanifest","notices.txt"], SCOPE = new URL('./', self.location).href;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('blotlore-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'now') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(SCOPE)) return;
  const page = r.mode === 'navigate' && /^(index\.html)?$/.test(r.url.slice(SCOPE.length).replace(/[?#].*/, ''));
  e.respondWith((async () => (await (page ? (await caches.open(CACHE)).match('./') : caches.match(r))) || fetch(r))());
});
