// Keeps BeatLore on the device. The page itself is kept at once; a big part is kept the first time it's used, or all of them when someone asks.
// It only ever answers for BeatLore's own files.
const V='6018c2a304',FILES=["./","app.webmanifest","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","parts/loader-5eb3dd0b2e.js","parts/wasm-d139d1dc5c.js","parts/model-bde5691394.js","parts/words-a9eb1c96b6.js","parts/dancer-2a94c9fe79.js","parts/real-3d1aeae028.js","parts/eyes-9fa08cc914.js"],NAME='beatlore-'+V,HOME=new URL('./',self.registration.scope).href,url=f=>new URL(f,HOME).href,ALL=url('kept-all');
const mine=new Set(FILES.map(url)),big=f=>f.startsWith('parts/'),small=FILES.filter(f=>!big(f)),parts=FILES.filter(big);
const full=async c=>{for(const f of parts)if(!await c.match(url(f)))return false;return true};
async function keep(c,tell=()=>{}){let n=0;for(const f of parts){if(!await c.match(url(f)))await c.add(f);tell({n:Math.round(++n/parts.length*100)})}await c.put(ALL,new Response('1'))}
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(NAME);await c.addAll(small.map(f=>new Request(f,{cache:'reload'})));
  // parts an older version already has are carried over; someone who asked for everything keeps everything
  for(const k of await caches.keys())if(k.startsWith('beatlore-')&&k!==NAME){const o=await caches.open(k);for(const f of parts){const m=await o.match(url(f));if(m)await c.put(url(f),m)}if(await o.match(ALL))await keep(c)}})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('beatlore-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// The only thing BeatLore ever sends: a Stripe receipt code, to the checker that says whether it's still paid.
const paid=async code=>{if(!/^cs_(live|test)_[A-Za-z0-9]{10,250}$/.test(code))return{active:false};const r=await fetch('https://lore-check.brunchlore.workers.dev/check?s='+code,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw 0;return r.json()};
self.addEventListener('message',e=>{const p=e.ports[0];if(!p)return;if(e.data&&typeof e.data.plan==='string'){e.waitUntil(paid(e.data.plan).then(a=>p.postMessage(a),()=>p.postMessage({bad:true})));return}e.waitUntil(caches.open(NAME).then(async c=>{if(e.data==='kept?'){p.postMessage({done:await full(c)});return}if(e.data==='keep')try{await keep(c,m=>p.postMessage(m));p.postMessage({done:true})}catch{p.postMessage({bad:true})}}))});
self.addEventListener('fetch',e=>{const r=e.request,u=r.url.split(/[?#]/)[0];if(r.method!=='GET')return;
  const key=r.mode==='navigate'&&(u===HOME||u===HOME+'index.html')?HOME:mine.has(u)?u:null;if(!key)return;
  e.respondWith((async()=>{const c=await caches.open(NAME),m=await c.match(key);if(m)return m;const a=await fetch(r);if(a.ok&&key!==HOME)e.waitUntil(c.put(key,a.clone()).catch(()=>{}));return a})())});
