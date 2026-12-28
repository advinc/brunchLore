// Keeps this page's own files on the device, so it opens without a connection. build.mjs fills in the two lists.
// Checking a name still needs the internet: the US list and everything on other sites is never answered from here,
// and nothing anyone types is kept. If a built file is edited by hand its fingerprint stops matching, and the
// browser keeps the older copy, so change the source and build again.
const FILES = {
  'look.js?v=086ae9dd7d': 'sha256-CGrp3X3m0gum9i5UjvTJ3+taa0R6XrTcVRFBRMPf+SQ=',
  'site.css?v=085452774f': 'sha256-CFRSd0+VMlFzdF/LwJ0l8vOJLjjfy4LkLc9jRNE4N8Y=',
  'view.js?v=0b9b43f06f': 'sha256-C5tD8G+n4JMImK+qjylGTkkjDaGnFrI46KLGnoY/Txg=',
  'config.js?v=ceeee79a53': 'sha256-zu7nmlMWLEbofNKgA8RYQFfzuu8VHx5f9Pzr+YOpYQU=',
  'registries.js?v=cffc17f53f': 'sha256-z/wX9T+j5/QHNKdSE/s7ot+x0n0/kGjz67qyBoTJaps=',
  'core.js?v=6614b34518': 'sha256-ZhSzRRgmF4PqERySXoyL298ai4HLyJodTjTOUwugH4w=',
  'lookup.js?v=2bfa29358c': 'sha256-K/opNYylc/031v47c7DBW0w2B0I+fnRydQUeD6dOdD4=',
  'plus.js?v=45e4bea0bd': 'sha256-ReS+oL0O1UwRITcWsUUO3ucKW9lFuLkwzq/9RstxsxQ=',
  'limit.js?v=1db1595414': 'sha256-HbFZVBRNqSpuxP2pU6Jgh4eY1cDBXu513LY4ZX7BJps=',
  'app.js?v=01f0e4b7c1': 'sha256-AfDkt8H2o64C7MYA/MyXrdYvQnEXPqYDFE5Cgkh+cok=',
  'ideas.js?v=ce0fd94713': 'sha256-zg/ZRxNKZfaA9m/67FkO/5PqoldqL1uUmIRbizDgxVQ=',
  'site.js?v=aea8b01198': 'sha256-rqiwEZhUz/IK/th+OO1sZD+YVzlG8ak4Djo4lx4vTdw=',
  'offline.js?v=85d4d41fb5': 'sha256-hdTUH7WGUuBdTmLQl18lJL3zqnbMmklbZEttc1d27Zw=',
  'voice.js?v=933d8038d2': 'sha256-kz2AONKPUKSCwdoCRlHCkr89AoMktgaQbpItYZNDmIA=',
  'welcome.js?v=e12f3ea012': 'sha256-4S8+oBI5FCdcqtLFJEgInG3w0SUk3VyO6dufHY45U3s=',
  './': 'sha256-FzaE6/L0a9ODkFjf8Ofv8W2FohKLYLYedHWEnuR7td0=',
  'names.js': 'sha256-Hd4rQAIF9akTAawrY+sVKjlKeoNBjNhTQnXoS+1jnQU=',
  'icon.png': 'sha256-r/zK87szz0O0zYw6/e90jxEY7bAxFqrJGfmPURWfKuo=',
  'icon-dark.png': 'sha256-aASD1hY90UtA5tXdFbh/z2RR79KmZgpybsoF1sVfzOU=',
  'icon-64.png': 'sha256-XfEXYb0QAEJ/XnjbwGlKlVA7nMcVojowFb0mDZlGYzI=',
  'icon-dark-64.png': 'sha256-E494nzkDu+wpHWEI3xdFNXfPigLRctmOvqYPiRKAKmg=',
  'icon-180.png': 'sha256-hGjV81XEj+G+SxSDMf0UL12PPUX+LRt0JCfluUbMDkc=',
  'icon-192.png': 'sha256-By/WAC+ZZ77lxlNId9+3rKJdK2t6j/JLvcuF4aVbTS8=',
  'manifest.webmanifest': 'sha256-pfNyXnOw0+LQT7Nqmjtz+AazotrVkl1IXwTdHUkA174=',
  'brunchlore.webp': 'sha256-YPqnsrlYBqJpGLIVsQitgR1KbO1DchIxprC1E/y2xzs=',
  'art/barrel.webp': 'sha256-nBpvWkFBwW34teqSIPUue98tmnpsnfvK8BuehoNowCs=',
  'art/cap.webp': 'sha256-YcA8UK1T/oPUBfocHDV7zC4OBacx5rNgTBA50TdgTQA=',
  'art/dots.webp': 'sha256-DjEbrU0grvcMZFGikA2beL3AhHnN3RZw7OtRfGPDUxM=',
  'art/glass.webp': 'sha256-EYIBXfd1ZgXI7otSvR5/PLKZqS1XlS211VSRrUcBnSI=',
  'art/lid.webp': 'sha256-kt7ZJhdAK9txLVOXcdwutg95ZzZucki8q6/xhCwElQs=',
  'art/plan.webp': 'sha256-yofrMPmVASbcpqHhDqGKnM3TM2CIdHXICx2e5ziZbO8=',
  'art/sheet.webp': 'sha256-5I9mghe7OzxgIJd4e/z+IyXvl0KXJ83Qfic/25VUqCU=',
  'art/sign.webp': 'sha256-8rbl4ub6lAMecpncAlvDhMf6WF+RX3LjJL4aAvCf/zk='
};   // address: fingerprint
const WORDS = {
  'origins.js': 'sha256-qfCjYv0xFE3qHFr88fe7s5DuDc2Q3WgGgI/pqXa7nw8='
};   // the big word list, saved once a tool needs it or the page is on the Home Screen
const CACHE = 'bilklore-page-06e96b5489', WORDS_CACHE = 'bilklore-words-d3bb7df1c5';
const WAIT_MS = 3000;   // on a slow connection, how long to wait for the newest page before opening the saved one

// The fingerprint keeps a file from an older version out while a new one is still spreading. Then the browser tries again later.
const get = (path, mark) => fetch(path, { cache: 'reload', integrity: mark }).then(r => { if (!r.ok) throw new Error(path + ' ' + r.status); return r; });
async function save(name, files) {
  const all = await Promise.all(Object.entries(files).map(async ([path, mark]) => [path, await get(path, mark)])), cache = await caches.open(name);
  await Promise.all(all.map(([path, r]) => cache.put(path, r)));
}
const saved = async (name, path) => (await caches.open(name)).match(path);

self.addEventListener('install', e => e.waitUntil(save(CACHE, FILES).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('bilklore-') && k !== CACHE && k !== WORDS_CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

async function words() {
  const [path] = Object.keys(WORDS);
  const have = await saved(WORDS_CACHE, path); if (have) return have;
  await save(WORDS_CACHE, WORDS); return saved(WORDS_CACHE, path);
}
self.addEventListener('message', e => { if (e.data === 'words') e.waitUntil(words().catch(() => {})); });

// The newest page when it answers in time, otherwise the saved one. Its scripts carry their version in the address,
// so a page never runs with the scripts of another version.
async function page(req) {
  const net = fetch(req), late = new Promise(ok => setTimeout(ok, WAIT_MS));
  const r = await Promise.race([net.catch(() => null), late]);
  if (r && r.ok) return r;
  return await saved(CACHE, './') || net;
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), here = new URL('./', self.location);
  if (e.request.method !== 'GET' || u.origin !== here.origin || !u.pathname.startsWith(here.pathname)) return;
  const path = u.pathname.slice(here.pathname.length) + u.search;
  if (e.request.mode === 'navigate') { if (/^(index\.html)?(\?|$)/.test(path)) e.respondWith(page(e.request)); return; }
  if (path in WORDS) e.respondWith(words().catch(() => fetch(e.request)));
  else if (path in FILES) e.respondWith(saved(CACHE, path).then(r => r || fetch(e.request)));
});
