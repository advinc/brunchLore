// Keeps the app, and BrunchLore's cards once they've been used, so it opens without a connection.
// Only the front page's pictures are saved up front. The rest, and the long lists of museums, are kept as they're seen, and a painting that
// wasn't seen yet leaves its frame empty until there's a connection.
const CACHE = "bironylore-v45";
const CARDS = "https://brunchlore.com/feed.json";
const EMPTY = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"/>';
const FILES = ["./", "index.html", "look.css", "app.js", "lore.js", "deck.js", "search.js", "pages.js", "featured.json", "config.js", "native.js", "welcome.js", "board.js", "made.js", "plus.js", "paywall.js", "gate.js", "paywall.css", "scrub.js", "house.json", "summaries.json", "share.js", "stamps.js", "gallery.js", "curtain.js", "cords.js", "rooms.js", "alone.js", "access.js", "views.js", "compact.js", "rail.js", "drape.js", "art/list.js", "art/names.js", "art/tall.js", "art/scenes.js", "art/shows.js",
  "art/twain.webp", "art/scenes/home.webp", "art/whole/home.webp", "art/whole/plato.webp", "art/whole/aristotle.webp", "art/whole/sophocles.webp", "art/whole/epimenides.webp", "art/whole/hurston.webp", "art/whole/voltaire.webp", "art/whole/socrates.webp", "art/whole/shakespeare.webp",
  "art/scenes/twain.webp", "art/scenes/socrates.webp", "art/scenes/shakespeare.webp", "art/scenes/voltaire.webp",
  "art/gallery/curtain.webp", "art/gallery/frame.webp", "art/gallery/o-candles.webp", "art/gallery/o-cap.webp", "art/gallery/o-cup.webp", "art/gallery/o-grip.webp", "art/gallery/o-hand.webp", "art/gallery/o-man.webp", "art/gallery/o-pages.webp", "art/gallery/o-palm.webp", "art/gallery/o-picture.webp", "art/gallery/o-plato.webp", "art/gallery/o-poppy.webp", "art/gallery/o-roses.webp", "art/gallery/o-sky.webp", "art/gallery/o-twig.webp", "art/gallery/o-wife.webp", "art/gallery/p-shakespeare.webp", "art/gallery/p-socrates.webp", "art/gallery/p-voltaire.webp",
  "manifest.webmanifest", "icons/icon-192.png", "icons/small.webp", "icons/toast.webp",
  "logic/index.html", "logic/logic.css", "logic/logic.js", "logic/lessons.js", "logic/fallacies.js", "logic/biases.js", "logic/rhetoric.js", "logic/spot.js", "logic/game.js", "logic/books.js",
  "greats/index.html", "greats/greats.css", "greats/greats.js", "greats/find.js", "greats/people.json", "greats/everyone.json", "greats/lines.json", "greats/books.json",
  "irony/index.html", "irony/quiz.js", "irony/questions.js", "paradoxes/index.html", "read.css",
  "museums/index.html", "museums/museums.css", "museums/museums.js", "museums/globe.js", "museums/globe.webp", "museums/coast.bin", "museums/places/index.json", "museums/places/spots.bin", "museums/places/kinds.txt", "museums/sky.js", "museums/sky.json",
  "play/index.html", "play/play.css", "play/play.js", "play/rules.js", "play/sets.js", "play/lore.json",
  "fonts/pinyon-latin.woff2", "fonts/cormorant-latin-wght-normal.woff2", "fonts/cormorant-latin-wght-italic.woff2",
  "fonts/cormorant-latin-ext-wght-normal.woff2", "fonts/cormorant-latin-ext-wght-italic.woff2"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE)
    // The cards come from the rest of the site, so the app still installs when only they can't be reached.
    .then((cache) => Promise.all([cache.addAll(FILES), cache.add(CARDS).catch(() => {})])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => n.startsWith("bironylore-") && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
// Network first, so changes show up right away; the saved copy is for when there's no connection.
self.addEventListener("fetch", (event) => {
  const { method, url } = event.request;
  const ours = url.startsWith(self.registration.scope) || url === CARDS;
  if (method !== "GET" || !ours) return;
  event.respondWith(fetch(event.request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      // What someone shared to the app is in the address, so it is never kept.
      if (!new URL(url).search) event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
    }
    return response;
  }).catch(async () => {
    // A page can be asked for by its folder, and it's saved by its file.
    const { origin, pathname } = new URL(url), file = pathname.endsWith("/") ? `${origin}${pathname}index.html` : url;
    return await caches.match(event.request, { ignoreSearch: true }) ?? await caches.match(file, { ignoreSearch: true })
      ?? (pathname.includes("/art/") && file.endsWith(".webp") ? new Response(EMPTY, { headers: { "content-type": "image/svg+xml" } }) : Response.error());
  }));
});
