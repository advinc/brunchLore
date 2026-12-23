/* This address moved to /backyardlore/. This worker replaces the old one, clears its saved copies and removes itself.
   What visitors saved (sightings, notes) lives in localStorage, which this file never touches. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith('beastlore-web-')).map((k) => caches.delete(k))))
  .then(() => self.registration.unregister())
  .then(() => self.clients.matchAll({ type: 'window' }))
  .then((cs) => cs.forEach((c) => { if (new URL(c.url).pathname.startsWith('/beastlore/')) c.navigate(c.url).catch(() => {}); }))); });
