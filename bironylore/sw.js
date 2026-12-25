// Keeps the app, and BrunchLore's cards once they've been used, so it opens without a connection.
const CACHE = "bironylore-v4";
const FILES = ["./", "look.css", "app.js", "lore.js", "deck.js", "plans.js", "plus.js", "config.js", "board.js", "scrub.js", "house.json", "share.js", "manifest.webmanifest", "icons/icon-192.png", "icons/small.webp", "icons/toast.webp",
  "fonts/inter-latin.woff2", "fonts/space-grotesk-700-latin.woff2", "fonts/shrikhand-latin.woff2"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => n.startsWith("bironylore-") && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
// Network first, so changes show up right away; the saved copy is for when there's no connection.
self.addEventListener("fetch", (event) => {
  const { method, url } = event.request;
  const ours = url.startsWith(self.registration.scope) || url === "https://brunchlore.com/feed.json";
  if (method !== "GET" || !ours) return;
  event.respondWith(fetch(event.request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      // What someone shared to the app is in the address, so it is never kept.
      if (!new URL(url).search) event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
    }
    return response;
  }).catch(() => caches.match(event.request, { ignoreSearch: true }).then((saved) => saved ?? Response.error())));
});
