/* Saved-data keys keep the old 'beastlore.' name, so visitors don't lose their sightings. */
/* BackyardLore on the web, hash-routed. Classic shows the app's five tabs. Compact is one page of rows, and the open row holds the current view.
   Sightings live in this browser only: the words in localStorage, new photos in IndexedDB. Nothing is sent anywhere.
   The other games, badges, Ask and About are in extras.js. */
(() => {
'use strict';
const BASE = new URL('.', document.currentScript && document.currentScript.src ? document.currentScript.src : location.href).href;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const smooth = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
const main = $('#main'), nbEl = $('#nb'), tabsEl = $('#tabs');
let G, L, CR, A, S, X;
const st = { q: '', cat: '', ans: [] };
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const TABS = [
  ['home', '⌂', 'Home', '#/'],
  ['guide', '▦', 'Field guide', '#/guide'],
  ['tracks', '⁂', 'Games', '#/tracks'],
  ['sight', '📓', 'Notebook', '#/notes'],
  ['lore', '❧', 'Lore', '#/lore'],
];
// Classic has the tab bar; Compact (body.one) is one page of rows in the same look.
const CL = !document.body.classList.contains('one');
TABS.forEach((t, k) => { t[1] = ['<svg class="ic" viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-5.5h4V20"/></svg>', '<svg class="ic" viewBox="0 0 24 24"><rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/></svg>', '<svg class="ic" viewBox="0 0 24 24"><circle cx="7" cy="9" r="2"/><circle cx="12" cy="6.500" r="2"/><circle cx="17" cy="9" r="2"/><path d="M12 12c-3 0-5.500 3-5.500 5.300 0 3 3 1.700 5.500 1.700s5.500 1.300 5.500-1.700C17.500 15 15 12 12 12z"/></svg>', '<svg class="ic" viewBox="0 0 24 24"><path d="M5 4h14v11l-5 5H5zM19 15h-5v5M8.500 8.500h7M8.500 12h5"/></svg>', '<svg class="ic" viewBox="0 0 24 24"><path d="M6 3h13v15H6.500A2.500 2.500 0 0 0 4 20.500V5a2 2 0 0 1 2-2zM19 18v3H6.500M8 3v15"/></svg>'][k]; });
// Lighter copies of img/photos: web/ at full size, thumbs/ 360 px wide for tiles and lists. The originals stay for the iPhone and iPad app.
const photo = id => `${BASE}img/web/${id}.webp`;
const thumb = id => `${BASE}img/thumbs/${id}.webp`;
// A new animal without lighter copies yet still shows its original photo.
// A picture that can't load, such as offline before it was saved, shows a plain color instead of a broken icon. It is asked for again once back online.
const PLAIN = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='3'%3E%3Crect width='4' height='3' fill='%23274a3a'/%3E%3C/svg%3E";
addEventListener('online', () => document.querySelectorAll('img[data-was]').forEach(i => { i.src = i.dataset.was; i.removeAttribute('data-was'); }));
document.addEventListener('error', e => { const i = e.target, m = i.tagName === 'IMG' && /\/img\/(?:web|thumbs)\/([^/]+)\.webp$/.exec(i.src); if (m) i.src = `${BASE}img/photos/${m[1]}.jpg`; else if (i.tagName === 'IMG' && i.src !== PLAIN) { i.dataset.was = i.src; i.src = PLAIN; } }, true);
const pic = u => CL || !u ? '' : ` style="--p:url('${u}')"`; // Compact puts a real photo behind buttons and headings
const trackImg = id => `${BASE}img/tracks/${id}.jpg`;

/* ---------- storage ---------- */
const KEY = 'beastlore.sightings', BEST = 'beastlore.tracks.best';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { toast('This browser could not save that. Its storage may be full.'); return false; } },
};
const best = { get: () => +(localStorage.getItem(BEST) || 0), set: v => { try { localStorage.setItem(BEST, v); } catch {} } };

// Photos of sightings are kept in IndexedDB, which has far more room than localStorage. Older sightings keep their photo in s.img.
const pics = new Map();
let picDB = null;
const openPics = () => new Promise(ok => {
  try {
    const q = indexedDB.open('backyardlore', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('photos');
    q.onerror = q.onblocked = () => ok();
    q.onsuccess = () => { picDB = q.result; const c = picDB.transaction('photos').objectStore('photos').openCursor();
      c.onerror = () => ok(); c.onsuccess = () => { const k = c.result; if (!k) return ok(); pics.set(k.key, URL.createObjectURL(new Blob([k.value], { type: 'image/jpeg' }))); k.continue(); }; };
  } catch { ok(); }
});
const putPic = async (id, blob) => { // true when the photo is safely stored; with no blob, the photo is removed
  if (!picDB) return false;
  const bytes = blob && await blob.arrayBuffer(); // plain bytes, because a private window in Safari can't store a blob
  return new Promise(ok => {
  try { const t = picDB.transaction('photos', 'readwrite'), o = t.objectStore('photos'); bytes ? o.put(bytes, id) : o.delete(id);
    t.oncomplete = () => { if (pics.has(id)) URL.revokeObjectURL(pics.get(id)); if (blob) pics.set(id, URL.createObjectURL(blob)); else pics.delete(id); ok(true); };
    t.onerror = t.onabort = () => ok(false);
  } catch { ok(false); }
  });
};
const imgOf = s => s.img || pics.get(s.id) || '';
const placeOf = s => s.place === 'No place noted' ? '' : s.place;

/* ---------- small helpers ---------- */
const toast = (t, ms = 5000) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), ms); };
const say = t => { $('#say').textContent = t; };
// Deleting takes two presses. The second can come at any time; moving away from the button cancels it.
const sure = (b, label, act) => { if (b.dataset.armed) return act(); b.dataset.armed = 1; b.textContent = 'Press again to delete'; say('Press again to delete'); b.addEventListener('blur', () => { delete b.dataset.armed; b.textContent = label; }, { once: true }); };
function sheet(title, html) { $('#dlgT').textContent = title; $('#dlgB').innerHTML = html; const d = $('#dlg'); if (!d.open) d.showModal(); d.scrollTop = 0; }
// A card that turns over. The side facing away is inert, so it can't be reached by touch reader or keyboard.
const flip = (cls, name, front, behind) => `<div class="flip ${cls}"><div class="in"><div class="fa">${front}<button class="hint" data-flip aria-label="Turn over: ${esc(name)}">Turn over</button></div><div class="ba" inert>${behind}<button class="lnk" data-flip aria-label="Turn back: ${esc(name)}">Turn back</button></div></div></div>`;
const card = (t, body, o = {}) => `<section class="card ${o.f ? 'f' : ''} ${o.w ? 'w' : ''}"><h2 class="ch"><button class="h" aria-expanded="${!o.f}">${esc(t)}<span aria-hidden="true">⌄</span></button></h2><div class="cb">${body}</div></section>`;
const pill = a => a.origin === 'invasive' ? '<span class="pill inv">INVASIVE</span>' : a.origin === 'introduced' ? '<span class="pill nn">NON-NATIVE</span>' : '<span class="pill">NATIVE</span>';
const fact = (k, v) => `<div class="fact"><small>${esc(k)}</small>${esc(v)}</div>`;
const ul = a => '<ul class="l">' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
const ext = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}<span aria-hidden="true"> ↗</span><span class="sr"> (opens a new tab)</span></a>`;
const NGSS = '<p class="mut">*NGSS is a registered trademark of WestEd. Neither WestEd nor the lead states and partners that developed the Next Generation Science Standards were involved in the production of this app, and they do not endorse it.</p>';
const fmtDate = t => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const animal = id => A.find(a => a.id === id);
const credit = id => { const c = CR.find(x => x.id === id); return c ? `<p class="credit">Photo: ${esc(c.artist)}, ${esc(c.license)}, ${ext(c.url, 'Wikimedia Commons')}</p>` : ''; };
const today = () => { const d = new Date(); return A[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % A.length]; }; // a new animal at midnight where you are
function nb(title, left = '', right = '') {
  if (!CL) { // the open row already carries the section's name, so only pages inside it get a title and a way back
    if (/^(who|ask)$/.test(st.view)) left = '';
    if (st.view === 'about') left = back('#/help', 'Help');
    nbEl.classList.toggle('bare', !left && !right);
  }
  nbEl.classList.toggle('sub', !!left);
  nbEl.innerHTML = `<span>${left}</span>${st.view === 'home' ? `<span class="t">${esc(title)}</span>` : `<${CL ? 'h1' : 'h3'} class="t" tabindex="-1">${esc(title)}</${CL ? 'h1' : 'h3'}>`}<span class="r">${right}</span>`;
}
const back = (href, label = 'Back') => `<a href="${href}"><span aria-hidden="true">‹ </span><span class="sr">Back to </span>${esc(label)}</a>`;
const foot = () => `<div class="foot"><p><b>On Android or a Chromebook? Use it right here in your browser, free.</b> ${CL ? 'Free iPhone, iPad and Apple Watch app coming soon to the App Store. ' : ''}BackyardLore is part of the BrunchLore™ family of Lore apps. You do not need an account, and there are not any ads or trackers.</p><nav class="flinks" aria-label="More links"><button class="lnk install" data-install>Install BackyardLore</button> <button class="lnk" data-tour>Take the walkthrough</button><a href="#/ask">Ask</a><a href="#/about">About and photo credits</a><a href="/backyardlore/animals/">Animals A to Z</a><a href="${BASE}support/">Support</a><a href="${BASE}privacy/">Privacy</a></nav></div>`;

/* ---------- views ---------- */
const V = {};

/* ---------- weather (Open-Meteo, asked for only when the visitor sets a place) ---------- */
const PK = 'beastlore.place', WK = 'beastlore.wx', WL = 'beastlore.wxlog', JK = 'beastlore.journal', SK = 'beastlore.skills';
const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { toast('This browser could not save that.'); return false; } };
const WMO = c => c === 0 ? ['☀️', 'Clear'] : c <= 2 ? ['⛅', 'Partly cloudy'] : c === 3 ? ['☁️', 'Overcast'] : c <= 48 ? ['🌫️', 'Fog'] : c <= 57 ? ['🌦️', 'Drizzle'] : c <= 67 ? ['🌧️', 'Rain'] : c <= 77 ? ['❄️', 'Snow'] : c <= 82 ? ['🌦️', 'Showers'] : ['⛈️', 'Thunderstorm'];
const wxLabel = w => w ? `${Math.round(w.temp)}°F, ${WMO(w.code)[1].toLowerCase()}, wind ${Math.round(w.wind)} mph` : '';
const hm = s => s ? new Date(s).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
const WXV = () => st.view === 'home' || st.view === 'wx' || (st.view === 'notes' && st.seg === 'weather'); // the views that show the weather
let wxBusy = false, wxPlaces = null;
async function loadWx(force) {
  const p = jget(PK, null); if (!p) return null;
  const c = jget(WK, null);
  if (!force && c && c.place === p.name && Date.now() - c.t < 30 * 6e4) return c;
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${p.lat.toFixed(2)}&longitude=${p.lon.toFixed(2)}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,is_day&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=1`;
  const d = await (await fetch(u)).json();
  const w = { t: Date.now(), place: p.name, temp: d.current.temperature_2m, code: d.current.weather_code, wind: d.current.wind_speed_10m, hum: d.current.relative_humidity_2m, day: d.current.is_day,
    hi: d.daily.temperature_2m_max[0], lo: d.daily.temperature_2m_min[0], sunrise: d.daily.sunrise[0], sunset: d.daily.sunset[0] };
  jset(WK, w); return w;
}
const freshWx = () => { const c = jget(WK, null); return c && Date.now() - c.t < 3 * 3600e3 ? c : null; };
function wxCard() {
  const p = jget(PK, null), w = p && jget(WK, null);
  const att = '<div class="att">Weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a>. Your place goes to them only to fetch the forecast.</div>';
  if (!p || wxPlaces) {
    return `<div class="wx" id="wx"><small>FIELD WEATHER</small><div class="h2" style="color:#fff">What's it like out there?</div>
      <p style="margin:2px 0 6px;color:#CFC6B4;font-size:0.875rem">Set your place to see the weather and which animals are likely out.</p>
      <form data-geo><input id="town" placeholder="Town or city, e.g. Tallahassee" autocomplete="address-level2" aria-label="Town or city"></form>
      <div class="places">${(wxPlaces || []).map((r, i) => `<button data-place="${i}">${esc(r.name)}${r.admin1 ? ', ' + esc(r.admin1) : ''} <span style="color:#9c927d">${esc(r.country || '')}</span></button>`).join('')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="gb" data-find>Find</button><button class="gl" data-locate><span aria-hidden="true">📍 </span>Use my location</button></div>${att}</div>`;
  }
  if (!w || w.place !== p.name) return `<div class="wx" id="wx"><small>FIELD WEATHER · ${esc(p.name.toUpperCase())}</small><p>Loading the weather…</p>${att}</div>`;
  const [ic, lab] = WMO(w.code);
  return `<div class="wx" id="wx"><small>FIELD WEATHER · ${esc(w.place.toUpperCase())}</small><span class="ic" aria-hidden="true">${ic}</span>
    <div class="tp">${Math.round(w.temp)}°</div><div style="font-weight:700">${lab}</div>
    <div class="row2"><span>H ${Math.round(w.hi)}° · L ${Math.round(w.lo)}°</span>${[['💨', 'Wind', Math.round(w.wind) + ' mph'], ['💧', 'Humidity', Math.round(w.hum) + '%'], ['🌅', 'Sunrise', hm(w.sunrise)], ['🌇', 'Sunset', hm(w.sunset)]].map(([e, k, v]) => `<span><span aria-hidden="true">${e}</span><span class="sr">${k}</span> ${v}</span>`).join('')}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="gb" data-logwx><span aria-hidden="true">＋ </span>Log weather</button><button class="gl" data-chplace>Change place</button><button class="gl" data-wxoff>Turn off</button></div>${att}</div>`;
}
function spotting(w) {
  if (!w) return [];
  const out = [], t = w.temp, c = w.code;
  if (c >= 95) out.push({ warn: 1, text: 'Thunderstorms. Watch from a window today. Lightning is the most dangerous animal out there.' });
  if (c >= 51 || w.hum > 85) out.push({ id: 'cuban-treefrog', why: 'Wet nights bring frogs out calling. Check porch lights.' });
  if (t >= 70 && c <= 2) out.push({ id: 'green-anole', why: 'Warm sun means lizards basking on fences and walls.' }, { id: 'american-alligator', why: 'Gators haul out on sunny banks to warm up.' });
  if (t >= 60 && t <= 88 && w.wind < 15 && c < 61) out.push({ id: 'monarch', why: 'Calm and mild, so butterflies work the flowers.' });
  if (w.wind < 20 && c < 95) out.push({ id: 'great-blue-heron', why: w.day ? 'Calm water is good fishing. Look along the edges.' : 'Herons often fish at dusk and dawn.' });
  if (t >= 70 && t <= 92 && w.day) out.push({ id: 'gopher-tortoise', why: 'Warm days bring tortoises out to graze near burrows.' });
  else if (t < 60) out.push({ id: 'gopher-tortoise', why: 'Too cool. Tortoises stay in their burrows, so look for burrow aprons instead.' });
  if (t < 50) out.push({ id: 'american-alligator', why: 'Cold gators sit very still in the water with only their snout showing.' });
  const seen = new Set(); return out.filter(x => x.warn || (!seen.has(x.id) && seen.add(x.id))).slice(0, 5);
}
const ring = (v, max, label, shown) => { const r = 26, C = 2 * Math.PI * r, f = Math.max(0, Math.min(1, max ? v / max : 0));
  return `<div class="ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#EFE6D2" stroke-width="7"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="#C9A04A" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f)}" transform="rotate(-90 32 32)"/><text x="32" y="38" text-anchor="middle">${shown ?? v}</text></svg><span class="sr">${shown ?? v} </span>${label}</div>`; };

const spotsHtml = w => w ? `<div class="eyb">Spotting forecast</div><div class="strip">${spotting(w).map(s => s.warn ? `<div class="spot warn"><b>Stay safe</b><span>${esc(s.text)}</span></div>` : `<a class="spot" href="#/animal/${s.id}"><img src="${thumb(s.id)}" alt=""><div><b>${esc(animal(s.id).common)}</b><span>${esc(s.why)}</span></div></a>`).join('') || '<p class="mut">A quiet day. Try a walk at dusk.</p>'}</div>` : '';
const speciesSeen = () => new Set(store.get().map(s => s.aid).filter(Boolean)).size;
const ringsHtml = () => `<div class="rings">${ring(speciesSeen(), A.length, 'Species seen', `${speciesSeen()}/${A.length}`)}${ring(store.get().length, 10, 'Sightings')}${ring(best.get(), 8, 'Tracks best')}${ring(jget(WL, []).length, 10, 'Weather logs')}</div>`;
const reportHtml = () => '<p>From the whole world down to Florida, these groups turn sightings into science.</p>' + Object.values(S).map(s => `<p>${ext(s.url, s.name)}<br><span class="mut">${esc(s.scope)}</span></p>`).join('');
const countsHtml = () => `<p>The Christmas Bird Count runs 14 December to 5 January. ${ext('https://www.audubon.org/community-science/christmas-bird-count', 'Join a count')}</p>`;
const wxNow = () => freshWx() && jget(PK, null) ? jget(WK, null) : null;

V.home = () => {
  if (!CL) { nb('BackyardLore'); return ''; } // Compact: every row is closed
  nb('BackyardLore');
  const t = today(), w = wxNow();
  const i = t.sections.idr;
  return `<div class="planet" style="background-image:url('${BASE}img/planet.webp')"><small>PLANET BACKYARDLORE</small><h1 class="disp" tabindex="-1">Meet the neighbors <em>with tails.</em></h1><p>The guide starts with Florida; more regions are coming.</p></div>
  ${flip('aotd', t.common, `<img src="${photo(t.id)}" alt=""><div><small>ANIMAL OF THE DAY</small><b>${esc(t.common)}</b><i>${esc(t.scientific)}</i></div>`,
    `<small>QUICK FACTS</small><b> ${esc(t.common)}</b><p><b>Size:</b> ${esc(i.traits.size)}</p><p><b>Eats:</b> ${esc(i.traits.diet)}</p><p><b>Lives:</b> ${esc(i.traits.lifespan)}</p><a class="lnk" href="#/animal/${t.id}">Open the full page ›</a><br>`)}
  <div class="tiles line" data-l="Quick ways in">
    <a class="tl g" href="#/sightings/new" data-i="＋"><i aria-hidden="true">＋</i><b>Log a sighting</b></a><a class="tl o" href="#/who" data-i="🔎"><i aria-hidden="true">🔎</i><b>Who did I see?</b></a>
    <a class="tl e" href="#/tracks" data-i="🐾"><i aria-hidden="true">🐾</i><b>Games</b></a><a class="tl f" href="#/notes/weather" data-i="📓"><i aria-hidden="true">📓</i><b>Notebook</b></a>
    <a class="tl q" href="#/ask" data-i="💬"><i aria-hidden="true">💬</i><b>Ask BackyardLore</b></a>
  </div>
  ${installed() ? '' : card('Use it like an app', installHelp(), { f: 1 })}
  ${card(w ? `Field weather · ${w.place} · ${Math.round(w.temp)}°` : 'Field weather: who is likely out?', wxCard() + spotsHtml(w), { f: !wxPlaces })}
  ${card('My progress', `<p>${esc(X.badgeLine())}</p>` + ringsHtml(), { f: 1 })}
  ${card('Where to report', reportHtml(), { f: 1 })}
  ${card('Wildlife counts', countsHtml(), { f: 1 })}
  ${foot()}`;
};
/* Compact's own rows: what Classic keeps on its home page */
V.day = () => { nb('Animal of the day'); const t = today(), i = t.sections.idr;
  return `<div class="day"><a href="#/animal/${t.id}" tabindex="-1" aria-hidden="true"><img src="${photo(t.id)}" alt=""></a><div><div class="h2">${esc(t.common)} ${pill(t)}</div><i class="mut">${esc(t.scientific)}</i><p>${esc(t.sections.spot.fieldMarks[0])}</p>
    <div class="facts">${fact('Size', i.traits.size)}${fact('Eats', i.traits.diet)}${fact('Lives', i.traits.lifespan)}</div><div class="btns"><a class="bt" href="#/animal/${t.id}">Open the full page</a><a class="bt s" href="#/sightings/new/${t.id}">I saw one</a></div></div></div>`; };
V.wx = () => { nb('Field weather'); return wxCard() + spotsHtml(wxNow()) + '<p><a class="lnk" href="#/notes/weather">Open my weather log</a></p>'; };
V.progress = () => { nb('My progress'); return ringsHtml() + X.badgeCard(); };
V.report = () => { nb('Report a sighting'); return card('Where to report', reportHtml(), { f: 1 }) + card('Wildlife counts', countsHtml(), { f: 1 }); };
V.help = () => { nb('Help'); return `<div class="btns"><button class="bt" data-tour>Take the walkthrough</button><a class="bt s" href="${BASE}support/">Read the help page</a></div>
  ${installed() ? '' : card('Use it like an app', installHelp(), { f: 1 })}${card('Phones, tablets and computers', '<p><b>On Android or a Chromebook?</b> Use it right here in your browser, free.</p><p>The free iPhone, iPad and Apple Watch app is coming soon to the App Store.</p>', { f: 1 })}
  <p><a class="lnk" href="#/about">About, photo credits and sources</a></p>`; };
async function refreshWx(force) {
  if (wxBusy) return; wxBusy = true;
  try { await loadWx(force); } catch { toast('The weather could not load. Try again soon.'); }
  wxBusy = false; if (WXV()) render(true);
}
async function findPlace(q) {
  if (!q) return toast('Type a town first');
  try { const d = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`)).json();
    wxPlaces = (d.results || []); if (!wxPlaces.length) toast('No place found with that name'); render(true);
  } catch { toast('Could not search places right now'); }
}
function setPlace(p) { jset(PK, p); wxPlaces = null; localStorage.removeItem(WK); render(true); refreshWx(true); }
function wxOff() { localStorage.removeItem(PK); localStorage.removeItem(WK); wxPlaces = null; toast('Weather is off. Your weather log is still here.'); render(true); }
function logWx() { const w = jget(WK, null); if (!w) return; const l = jget(WL, []); l.unshift({ id: Date.now(), t: Date.now(), place: w.place, temp: w.temp, code: w.code, wind: w.wind, hum: w.hum }); jset(WL, l); toast('Weather logged'); render(true); }

const KINDS = [['mammal', 'Mammals'], ['bird', 'Birds'], ['reptile', 'Reptiles'], ['amphibian', 'Amphibians'], ['fish', 'Fish and sea'], ['insect', 'Insects'], ['spider', 'Spiders and kin']];
const tileRow = (list, name) => `<div class="grid slide" data-l="${name}">${list.map(a => `<a class="tile" href="#/animal/${a.id}"><img src="${thumb(a.id)}" alt="" loading="lazy"><small>${a.category.toUpperCase()} ${pill(a)}</small><b>${esc(a.common)}</b><i>${esc(a.scientific)}</i></a>`).join('')}</div>`;
const openKinds = new Set(); // the kinds left open, so coming back from an animal finds them open
V.guide = (st) => {
  nb('Field guide');
  return `<input class="search" id="q" type="search" list="names" placeholder="Search bear, gator, monarch…" value="${esc(st.q)}" aria-label="Search the field guide">
  <div class="chips" role="group" aria-label="Filter">${[['', 'All'], ...KINDS].map(([k, l]) => `<button class="${st.cat === k ? 'on' : ''}" data-cat="${k}" aria-pressed="${st.cat === k}">${l}</button>`).join('')}</div>
  <div class="tiles two"><a class="tl o" href="#/insects" data-i="🐞"${pic(thumb('monarch'))}><i aria-hidden="true">🐞</i><b>Insect almanac</b></a><a class="tl e" href="#/trackid" data-i="🐾"${pic(trackImg('raccoon'))}><i aria-hidden="true">🐾</i><b>Identify a track</b></a></div>
  <datalist id="names">${A.map(a => `<option value="${esc(a.common)}">`).join('')}</datalist>
  <p class="mut" id="cnt" role="status" style="margin:0 0 8px"></p><div id="hits"></div>
  <p style="margin-top:14px"><a class="lnk" href="#/who">Not sure what it was? Who did I see?</a></p>${foot()}`;
};
function drawHits(st) {
  const f = st.q.trim().toLowerCase();
  const hits = A.filter(a => (!st.cat || a.category === st.cat) && (!f || [a.common, a.scientific, ...(a.aliases || [])].some(n => n.toLowerCase().includes(f))));
  const ce = $('#cnt'); if (ce) ce.textContent = `${hits.length} of ${A.length} Florida animals, all free.`;
  // The whole guide is a list of kinds, closed at first, each one row that scrolls sideways. A search or a chosen kind shows its row at once.
  $('#hits').innerHTML = !hits.length ? '<p class="mut">No animals match yet. Try another name.</p>' : f || st.cat ? tileRow(hits, 'Matching animals')
    : KINDS.map(([k, l]) => { const of = hits.filter(a => a.category === k), t = `${l} · ${of.length}`; return card(t, tileRow(of, l), { f: !openKinds.has(t) }); }).join('');
  dress($('#hits'));
}

V.animal = (st) => {
  const a = animal(st.id);
  if (!a) { location.hash = '#/guide'; return ''; }
  const i = a.sections.idr, s = a.sections.spot, l = a.sections.learn;
  nb(a.common, back('#/guide', 'Guide'));
  return `<img class="photo" src="${photo(a.id)}" alt="${esc(a.common)}">${credit(a.id)}
  <div class="eyb">${esc(i.family)}</div><div class="h2">${esc(a.common)} ${pill(a)}</div><i class="mut">${esc(a.scientific)}</i>
  <a class="bt w" style="margin-top:12px" href="#/sightings/new/${a.id}">I saw one: log a sighting</a>
  ${card('At a glance', `<div class="facts">${fact('Size', i.traits.size)}${fact('Lifespan', i.traits.lifespan)}${fact('Diet', i.traits.diet)}${fact('Range', i.traits.nativeRange)}</div>`)}
  ${card('Status', `<p>${esc(i.traits.status)}</p>`, { w: a.origin === 'invasive' })}
  ${mine(a.id)}
  <div class="eyb">Spot it</div>
  ${card('Field marks', ul(s.fieldMarks) + `<p><b>Voice:</b> ${esc(s.voice)}</p>`)}
  ${card('Tracks and signs', ul(s.signs), { f: 1 })}
  ${card('Where and when', `<p>${esc(s.habitat)}</p><div class="months" role="img" aria-label="${esc(monthWords(s.months))}">${s.months.map((v, k) => `<span><i style="opacity:${[.1, .35, .65, 1][v]}"></i>${'JFMAMJJASOND'[k]}</span>`).join('')}</div>`, { f: 1 })}
  ${card('Look-alikes', s.similar.map(x => `<p><b>${esc(x.name)}:</b> ${esc(x.how)}</p>`).join(''), { f: 1 })}
  ${card('Watch safely', `<p>${esc(s.etiquette)}</p>`, { f: 1, w: 1 })}
  ${moreSections(a)}
  <div class="eyb">Learn</div>
  ${card('How it survives', l.adaptations.map(x => `<p><b>${esc(x.title)}</b><br>${esc(x.text)}</p>`).join(''), { f: 1 })}
  ${card('History', `<p>${esc(l.history.overview)}</p>`, { f: 1 })}
  ${learnMore(a)}
  ${talesFor(a.id)}
  <div class="eyb">Lessons</div>
  ${card('Lessons', a.lessons.map(x => `<p><b style="color:var(--acc)">${esc(G.grades[x.grade] || 'Grade ' + x.grade)}</b> <span class="mut">Q${x.quarter} · ${esc(x.code)}</span><br>${esc(x.activity)}</p>`).join('') + `<p>Each lesson lines up with an NGSS* code. The activity is ours; read the full expectation at ${ext('https://www.nextgenscience.org/', 'nextgenscience.org')}.</p>` + NGSS, { f: 1 })}
  <div class="eyb">Report it</div>
  ${card('Where to report it', a.report.societies.map(k => `<p>${ext(S[k].url, S[k].name)}<br><span class="mut">${esc(S[k].what)}</span></p>`).join(''), { f: 1 })}
  ${card('Tips for a good record', ul(a.report.tips), { f: 1 })}
  ${card('The rules', `<p>${esc(a.report.rules)}</p>`, { f: 1, w: 1 })}
  ${foot()}`;
};
const monthWords = m => { const names = k => m.map((v, i) => v === k ? new Date(2000, i, 1).toLocaleString('en', { month: 'long' }) : '').filter(Boolean).join(', '); return [[3, 'Most likely in'], [2, 'Likely in'], [1, 'Less likely in'], [0, 'Rarely seen in']].map(([k, w]) => names(k) && `${w} ${names(k)}.`).filter(Boolean).join(' '); };
const mine = id => { const l = store.get().filter(s => s.aid === id); return l.length ? card('My sightings', l.map(s => `<p><a class="lnk" href="#/sightings/${s.id}">${esc(fmtDate(s.t))}</a>${placeOf(s) ? '<br><span class="mut">' + esc(s.place) + '</span>' : ''}</p>`).join(''), { f: 1 }) : ''; };
function talesFor(id) {
  const t = (L.tales || []).filter(x => (x.animals || []).includes(id));
  return t.length ? card('In famous stories', t.map(x => `<p><b>${esc(x.title)}</b> <span class="mut">${esc(x.teller)}</span><br>${esc(x.real)}</p>`).join('') + '<a class="lnk" href="#/lore/tales">All tales</a>', { f: 1 }) : '';
}

/* Who did I see? */
V.who = (st) => {
  const K = G.idkey, step = st.ans.length;
  nb('Who did I see?', back('#/guide', 'Guide'), step ? '<button data-whoreset>Start over</button>' : '');
  const dots = `<div class="dots" aria-hidden="true">${K.map((_, k) => `<i class="${k <= step ? 'on' : ''}"></i>`).join('')}</div>`;
  if (step < K.length) {
    const q = K[step];
    return `${dots}<div class="h2">${esc(q.q)}</div><div class="opts">${q.opts.map(([v, l]) => `<button data-who="${esc(v)}">${esc(l)}</button>`).join('')}<button data-who="*">Not sure</button></div>`;
  }
  const scored = A.map(a => {
    let n = 0;
    K.forEach((q, k) => {
      const v = st.ans[k]; if (v === '*') return;
      const have = q.key === 'category' ? [a.category] : (a.key[q.key] || []);
      if (have.includes(v)) n++;
    });
    return [n, a];
  }).filter(([n]) => n > 0).sort((x, y) => y[0] - x[0]);
  return `${dots}<div class="h2">Best matches</div>${scored.length ? `<div class="grid slide">${scored.map(([n, a]) => `<a class="tile" href="#/animal/${a.id}"><img src="${thumb(a.id)}" alt=""><small>${n} OF ${K.length} MATCH</small><b>${esc(a.common)}</b><i>${esc(a.scientific)}</i></a>`).join('')}</div>` : '<p class="mut">Nothing in the guide matches yet. Log it anyway as "Not sure" and ask iNaturalist to help name it.</p>'}
  <div class="btns"><button class="bt s" data-whoreset>Start over</button><a class="bt" href="#/sightings/new">Log it anyway</a></div>`;
};

/* Tracks game */
const TRACKS = [
  ['black-bear', 'Florida black bear', 'florida-black-bear', 'Five toes in an arc over a wide heel pad, with claw marks in front. The big toe is on the outside.', "Florida's only bear. A male can weigh more than 400 pounds, yet it mostly eats acorns, berries and insects."],
  ['raccoon', 'Raccoon', 'raccoon', 'Five long fingers like a tiny human hand. The hind foot is longer than the front.', 'Raccoons feel their food with their front paws, which have thousands of nerve endings.'],
  ['white-tailed-deer', 'White-tailed deer', 'white-tailed-deer', 'Two pointed halves that make an upside-down heart. The point shows which way it walked.', 'The tiny Key deer, found only in the Florida Keys, is a kind of white-tailed deer no bigger than a large dog.'],
  ['great-blue-heron', 'Great blue heron', 'great-blue-heron', 'Three long, thin toes forward and one toe pointing back. The prints are in a nearly straight line.', "A heron's back toe lets it grip branches. It nests high in trees in big groups called rookeries."],
  ['american-alligator', 'American alligator', 'american-alligator', 'Five toes on the front foot, four long toes on the hind foot, and a wide groove where the tail drags.', "Alligators walk with their bellies off the ground in a 'high walk', but slide on them into the water."],
  ['gopher-tortoise', 'Gopher tortoise', 'gopher-tortoise', 'Round, flat prints with short claw scratches in front, in two rows close together.', 'Its front legs are shaped like shovels for digging burrows that can reach 40 feet long.'],
  ['green-anole', 'Green anole', 'green-anole', 'Tiny prints with five long, thin toes, and a thin wavy line from the tail.', 'Anoles can change from bright green to brown. Sticky toe pads let them run up glass.'],
  ['cuban-treefrog', 'Cuban treefrog', 'cuban-treefrog', 'Slim fingers that end in round discs, four on the front foot and five on the back.', 'The round toe discs are sticky pads for climbing. This frog is invasive in Florida and eats native frogs.'],
].map(([id, name, gid, clue, fact]) => ({ id, name, gid, clue, fact }));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let game = null;
const newGame = () => { game = { order: shuffle(TRACKS), r: 0, score: 0, pick: null, choices: null }; };
const HOWTO = () => card('How to read tracks', ul(['Count the toes. Mammals usually show four or five, birds three or four.', 'Look for claw marks in front of the toes. Cats hide theirs, bears and raccoons do not.', 'Measure the gap between prints. A longer gap means the animal was moving faster.', 'Follow the line. A tail drag or belly slide tells you it was a reptile.']), { f: 1 });
V.tracks = () => { nb('Games'); return X.hub() + HOWTO() + X.badgeCard() + card('Only in the iPhone app', '<p>Every game is here. The iPhone and iPad app adds Game Center leaderboards, widgets and an Apple Watch app.</p>', { f: 1 }) + foot(); };
V.trackid = () => { nb('Identify a track', back('#/tracks', 'Games')); return tidView() + HOWTO(); };
V.game = (st) => {
  if (st.game !== 'tracks') return X.game(st.game);
  if (!game) newGame();
  nb('Whose track?', back('#/tracks', 'Games'), game.r > 0 ? '<button data-newgame>Restart</button>' : '');
  if (game.r >= game.order.length) {
    if (game.score > best.get()) best.set(game.score);
    if (game.score === 8) setTimeout(X.award, 0, 'tracks_perfect');
    const top = game.score >= 6;
    return `<div class="gamecard" style="text-align:center"><div class="big" data-focus tabindex="-1">${game.score}/8</div><div class="h2">${top ? 'The neighbors are impressed.' : 'Good tracking.'}</div>
    <p class="mut">${top ? 'You read the sand like a field biologist.' : 'Every track you miss is one you will spot next time.'} Best score: ${best.get()} of 8.</p>
    <div class="btns"><button class="bt" data-newgame>Play again</button><a class="bt s" href="#/tracks">More games</a></div></div>`;
  }
  const t = game.order[game.r];
  if (!game.choices) game.choices = shuffle([t, ...shuffle(TRACKS.filter(x => x !== t)).slice(0, 3)]);
  const answered = game.pick !== null;
  const right = answered && game.pick === t.id;
  return `<div class="gamecard"><div class="score"><span>Track ${game.r + 1} of 8</span><span>Score ${game.score}</span></div>
  <div class="track"><img src="${trackImg(t.id)}" alt="A track pressed into beach sand"><span class="n">${game.r + 1}/8</span></div>
  <p data-q tabindex="-1"><b>Clue:</b> ${esc(t.clue)}</p>
  <div class="choices">${game.choices.map(c => {
    const cls = !answered ? '' : c.id === t.id ? 'ok' : c.id === game.pick ? 'no' : '';
    return (answered && !cls) ? '' : `<button class="${cls}" data-pick="${c.id}" ${answered ? 'disabled' : ''}>${esc(c.name)}${cls ? `<span class="mk"><span aria-hidden="true">${cls === 'ok' ? '✓' : '✕'}</span> ${cls === 'ok' ? 'Right answer' : 'Your answer'}</span>` : ''}</button>`;
  }).join('')}</div>
  ${answered ? `<div data-focus tabindex="-1">${card(right ? 'Right! ' + t.name : 'It was a ' + t.name, `<p>${esc(t.fact)}</p>${t.gid ? `<a class="lnk" href="#/animal/${t.gid}">Open in the field guide</a>` : ''}`)}</div>
  <button class="bt w" data-next>${game.r === 7 ? 'See my score' : 'Next track'}</button>` : ''}</div>`;
};

/* Sightings */
/* ---------- Notebook: sightings, weather log, journal ---------- */
const SEGS = [['sightings', 'Sightings', '#/notes'], ['weather', 'Weather', '#/notes/weather'], ['journal', 'Notes', '#/notes/journal']];
const segBar = s => `<nav class="seg" aria-label="Notebook">${SEGS.map(([k, l, h]) => `<a href="${h}" ${k === s ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
V.notes = (st) => {
  const s = st.seg || 'sightings';
  if (s === 'sightings') { nb('Notebook', '', '<a href="#/sightings/new"><span aria-hidden="true">＋ </span>New</a>'); return segBar(s) + sightList(); }
  if (s === 'weather') { nb('Notebook', '', ''); return segBar(s) + weatherView(); }
  nb('Notebook', '', '<a href="#/notes/journal/new"><span aria-hidden="true">＋ </span>New note</a>'); return segBar(s) + journalList();
};
const byMonth = (l, row) => l.length < 7 ? `<div class="cap">${l.map(row).join('')}</div>` : [...l.reduce((m, x) => { const k = new Date(x.t).toLocaleDateString([], { month: 'long', year: 'numeric' }); return m.set(k, [...(m.get(k) || []), x]); }, new Map())].map(([k, of]) => card(`${k} · ${of.length}`, of.map(row).join(''), { f: 1 })).join('');
function sightList() {
  const log = store.get();
  if (!log.length) return `<div class="empty"><b>Your sightings go here</b><p class="mut">Log what you see. It stays in this browser until you choose to send it.</p><a class="bt" href="#/sightings/new">＋ Log a sighting</a></div>${foot()}`;
  return byMonth(log, s => `<a class="row" href="#/sightings/${s.id}">${imgOf(s) ? `<img src="${imgOf(s)}" alt="">` : s.aid && animal(s.aid) ? `<img src="${thumb(s.aid)}" alt="">` : '<span class="ph0">?</span>'}<span><b>${esc(s.name)}</b><br><span class="mut" style="font-size:0.8125rem">${esc(fmtDate(s.t))} · ${esc(s.place)}</span>${s.wx ? `<br><span class="mut" style="font-size:0.75rem">${WMO(s.wx.code)[0]} ${esc(wxLabel(s.wx))}</span>` : ''}${s.sent.length ? `<br><span class="sent">✓ Sent to ${s.sent.length}</span>` : ''}</span></a>`) + `<p class="mut" style="font-size:0.8125rem;margin-top:8px">Saved only in this browser. Clearing your browser data removes them.</p>${foot()}`;
}
function chart(l) {
  const pts = l.slice(0, 20).reverse(); if (pts.length < 2) return '<p class="mut">Log the weather on two or more days to see your temperature line.</p>';
  const W = 600, H = 180, P = 28, ts = pts.map(p => p.temp), lo = Math.floor(Math.min(...ts) - 3), hi = Math.ceil(Math.max(...ts) + 3);
  const x = i => P + i * (W - 2 * P) / (pts.length - 1), y = v => H - P - (v - lo) * (H - 2 * P) / (hi - lo || 1);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.temp).toFixed(1)}`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Temperature over your last ${pts.length} weather logs, from ${Math.round(Math.min(...ts))} to ${Math.round(Math.max(...ts))} degrees">
    <defs><linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9A04A" stop-opacity=".35"/><stop offset="1" stop-color="#C9A04A" stop-opacity="0"/></linearGradient></defs>
    <line x1="${P}" x2="${W - P}" y1="${H - P}" y2="${H - P}" stroke="#E2D8C2"/><text x="4" y="${y(hi) + 4}" font-size="11" fill="#5E584E">${hi}°</text><text x="4" y="${y(lo) + 4}" font-size="11" fill="#5E584E">${lo}°</text>
    <path d="${d}L${x(pts.length - 1)},${H - P}L${x(0)},${H - P}Z" fill="url(#gf)"/><path d="${d}" fill="none" stroke="#94691C" stroke-width="3" stroke-linejoin="round"/>
    ${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.temp)}" r="4" fill="#141311" stroke="#C9A04A" stroke-width="2"><title>${esc(fmtDate(p.t))}: ${Math.round(p.temp)}°F</title></circle>`).join('')}
    <text x="${P}" y="${H - 8}" font-size="11" fill="#5E584E">${esc(new Date(pts[0].t).toLocaleDateString([], { month: 'short', day: 'numeric' }))}</text><text x="${W - P}" y="${H - 8}" font-size="11" fill="#5E584E" text-anchor="end">${esc(new Date(pts[pts.length - 1].t).toLocaleDateString([], { month: 'short', day: 'numeric' }))}</text></svg>`;
}
function weatherView() {
  const l = jget(WL, []), log = store.get();
  const avg = l.length ? Math.round(l.reduce((a, b) => a + b.temp, 0) / l.length) + '°' : '–';
  const cnt = {}; l.forEach(e => { const k = WMO(e.code)[1]; cnt[k] = (cnt[k] || 0) + 1; });
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  const by = {}; log.forEach(s => { const k = s.wx ? WMO(s.wx.code)[1] : (s.weather ? 'Noted by hand' : null); if (k) by[k] = (by[k] || 0) + 1; });
  const bmax = Math.max(1, ...Object.values(by));
  return `<div>${wxCard()}</div>
  <div class="stat3"><div><b>${l.length}</b><span>Weather logs</span></div><div><b>${avg}</b><span>Average temp</span></div><div><b>${top ? WMO(l.find(e => WMO(e.code)[1] === top[0]).code)[0] : '–'}</b><span>${top ? esc(top[0]) : 'Most common sky'}</span></div></div>
  ${card('Temperature track', chart(l))}
  ${card('Sightings by weather', Object.keys(by).length ? `<div class="bars">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div><span>${esc(k)}</span><i style="width:${v / bmax * 100}%"></i><b>${v}</b></div>`).join('')}</div><p class="mut" style="font-size:0.8125rem">New sightings pick up the weather on their own once your place is set.</p>` : '<p class="mut">Log a sighting with your place set, and you will see which weather brings out which animals.</p>')}
  ${card('Weather log', l.length ? l.map(e => `<div class="wxrow"><span class="e" aria-hidden="true">${WMO(e.code)[0]}</span><span style="flex:1"><b>${Math.round(e.temp)}°F ${esc(WMO(e.code)[1])}</b><br><span class="mut" style="font-size:0.8125rem">${esc(fmtDate(e.t))} · ${esc(e.place)} · wind ${Math.round(e.wind)} mph · ${Math.round(e.hum)}% humid</span></span><button class="xbtn" data-delwx="${e.id}">Delete</button></div>`).join('') : '<p class="mut">Nothing logged yet. Choose Log weather above each time you go out.</p>')}
  ${foot()}`;
}
function journalList() {
  const j = jget(JK, []);
  if (!j.length) return `<div class="empty"><b>Your field journal</b><p class="mut">Naturalists have kept field notes for 300 years. Write what you noticed, wondered or drew.</p><a class="bt" href="#/notes/journal/new">＋ Write a note</a></div>${foot()}`;
  return byMonth(j, n => `<a class="row" href="#/notes/journal/${n.id}">${!CL && n.aid && animal(n.aid) ? `<img src="${thumb(n.aid)}" alt="">` : `<span class="ph0" aria-hidden="true">${n.wx ? WMO(n.wx.code)[0] : CL ? '📓' : esc(n.title.slice(0, 1))}</span>`}<span><b>${esc(n.title)}</b><br><span class="mut" style="font-size:0.8125rem">${esc(fmtDate(n.t))}${n.aid && animal(n.aid) ? ' · ' + esc(animal(n.aid).common) : ''}</span><br><span style="font-size:0.875rem">${esc(n.body.slice(0, 90))}${n.body.length > 90 ? '…' : ''}</span></span></a>`) + foot();
}
const localTime = t => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
V.jform = (st) => {
  const old = st.jid && jget(JK, []).find(x => x.id === +st.jid), w = old ? old.wx : freshWx(), n = old || { title: '', body: '', aid: '', t: Date.now() };
  nb(old ? 'Edit note' : 'New note', back(old ? '#/notes/journal/' + old.id : '#/notes/journal', old ? 'Note' : 'Notes'), '<button data-jsave>Save</button>');
  return `<form class="form" onsubmit="return false"><div class="grp"><label>Title<input id="jt" placeholder="Heron at the pond" value="${esc(n.title)}"></label>
    <label>When<input id="jd" type="datetime-local" value="${localTime(n.t)}"></label>
    <label>Animal<select id="ja"><option value="">None</option>${A.map(a => `<option value="${a.id}" ${a.id === n.aid ? 'selected' : ''}>${esc(a.common)}</option>`).join('')}</select></label></div>
    <div class="grp" style="margin-top:12px"><label class="tall">Notes<textarea id="jb" rows="7" placeholder="What did you notice? What do you wonder?">${esc(n.body)}</textarea></label></div>
    ${w ? `<div class="grp" style="margin-top:12px"><label class="ck">${old ? 'Keep the weather' : "Attach today's weather"}<input id="jw" type="checkbox" checked></label></div><p class="mut" style="font-size:0.8125rem;margin:6px 4px">${WMO(w.code)[1]}, ${esc(wxLabel(w))} in ${esc(w.place)}</p>` : old ? '' : '<p class="mut" style="font-size:0.8125rem;margin:10px 4px">Set your place on the Weather page to attach the weather to notes.</p>'}
    <button class="bt w" style="margin-top:12px" data-jsave>Save note</button></form>`;
};
V.jdetail = (st) => {
  const n = jget(JK, []).find(x => x.id === +st.jid); if (!n) { location.hash = '#/notes/journal'; return ''; }
  nb('Note', back('#/notes/journal', 'Notes'), `<a href="#/notes/journal/${n.id}/edit">Edit</a>`);
  return `<div class="eyb">${esc(fmtDate(n.t))}</div><div class="h2">${esc(n.title)}</div>${n.wx ? `<p class="mut">${WMO(n.wx.code)[0]} ${esc(wxLabel(n.wx))} in ${esc(n.wx.place)}</p>` : ''}
  <div class="card" style="white-space:pre-wrap">${esc(n.body)}</div>${n.aid && animal(n.aid) ? `<a class="lnk" href="#/animal/${n.aid}">Open ${esc(animal(n.aid).common)} in the field guide ›</a>` : ''}<button class="bt s w danger" data-jdel>Delete this note</button>`;
};

let draftImg = null, pending = null; // the photo just chosen, and the Bingo square this sighting will stamp
V.form = (st) => {
  draftImg = null;
  const old = st.sid && store.get().find(x => x.id === +st.sid), more = X.missing();
  if (st.sid && !old) { location.replace('#/notes'); return ''; }
  const s = old || { aid: st.id, name: '', t: Date.now(), place: '', count: 1, weather: wxLabel(freshWx()), beh: '', more: pending ? pending.note : '' };
  const other = !s.aid && more.find(e => e.name === s.name), pic = old && imgOf(old);
  nb(old ? 'Edit sighting' : 'New sighting', back(old ? '#/sightings/' + old.id : '#/notes', old ? 'Sighting' : 'Notebook'), '<button data-save>Save</button>');
  return `<form class="form" id="f" onsubmit="return false">
  <datalist id="places">${[...new Set(store.get().map(placeOf).filter(Boolean))].slice(0, 30).map(p => `<option value="${esc(p)}">`).join('')}</datalist><datalist id="skies">${['Sunny', 'Sunny, cool', 'Hot and humid', 'Cloudy', 'Foggy', 'Light rain', 'After rain', 'Windy', 'Clear night'].map(p => `<option value="${p}">`).join('')}</datalist>
  <div class="sec">What did you see?</div><div class="grp">
    <label>Animal<select id="fa"><option value="">Not sure</option><optgroup label="In the field guide">${A.map(a => `<option value="${a.id}" ${a.id === s.aid ? 'selected' : ''}>${esc(a.common)}</option>`).join('')}</optgroup><optgroup label="More Florida animals">${more.map(e => `<option value="=${esc(e.name)}" ${e === other ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</optgroup></select></label>
    <label class="tall" id="fnl" ${s.aid || other ? 'hidden' : ''}>Name, or a short description<input id="fn" maxlength="80" placeholder="Small brown bird, white eyebrow" value="${esc(s.name === 'Unknown animal' ? '' : s.name)}"></label>
    <label>How many<input id="fc" type="number" min="1" max="9999" value="${esc(s.count)}" inputmode="numeric"></label></div>
  <div class="sec">Where and when</div><div class="grp">
    <label>When<input id="ft" type="datetime-local" value="${localTime(s.t)}" max="${localTime(Date.now() + 6e4)}"></label>
    <label class="tall">Place<input id="fp" list="places" placeholder="Park, street, town" value="${esc(placeOf(s))}"></label>
    <label class="tall">Weather<input id="fw" list="skies" placeholder="Sunny, cool…" value="${esc(s.weather)}"></label></div>
  <div class="sec">Notebook</div><div class="grp"><label class="tall">What was it doing?<textarea id="fb" rows="2" placeholder="Digging, calling, feeding…">${esc(s.beh)}</textarea></label>
    <label class="tall">Notes<textarea id="fm" rows="2" placeholder="Field marks, sounds, anything else">${esc(s.more || '')}</textarea></label></div>
  <div class="sec">Photo</div><div class="grp"><label class="tall">${pic ? 'Use a different photo' : 'Add a photo'}<input id="fi" type="file" accept="image/*"></label></div><img id="fpv" class="preview" alt="The photo you chose" ${pic ? `src="${pic}"` : 'hidden'}>
  <button type="button" class="lnk" id="fx" data-nopic ${pic ? '' : 'hidden'}>Remove the photo</button>
  <p class="mut" style="font-size:0.8125rem;margin:10px 4px">Photos and notes stay in this browser. Nothing is sent until you choose a society.</p>
  <button class="bt w" data-save>Save sighting</button></form>`;
};
function shrink(file, most = 900) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, most / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .72)); };
      im.onerror = rej; im.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
let saving = false;
async function save() {
  if (saving) return; saving = true;
  try {
    const v = $('#fa').value, a = animal(v), log = store.get(), old = st.sid && log.find(x => x.id === +st.sid), w = freshWx(), at = new Date($('#ft').value).getTime();
    const s = Object.assign(old || { id: Date.now(), wx: w ? { place: w.place, temp: w.temp, code: w.code, wind: w.wind, hum: w.hum } : null, img: null, sent: [] }, {
      aid: a ? a.id : '', name: a ? a.common : v ? v.slice(1) : $('#fn').value.trim() || 'Unknown animal', t: Math.min(at || (old ? old.t : Date.now()), Date.now()),
      place: $('#fp').value.trim() || 'No place noted', count: Math.max(1, Math.round(+$('#fc').value) || 1), weather: $('#fw').value.trim(), beh: $('#fb').value.trim(), more: $('#fm').value.trim() });
    if (draftImg) { const kept = await putPic(s.id, await (await fetch(draftImg)).blob()); s.img = kept ? null : draftImg; }
    if (draftImg === '') { s.img = null; await putPic(s.id); }
    if (!old) log.unshift(s);
    if (!store.set(log)) return;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    toast(old ? 'Changes saved' : 'Sighting saved');
    if (pending && !old) X.stamp(pending);
    location.replace('#/sightings/' + s.id); // so Back goes to where you were, not to the empty form
    X.refresh();
  } finally { saving = false; }
}
const record = (s, a) => [`Sighting: ${s.name}${a ? ' (' + a.scientific + ')' : ''}`, `Date and time: ${fmtDate(s.t)}`, placeOf(s) && `Place: ${s.place}`, `How many: ${s.count}`, s.beh && `What it was doing: ${s.beh}`, s.weather && `Weather: ${s.weather}`, s.more && `Notes: ${s.more}`, 'Recorded with BackyardLore'].filter(Boolean).join('\n');
V.detail = (st) => {
  const s = store.get().find(x => x.id === +st.sid);
  if (!s) { location.hash = '#/notes'; return ''; }
  const a = animal(s.aid), keys = a ? a.report.societies : ['inat', 'ebird', 'eddmaps', 'fwcsightings', 'gbif'].filter(k => S[k]);
  nb(s.name, back('#/notes', 'Notes'), `<a href="#/sightings/${s.id}/edit">Edit</a>`);
  const own = imgOf(s), img = own || (a && photo(a.id));
  return `${img ? `<img class="photo" src="${img}" alt="${own ? 'Your photo: ' : 'From the field guide: '}${esc(s.name)}">` : ''}<div class="h2" style="margin-top:12px">${esc(s.name)}</div><p class="mut" style="margin:0">${esc(fmtDate(s.t))} · ${esc(s.place)}</p>
  ${card('The record', `<pre class="rec" id="rec">${esc(record(s, a))}</pre><button class="lnk" data-copy>Copy record</button>`)}
  ${card('Send it to a society', `<p>1. Share the record${own ? ' and photo' : ''}. On a phone, pick the iNaturalist app to upload straight away.</p><button class="bt w" data-share>Share record</button>
    <p style="margin-top:12px">2. Or open a society's page, paste the record, and tick it off here.</p>${keys.map(k => `<div class="soc"><span><a href="${esc(X.submit[k] || S[k].url)}" target="_blank" rel="noopener" data-open="${k}">${esc(S[k].name)}<span aria-hidden="true"> ↗</span><span class="sr"> (opens a new tab)</span></a><br><span class="mut" style="font-size:0.8125rem">${esc(S[k].what)}</span></span><button class="tick ${s.sent.includes(k) ? 'on' : ''}" data-tick="${k}" aria-pressed="${s.sent.includes(k)}" aria-label="Sent to ${esc(S[k].name)}">${s.sent.includes(k) ? '<span aria-hidden="true">✓</span>' : ''}</button></div>`).join('')}`)}
  ${card('Before you send', `<p>${esc(a ? a.report.rules : 'Hide the exact place of nests, rare animals and your home.')}</p>`, { f: 1, w: 1 })}
  ${a ? `<p><a class="lnk" href="#/animal/${a.id}">Open ${esc(a.common)} in the field guide</a></p>` : ''}<button class="bt s w danger" data-del>Delete this sighting</button>`;
};

/* Lore, interactive */
const PARTS = [['people', '🧭', 'People'], ['humans', '🪶', 'People and animals'], ['skills', '🔭', 'Skills'], ['origins', '🌍', 'Origins'], ['tales', '📖', 'Tales'], ['why', '📊', 'Why'], ['game', '🎲', 'Fact or fable?']];
const PARTPIC = { people: 'painted-bunting', humans: 'white-tailed-deer', skills: 'barred-owl', origins: 'sandhill-crane', tales: 'american-alligator', why: 'honey-bee', game: 'raccoon' };
const TALE_EMOJI = ['🐢', '🪶', '🐊', '🐘', '🦋', '🐸', '🕷️', '🐢', '🐇', '🐅', '🦢', '🐎', '🐋', '🐦‍⬛'];
const FF = [
  ['A gopher tortoise burrow can give shelter to more than 350 other kinds of animals.', 1, 'Fact. Snakes, frogs, mice, owls and insects all use tortoise burrows, which is why the tortoise is called a keystone species.'],
  ["Alligators can't climb fences.", 0, 'Fable. Alligators can and do climb chain-link fences. Give them plenty of room.'],
  ['Monarch butterflies fly thousands of miles from Canada and the US to Mexico for the winter.', 1, 'Fact. Some travel close to 3,000 miles. Many Florida monarchs stay put all year, though.'],
  ['Touching a toad gives you warts.', 0, 'Fable. Warts come from a human virus. Some toads do make skin poisons, so wash your hands.'],
  ['Green anoles can change from bright green to brown.', 1, 'Fact. Colour shifts with temperature, mood and stress.'],
  ['Great blue herons swallow fish whole.', 1, 'Fact. They spear or grab a fish, flip it, and swallow it head first.'],
  ['Every Florida black bear sleeps all winter.', 0, 'Fable. Most Florida bears stay active in winter. Mainly pregnant females den up.'],
  ['Cuban treefrogs are native to Florida.', 0, 'Fable. They arrived from the Caribbean and now eat native frogs. Report them.'],
  ['In real life a tortoise is faster than a hare.', 0, 'Fable. Hares can sprint about 45 miles an hour. A tortoise tops out well under 1.'],
  ['Ostriches bury their heads in the sand when scared.', 0, 'Fable. They lower their heads to turn their eggs in ground nests, which looks like burying from far away.'],
];
let ff = null; const newFF = () => { ff = { q: shuffle(FF).slice(0, 8), i: 0, score: 0, ans: null }; };
let personIx = 0, skillIx = 0;
V.lore = (st) => {
  nb('Animal lore');
  const p = PARTS.some(x => x[0] === st.part) ? st.part : 'people';
  const nav = `<nav class="lore-nav" aria-label="Lore">${PARTS.map(([k, i, l]) => `<a href="#/lore/${k}" ${k === p ? 'aria-current="page"' : ''}${pic(thumb(PARTPIC[k]))}><i aria-hidden="true">${i}</i>${l}</a>`).join('')}</nav>`;
  let body = '';
  if (p === 'humans') {
    if (st.sub) { const k = L.humans.findIndex(x => x.id === st.sub); if (k >= 0) humanIx = k; st.sub = ''; }
    body = humansView();
  } else if (p === 'people') {
    const n = L.naturalists[personIx] || L.naturalists[0];
    body = `<p class="mut">Choose a dot to meet the people who taught the world to watch animals.</p>
    <div class="tline" role="group" aria-label="Naturalists">${L.naturalists.map((x, i) => `<button aria-pressed="${i === personIx}" class="${i === personIx ? 'on' : ''}" data-person="${i}"><i></i><b>${esc(String(x.years).split(/[–-]/)[0])}</b>${esc(x.name.split(' ').slice(-1)[0])}</button>`).join('')}</div>
    <div class="card"><div class="eyb" style="margin-top:0">${esc(n.years)} · ${esc(n.place)}</div><div class="h2">${esc(n.name)}</div><p><b>${esc(n.headline)}</b></p><p>${esc(n.story)}</p>${n.legacy ? `<p class="mut">${esc(n.legacy)}</p>` : ''}${(n.animals || []).filter(animal).map(id => `<a class="lnk" href="#/animal/${id}">${esc(animal(id).common)}</a> `).join('')}${n.source ? `<p>${ext(n.source, 'Source')}</p>` : ''}</div>`;
  } else if (p === 'skills') {
    const done = jget(SK, []), x = L.skills[skillIx];
    body = `<div class="step"><div class="n">SKILL ${skillIx + 1} OF ${L.skills.length}</div><div class="h2">${esc(x.title)}</div>${x.paragraphs.map(t => `<p>${esc(t)}</p>`).join('')}
      <button class="bt w ${done.includes(x.id) ? 'done' : ''}" data-practised="${esc(x.id)}">${done.includes(x.id) ? '✓ Practised' : 'I practised this'}</button>
      <div class="stepnav"><button class="bt s" data-skill="-1" ${skillIx ? '' : 'disabled'}>‹ Back</button><span class="mut">${done.length} of ${L.skills.length} practised</span><button class="bt s" data-skill="1" ${skillIx < L.skills.length - 1 ? '' : 'disabled'}>Next ›</button></div></div>`;
  } else if (p === 'origins') {
    body = `<p class="mut">Turn a card over to read its story.</p><div class="fgrid slide1">${L.origins.map((o, i) => flip('', o.name, `<div class="tf c${i % 4 + 1}"${pic(thumb(['mourning-dove', 'northern-cardinal', 'green-iguana'][i] || 'osprey'))}><span class="em" aria-hidden="true">${['🐦', '🏷️', '🚢'][i] || '🌍'}</span><b>${esc(o.name)}</b><span>${esc(o.place)} · ${esc(o.when)}</span></div>`, `<small>${esc(o.when)}</small><p>${esc(o.story)}</p>`)).join('')}</div>`;
  } else if (p === 'tales') {
    body = `<p class="mut">Famous animals from stories told around the world. Turn a card over to meet the real animal.</p><div class="fgrid slide1">${L.tales.map((t, i) => flip('', t.title, `<div class="tf c${i % 4 + 1}"${pic((t.animals || []).some(animal) && thumb(t.animals.find(animal)))}><span class="em" aria-hidden="true">${TALE_EMOJI[i] || '📖'}</span><b>${esc(t.title)}</b><span>${esc(t.teller)} · ${esc(t.place)}</span></div>`,
      `<small>THE REAL ANIMAL</small><p style="font-size:0.875rem">${esc(t.real)}</p><button class="lnk" data-tale="${i}" aria-label="Read the tale: ${esc(t.title)}">Read the tale ›</button> `)).join('')}</div>`;
  } else if (p === 'why') {
    body = '<div class="slide1 whys">' + L.why.map(w => `<div class="why"><b>${esc(w.title)}</b><p>${esc(w.body)}</p>${w.examples ? '<ul>' + w.examples.map(e => `<li>${esc(e)}</li>`).join('') + '</ul>' : ''}</div>`).join('') + '</div>';
  } else {
    if (!ff) newFF();
    if (ff.i >= ff.q.length) body = `<div class="ff"><div class="big" data-focus tabindex="-1">${ff.score}/8</div><div class="h2">${ff.score >= 6 ? 'The neighbors are impressed.' : 'Myth busting in progress.'}</div><p class="mut">Every fable you catch is one you can set straight for someone else. Best score: ${Math.max(ff.score, X.fableBest())} of 8.</p><button class="bt w" data-ffnew>Play again</button></div>`;
    else { const [q, truth, why] = ff.q[ff.i];
      body = `<div class="ff"><div class="score"><span>${ff.i + 1} of 8</span><span>Score ${ff.score}</span></div><div class="q" data-q tabindex="-1">“${esc(q)}”</div>
      ${ff.ans === null ? '<div class="two"><button class="fact-b" data-ff="1">Fact</button><button class="fable-b" data-ff="0">Fable</button></div>'
        : `<div class="card ${ff.ans === truth ? '' : 'w'}" style="text-align:left" data-focus tabindex="-1"><b><span aria-hidden="true">${ff.ans === truth ? '✓' : '✕'}</span> ${ff.ans === truth ? 'Right!' : 'Not quite.'}</b><p>${esc(why)}</p></div><button class="bt w" data-ffnext>${ff.i === 7 ? 'See my score' : 'Next'}</button>`}</div>`; }
  }
  return `${nav}${body}${foot()}`;
};
function openTale(i) {
  const t = L.tales[i];
  sheet(t.title, `<p class="mut">${esc(t.teller)} · ${esc(t.place)} · ${esc(t.when)}</p><p>${esc(t.story)}</p><p><b>The real animal.</b> ${esc(t.real)}</p>${(t.animals || []).filter(animal).map(id => `<a class="lnk" href="#/animal/${id}" data-close>${esc(animal(id).common)} in the field guide</a> `).join('')}${t.link ? `<p>${ext(t.link, 'Read more')}</p>` : ''}`);
}

/* ---------- Track ID: upload a photo of a track, get percentage matches ----------
   Everything runs in this browser. The photo is never uploaded anywhere. */
const TQ = [
  { k: 'shape', w: 4, q: 'What does one print look like?', opts: [['paw', '🐾 Round pad with toes in an arc'], ['hand', '✋ Little hand with long fingers'], ['hoof', '🦌 Two pointed halves (a hoof)'], ['bird', '🐦 Thin toes from one point'], ['web', '🦆 Toes joined by webbing'], ['hop', '🐇 Groups of four, two long and two small'], ['lizard', '🦎 Tiny spread toes with a tail line'], ['frog', '🐸 Small starry prints in pairs'], ['slide', '〰️ Slides or crawls without feet']] },
  { k: 'toes', w: 2, q: 'How many toes can you count on the clearest print?', opts: [['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['0', 'No toes']] },
  { k: 'claws', w: 1, q: 'Are there claw marks in front of the toes?', opts: [['y', 'Yes, little dots or scratches'], ['n', 'No claw marks']] },
  { k: 'size', w: 2, q: 'How long is one print?', opts: [['T', 'Under 1 in (smaller than a quarter)'], ['S', '1 to 2.5 in (quarter to half a card)'], ['M', '2.5 to 4 in (about a credit card)'], ['L', 'Over 4 in (bigger than a credit card)']] },
  { k: 'drag', w: 1, q: 'Is there a line dragged between the prints?', opts: [['y', 'Yes, a tail or belly line'], ['n', 'No line']] },
];
const NEAR = { 'lizard|frog': .5, 'bird|web': .5, 'paw|hand': .4, 'hand|lizard': .35, 'paw|hop': .3, 'hoof|paw': .15, 'slide|lizard': .3 };
const near = (a, b) => NEAR[a + '|' + b] ?? NEAR[b + '|' + a] ?? 0;
const SZ = 'TSML';
const prof = a => { const [shape, toes, claws, size, drag] = a.track.p.split(' '); return { shape, toes: toes.split('/'), claws, size, drag }; };
function keyScore(a, ans) {
  const p = prof(a); let got = 0, max = 0;
  for (const q of TQ) {
    const v = ans[q.k]; if (!v) continue; max += q.w;
    if (q.k === 'shape') got += q.w * (p.shape === v ? 1 : near(p.shape, v));
    else if (q.k === 'toes') got += q.w * (p.toes.includes(v) ? 1 : p.toes.some(t => Math.abs(+t - +v) === 1 && +t && +v) ? .5 : 0);
    else if (q.k === 'size') { const d = Math.abs(SZ.indexOf(p.size) - SZ.indexOf(v)); got += q.w * (d === 0 ? 1 : d === 1 ? .45 : 0); }
    else got += q.w * (p[q.k] === v ? 1 : 0);
  }
  return max ? got / max : null;
}
/* Picture features: a small edge-direction map (like a HOG descriptor), compared
   with the sample prints in every turn and mirror. A best guess, not a lab test. */
const DS = 96, CELL = 12, NB = 9;
function grayOf(src, rot, flip) {
  const c = document.createElement('canvas'); c.width = c.height = DS; const x = c.getContext('2d', { willReadFrequently: true });
  const s = Math.min(src.width || src.naturalWidth, src.height || src.naturalHeight), w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
  x.translate(DS / 2, DS / 2); x.rotate(rot * Math.PI / 2); if (flip) x.scale(-1, 1);
  x.filter = 'blur(1px)';
  x.drawImage(src, (w - s) / 2 + s * .08, (h - s) / 2 + s * .08, s * .84, s * .84, -DS / 2, -DS / 2, DS, DS);
  const d = x.getImageData(0, 0, DS, DS).data, g = new Float32Array(DS * DS);
  let m = 0; for (let i = 0; i < g.length; i++) { g[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]; m += g[i]; }
  m /= g.length; let v = 0; for (let i = 0; i < g.length; i++) { g[i] -= m; v += g[i] * g[i]; }
  v = Math.sqrt(v / g.length) || 1; for (let i = 0; i < g.length; i++) g[i] /= v;
  return g;
}
function hog(g) {
  const n = DS / CELL, H = new Float32Array(n * n * NB + n * n);
  for (let y = 1; y < DS - 1; y++) for (let x = 1; x < DS - 1; x++) {
    const i = y * DS + x, gx = g[i + 1] - g[i - 1], gy = g[i + DS] - g[i - DS], mg = Math.hypot(gx, gy);
    let a = Math.atan2(gy, gx); if (a < 0) a += Math.PI; const b = Math.min(NB - 1, Math.floor(a / Math.PI * NB));
    const c = (Math.floor(y / CELL) * n + Math.floor(x / CELL)); H[c * NB + b] += mg;
  }
  // add a coarse dark-blob map: pressed-in toes read as shadows
  const off = n * n * NB;
  for (let y = 0; y < DS; y++) for (let x = 0; x < DS; x++) { const v = g[y * DS + x]; if (v < -.6) H[off + Math.floor(y / CELL) * n + Math.floor(x / CELL)] += -v * 2; }
  let s = 0; for (const v of H) s += v * v; s = Math.sqrt(s) || 1; for (let i = 0; i < H.length; i++) H[i] /= s;
  return H;
}
const cos = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
let REF = null;
async function refs() {
  if (REF) return REF;
  REF = await Promise.all(TRACKS.map(async t => ({ t, h: hog(grayOf(await loadImg(trackImg(t.id)), 0, 0)) })));
  return REF;
}
async function photoMatch(dataUrl) {
  const im = await loadImg(dataUrl), R = await refs();
  const vars = []; for (let r = 0; r < 4; r++) for (let f = 0; f < 2; f++) vars.push(hog(grayOf(im, r, f)));
  const sims = R.map(({ t, h }) => ({ gid: t.gid, s: Math.max(...vars.map(v => cos(v, h))) }));
  const ex = sims.map(x => Math.exp(14 * x.s)), sum = ex.reduce((a, b) => a + b, 0);
  const out = {}; sims.forEach((x, i) => { out[x.gid] = ex[i] / sum; });
  return out;
}
let tid = { img: null, ans: {}, photo: null, busy: false };
function tidResults() {
  const answered = TQ.filter(q => tid.ans[q.k]).length;
  const pool = A.filter(a => a.track);
  let rows = [];
  if (answered) {
    rows = pool.map(a => { let k = keyScore(a, tid.ans), p = tid.photo && tid.photo[a.id];
      const s = p != null ? k * .85 + Math.min(1, p * 2.5) * .15 : k * .92;
      return [s, a]; });
  } else if (tid.photo) {
    rows = Object.entries(tid.photo).map(([id, p]) => [p, animal(id)]).filter(r => r[1]);
  }
  rows = rows.filter(r => r[0] >= .25).sort((x, y) => y[0] - x[0]).slice(0, 8);
  if (!rows.length) return answered || tid.photo ? '<p class="mut">Nothing matches closely yet. Try answering more questions, or check “Not sure” answers.</p>' : '';
  return `<div class="eyb">${answered ? 'Best matches' : 'Photo match against our sample prints'}</div>
  <div class="mlist">${rows.map(([s, a]) => { const pc = Math.round(s * 100); return `<button class="match" data-card="${a.id}"><img src="${thumb(a.id)}" alt=""><span class="mi"><b>${esc(a.common)}</b><i>${esc(a.scientific)}</i><span class="bar"><i style="width:${pc}%"></i></span><small>${esc(a.track.text)}</small></span><span class="pc">${pc}%</span></button>`; }).join('')}</div>
  ${answered ? '' : '<p class="mut" style="font-size:0.875rem">Answer the questions below to match against every animal in the guide, not only our eight sample prints.</p>'}`;
}
function tidView() {
  return `<div class="gamecard tid" id="tid"><div class="h2">Identify a track</div>
  <p class="mut" style="margin-top:2px">Choose or take a photo of a track. We compare it with our sample prints and the track of every animal in the guide, then show the closest matches. Your photo stays on this device.</p>
  <label class="bt w upl"><input type="file" accept="image/*" id="tfile" class="sr"><span aria-hidden="true">📷 </span>${tid.img ? 'Use a different photo' : 'Choose or take a track photo'}</label>
  ${tid.img ? `<div class="track"><img src="${tid.img}" alt="Your track photo">${tid.busy ? '<span class="n">Reading…</span>' : ''}</div>` : ''}
  <p class="mut" style="font-size:0.8125rem">Tip: shoot straight down, in low side light, with a coin or key beside the print for size.</p>
  ${tidResults()}
  <div class="eyb">Look at your track</div>
  ${TQ.map(q => `<div class="tq"><b>${esc(q.q)}</b><div class="opts sm">${q.opts.map(([v, l]) => `<button data-tq="${q.k}" data-v="${v}" aria-pressed="${tid.ans[q.k] === v}" class="${tid.ans[q.k] === v ? 'on' : ''}">${esc(l)}</button>`).join('')}</div></div>`).join('')}
  <div class="btns"><button class="bt s" data-tidreset>Start over</button>${tid.img ? '<a class="bt" href="#/sightings/new">Log it as a sighting</a>' : ''}</div>
  <p class="mut" style="font-size:0.8125rem">Percentages show how closely your track fits each animal. It is a best guess, not a scientific ID. For an expert opinion, post your photo on ${ext('https://www.inaturalist.org/', 'iNaturalist')}.</p></div>`;
}
async function tidFile(f) {
  try { tid.img = await shrink(f); } catch { return toast('That photo could not be read'); }
  tid.busy = true; tid.photo = null; render(true);
  try { tid.photo = await photoMatch(tid.img); } catch { toast('Could not compare the photo. Answer the questions instead.'); }
  tid.busy = false; render(true);
  const r = document.querySelector('.mlist'); if (r) { r.scrollIntoView({ behavior: smooth(), block: 'center' }); say('Photo compared. The closest matches are listed.'); }
}
/* Gallery card: the quick card, with the way into the full almanac page */
function openCard(id) {
  const a = animal(id); if (!a) return; const i = a.sections.idr;
  sheet(a.common, `<div class="gcard"><img src="${photo(a.id)}" alt="${esc(a.common)}"><div class="gbody"><small>${a.category.toUpperCase()} ${pill(a)}</small><div class="h2">${esc(a.common)}</div><i class="mut">${esc(a.scientific)}</i>
    <div class="facts">${fact('Size', i.traits.size)}${fact('Eats', i.traits.diet)}${fact('Lives', i.traits.lifespan)}${fact('Range', i.traits.nativeRange)}</div>
    ${a.track ? `<p><b>Its track:</b> ${esc(a.track.text)}</p>` : ''}
    <p><b>Spot it:</b> ${esc(a.sections.spot.fieldMarks[0])}</p>
    <div class="btns"><a class="bt w" href="#/animal/${a.id}" data-close>Open the full almanac page ›</a><a class="bt s" href="#/guide" data-close>Field guide</a></div></div></div>`);
}

/* ---------- Insect almanac ---------- */
V.insects = () => {
  nb('Insect almanac', back('#/guide', 'Guide'));
  const I = L.insects, bugs = A.filter(a => a.category === 'insect' || a.category === 'spider');
  const mo = new Date().getMonth();
  const out = bugs.filter(a => a.sections.spot.months[mo] >= 2);
  return `<div class="cover" style="background-image:url('${photo('zebra-longwing')}');min-height:200px"><div class="disp">Insect <em>almanac</em></div><p>${esc(I.intro)}</p></div>
  <div class="eyb">Out this month · ${new Date().toLocaleString([], { month: 'long' })}</div>
  <div class="strip">${out.map(a => `<a class="spot" href="#/animal/${a.id}"><img src="${thumb(a.id)}" alt=""><div><b>${esc(a.common)}</b><span>${esc(a.sections.spot.fieldMarks[0])}</span></div></a>`).join('') || '<p class="mut">A quiet month. Check warm afternoons.</p>'}</div>
  <div class="eyb">All ${bugs.length} insects and spiders in the guide</div>
  <div class="grid slide">${bugs.map(a => `<a class="tile" href="#/animal/${a.id}"><img src="${thumb(a.id)}" alt="" loading="lazy"><small>${a.category === 'spider' ? 'ARACHNID' : 'INSECT'} ${pill(a)}</small><b>${esc(a.common)}</b><i>${esc(a.scientific)}</i></a>`).join('')}</div>
  ${card('An insect\'s body', `<div class="facts">${I.anatomy.map(([k, v]) => fact(k, v)).join('')}</div><p class="mut">${esc(I.notinsects)}</p>`)}
  ${card('Life cycles', I.cycles.map(([t, s, who, ids]) => `<p><b>${esc(t)}</b><br>${esc(s)}<br><span class="mut">${esc(who)}</span><br>${ids.filter(animal).map(id => `<a class="lnk" href="#/animal/${id}">${esc(animal(id).common)}</a>`).join(' · ')}</p>`).join(''))}
  ${card('The big insect orders', I.orders.map(([o, n, t]) => `<p><b>${esc(n)}</b> <span class="mut">${esc(o)}</span><br>${esc(t)}</p>`).join(''), { f: 1 })}
  ${card('Month by month', I.calendar.map(([m, t], k) => `<p ${k === mo ? 'style="background:var(--chip);border-radius:10px;padding:6px 8px"' : ''}><b>${esc(m)}</b><br>${esc(t)}</p>`).join(''), { f: 1 })}
  ${card('Pollinators', `<p>${esc(I.pollinators)}</p>`, { f: 1 })}
  ${card('How to watch insects', ul(I.watch), { f: 1 })}
  ${card('Stings and bites: first aid', I.stings.map(([k, v]) => `<p><b>${esc(k)}</b><br>${esc(v)}</p>`).join('') + '<p class="mut">For allergic reactions, call 911.</p>', { f: 1, w: 1 })}
  ${card('Keep exploring', I.links.map(([u, l]) => `<p>${ext(u, l)}</p>`).join(''), { f: 1 })}
  ${foot()}`;
};
/* ---------- People and animals (Lore) ---------- */
const SIB = { bricolore: ['/bricolore/', 'BricoLore'], butterlore: ['/butterlore/', 'ButterLore'] };
let humanIx = 0;
function humansView() {
  const H = L.humans, h = H[humanIx] || H[0];
  return `<p class="mut">How people have lived with animals: food, clothing, tools, trade, names and museums.</p>
  <div class="hchips" role="group" aria-label="Topics">${H.map((x, i) => `<button aria-pressed="${i === humanIx}" class="${i === humanIx ? 'on' : ''}" data-human="${i}"><i aria-hidden="true">${x.em}</i>${esc(x.title)}</button>`).join('')}</div>
  <div class="card"><div class="h2">${esc(h.title)}</div><p><b>${esc(h.lead)}</b></p>${h.body.map(t => `<p>${esc(t)}</p>`).join('')}
  ${h.parts ? `<div class="parts">${h.parts.map(([k, v]) => `<div class="part"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}</div>` : ''}
  ${h.ranks ? `<div class="ranks">${h.ranks.map(([r, n, m], i) => `<div style="margin-left:${i * 10}px"><small>${esc(r)}</small><b>${esc(n)}</b><span class="mut">${esc(m)}</span></div>`).join('')}</div>` : ''}
  ${h.timeline ? `<div class="tl2">${h.timeline.map(([y, e]) => `<p><b>${esc(y)}</b> ${esc(e)}</p>`).join('')}</div>` : ''}
  ${(h.animals || []).filter(animal).length ? `<p>${h.animals.filter(animal).map(id => `<a class="lnk" href="#/animal/${id}">${esc(animal(id).common)}</a>`).join(' · ')}</p>` : ''}
  ${(h.links || []).map(([u, l]) => `<p>${ext(u, l)}</p>`).join('')}
  ${(h.more || []).map(([k, l]) => `<p class="sib">${esc(l)} <a href="${SIB[k][0]}">in ${SIB[k][1]}</a></p>`).join('')}
  <div class="stepnav"><button class="bt s" data-human="${Math.max(0, humanIx - 1)}" ${humanIx ? '' : 'disabled'}>‹ Back</button><span class="mut">${humanIx + 1} of ${H.length}</span><button class="bt s" data-human="${Math.min(H.length - 1, humanIx + 1)}" ${humanIx < H.length - 1 ? '' : 'disabled'}>Next ›</button></div></div>`;
}
/* ---------- extra almanac sections on each animal page ---------- */
function moreSections(a) {
  const l = a.sections.learn, s = a.sections.spot, t = a.taxonomy, q = encodeURIComponent(a.scientific.replace(/ spp\.$/, ''));
  let h = '';
  if (s.behavior || s.when) h += card('Behavior and timing', (s.behavior ? `<p>${esc(s.behavior)}</p>` : '') + (s.when ? `<p><b>When:</b> ${esc(s.when)}</p>` : ''), { f: 1 });
  if (a.track) h += card('Its track', `<p>${esc(a.track.text)}</p><a class="lnk" href="#/trackid">Identify a track photo</a>`, { f: 1 });
  return h;
}
function learnMore(a) {
  const l = a.sections.learn, t = a.taxonomy, q = encodeURIComponent(a.scientific.replace(/ spp\.$/, ''));
  let h = '';
  if (l.lifeCycle) h += card('Life cycle', `<ol class="lc">${l.lifeCycle.map(x => `<li><b>${esc(x.stage)}</b> ${esc(x.text)}</li>`).join('')}</ol>`, { f: 1 });
  if (l.ecology) h += card('Food web', `<p>${esc(l.ecology)}</p>`, { f: 1 });
  if (l.people) h += card('People and this animal', `<p>${esc(l.people)}</p><a class="lnk" href="#/lore/humans">People and animals in Lore</a>`, { f: 1 });
  if (l.history && l.history.timeline) h += card('Timeline', l.history.timeline.map(x => `<p><b>${esc(x.year)}</b> ${esc(x.event)}</p>`).join(''), { f: 1 });
  if (t) h += card('Taxonomy', `<div class="ranks">${[['Kingdom', t.kingdom], ['Phylum', t.phylum], ['Class', t.class], ['Order', t.order], ['Family', t.family], ['Genus', t.genus], ['Species', t.species]].map(([r, n], i) => `<div style="margin-left:${i * 8}px"><small>${r}</small><b>${esc(n)}</b></div>`).join('')}</div><a class="lnk" href="#/lore/humans/taxonomy">How naming works</a>`, { f: 1 });
  const src = (l.sources || []).map(x => `<p>${ext(x.url, x.title)} <span class="mut">${esc(x.publisher || '')}</span></p>`).join('');
  h += card('Sources and further reading', src + `<p>${ext('https://www.inaturalist.org/taxa/search?q=' + q, 'iNaturalist: photos and map')}</p><p>${ext('https://www.gbif.org/species/search?q=' + q, 'GBIF: world records')}</p><p>${ext('https://en.wikipedia.org/w/index.php?search=' + q, 'Wikipedia')}</p><p>${ext('https://animaldiversity.org/search/?q=' + q, 'Animal Diversity Web, University of Michigan')}</p>`, { f: 1 });
  return h;
}

V.ask = () => X.askView();
V.about = () => X.about();
const installHelp = () => `<p>Put BackyardLore on your Home Screen. It opens full screen and works without a connection, without an app store.</p><button class="bt w install" data-install>Install BackyardLore</button>
  <p><b>Android, in Chrome:</b> tap the menu (three dots), then Add to Home screen or Install and create shortcut, then Install.</p><p><b>Samsung Internet or Firefox:</b> open the menu, then Add to Home screen or Install.</p><p><b>iPhone or iPad:</b> tap Share, then Add to Home Screen.</p>`;

/* ---------- Compact: the rows ---------- */
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const rowPic = id => innerWidth < 860 ? thumb(id) : photo(id);
const ROWS = [ // key, address, name, line under it, photo, how far down the photo the animal is
  ['day', '#/day', 'Animal of the day', () => A ? today().common : 'A new neighbor every day', () => A && rowPic(today().id)],
  ['guide', '#/guide', 'Field guide', () => `${A ? A.length : 103} animals and their tracks`, () => rowPic('florida-panther'), '52%'],
  ['who', '#/who', 'Who did I see?', () => 'Answer three questions', () => rowPic('eastern-screech-owl'), '22%'],
  ['sight', '#/notes', 'Notebook', () => { const n = store.get().length; return n ? count(n, 'sighting', 'sightings') + ' saved here' : 'Sightings, weather and notes'; }, () => rowPic('great-blue-heron'), '5%'],
  ['wx', '#/weather', 'Field weather', () => { const w = wxNow(); return w ? `${Math.round(w.temp)}° in ${w.place}` : 'See who is likely out'; }, () => rowPic('roseate-spoonbill'), '22%'],
  ['tracks', '#/tracks', 'Games', () => 'Daily Track and eight more', () => trackImg('black-bear')],
  ['lore', '#/lore', 'Lore', () => 'People, tales and field skills', () => rowPic('florida-black-bear'), '60%'],
  ['ask', '#/ask', 'Ask BackyardLore', () => 'Answers from our own notes', () => rowPic('green-treefrog'), '50%'],
  ['me', '#/progress', 'My progress', () => A ? `${speciesSeen()} of ${A.length} species seen` : 'Species and badges', () => rowPic('monarch'), '45%'],
  ['report', '#/report', 'Report a sighting', () => 'Where your record helps', () => rowPic('bald-eagle'), '45%'],
  ['help', '#/help', 'Help and walkthrough', () => 'Tour, install and credits', () => rowPic('raccoon'), '25%'],
];
const inRow = v => ({ home: '', day: 'day', who: 'who', wx: 'wx', ask: 'ask', progress: 'me', report: 'report', help: 'help', about: 'help' })[v];
let openRow = '';
// As on BrothLore: the open row comes first and the others shrink to small tiles after it, in the page's order as well as on screen.
function drawRows() {
  if (CL) return; const box = $('#rows');
  if (!box.children.length) { box.innerHTML = ROWS.map(([k, , t]) => `<div class="rw rw-${k}" data-r="${k}"><h2><button aria-expanded="false" aria-controls="p-${k}" data-row="${k}"><b>${t}</b><span class="sub"></span></button></h2><div class="pn" id="p-${k}" hidden></div></div>`).join(''); $('#pfoot').innerHTML = `<p class="foot">A BrunchLore™ app. You do not need an account, and there are not any ads or trackers. <a href="/backyardlore/animals/">Animals A to Z</a> · <a href="${BASE}support/">Support</a> · <a href="${BASE}privacy/">Privacy</a></p>`; }
  document.body.classList.toggle('one-open', !!openRow);
  const rowOf = k => box.querySelector(`[data-r="${k}"]`), want = [...ROWS.map(r => r[0])].sort((a, b) => (b === openRow) - (a === openRow));
  // Open: that row, then the rest in one line that scrolls sideways. Closed: all of them in order.
  let line = $('#rest');
  if (want.join() !== [...box.querySelectorAll('.rw')].map(r => r.dataset.r).join() || !!openRow !== !!line) {
    if (openRow && !line) { line = document.createElement('nav'); line.id = 'rest'; line.setAttribute('aria-label', 'Everything else'); }
    const rows = want.map(rowOf);
    if (openRow) { line.append(...rows.slice(1)); if (line.parentNode === box) box.prepend(rows[0]); else box.replaceChildren(rows[0], line); line.scrollLeft = 0; dress(box); }
    else box.replaceChildren(...rows);
  }
  ROWS.forEach(([k, , , sub, img, at]) => { const r = rowOf(k), b = r.querySelector('button'), on = k === openRow, u = img();
    b.setAttribute('aria-expanded', on); r.classList.toggle('on', on); b.querySelector('.sub').textContent = sub(); if (u && b.dataset.u !== u) { b.dataset.u = u; b.style.setProperty('--p', `url('${u}')`); if (at) b.style.setProperty('--at', at); }
    const p = r.querySelector('.pn'); if (on && main.parentNode !== p) p.append(nbEl, main); p.hidden = !on; });
  if (!openRow && main.parentNode !== $('#park')) $('#park').append(nbEl, main);
}
const rowBtn = k => document.querySelector(`[data-row="${k}"]`);

/* ---------- router ---------- */
const NEEDS_LORE = /^(lore|insects|animal|ask|about|game)$/; // pages that wait for the second download
let shown = null;
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [a, b, c] = parts;
  let tab = 'home', view = 'home';
  if (a === 'guide') { tab = 'guide'; view = 'guide'; }
  else if (a === 'animal') { tab = 'guide'; view = 'animal'; st.id = b; }
  else if (a === 'who') { tab = 'guide'; view = 'who'; }
  else if (a === 'tracks') { tab = 'tracks'; view = 'tracks'; }
  else if (a === 'trackid') { tab = 'tracks'; view = 'trackid'; }
  else if (a === 'games' && (b === 'tracks' || X.isGame(b))) { tab = 'tracks'; view = 'game'; st.game = b; st.gsub = c || ''; }
  else if (a === 'games') { tab = 'tracks'; view = 'tracks'; }
  else if (a === 'ask' || a === 'about') view = a;
  else if (a === 'sightings' && b === 'new') { tab = 'sight'; view = 'form'; st.id = c || ''; st.sid = ''; }
  else if (a === 'sightings' && b && c === 'edit') { tab = 'sight'; view = 'form'; st.id = ''; st.sid = b; }
  else if (a === 'sightings' && b) { tab = 'sight'; view = 'detail'; st.sid = b; }
  else if (a === 'sightings' || a === 'notes' && !b) { tab = 'sight'; view = 'notes'; st.seg = 'sightings'; }
  else if (a === 'notes' && b === 'journal' && c === 'new') { tab = 'sight'; view = 'jform'; st.jid = ''; }
  else if (a === 'notes' && b === 'journal' && parts[3] === 'edit') { tab = 'sight'; view = 'jform'; st.jid = c; }
  else if (a === 'notes' && b === 'journal' && c) { tab = 'sight'; view = 'jdetail'; st.jid = c; }
  else if (a === 'notes') { tab = 'sight'; view = 'notes'; st.seg = b === 'weather' ? 'weather' : 'journal'; }
  else if (a === 'lore') { tab = 'lore'; view = 'lore'; st.part = b; st.sub = c || ''; }
  else if (a === 'insects') { tab = 'guide'; view = 'insects'; }
  else if (!CL && /^(day|weather|progress|report|help)$/.test(a)) view = a === 'weather' ? 'wx' : a;
  if (a === 'tour') { history.replaceState(null, '', '#/'); setTimeout(() => window.BLTour && BLTour.open(1)); }
  const row = CL ? '' : inRow(view) ?? tab, left = openRow;
  if (!CL) { openRow = row; drawRows(); }
  st.view = view; if (view === 'animal') part = 'Overview'; if (view !== 'form') pending = null;
  if (!L && NEEDS_LORE.test(view)) { main.innerHTML = '<p class="mut">Opening the almanac…</p>'; rest.then(route); }
  if (tabsEl && !tabsEl.children.length) tabsEl.innerHTML = TABS.map(([, i, l, h]) => `<a href="${h}"><i aria-hidden="true">${i}</i><span>${l}</span></a>`).join('');
  if (tabsEl) [...tabsEl.children].forEach((t, k) => { if (TABS[k][0] === tab) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
  if (!L && NEEDS_LORE.test(view)) return;
  render();
  // A new page: the keyboard and the screen reader start at its title.
  if (!CL) { // a row that opens keeps the keyboard on its own button; a page inside it starts at its title
    const b = rowBtn(row || left), h = row && nbEl.classList.contains('sub') ? nbEl.querySelector('.t') : b;
    if (shown !== null && h && !document.querySelector('dialog[open]')) h.focus({ preventScroll: true });
    shown = view; return;
  }
  if (shown !== null) { const h = view === 'home' ? main.querySelector('h1') : nbEl.querySelector('h1'); if (h) h.focus({ preventScroll: true }); }
  shown = view;
}
// One page: every card starts closed, one opens at a time, and long lists swipe sideways, so a page always fits the screen.
function tidy(openWas) {
  if (/^(animal|insects|notes|detail)$/.test(st.view)) main.querySelectorAll('.card>.ch>button').forEach(b => fold(b.closest('.card'), !openWas.includes(b.textContent)));
  if (st.view === 'animal') groups();
  if (CL && !openWas.length && st.view === 'animal') main.querySelectorAll('.cards[data-g=Overview]>.card:first-child').forEach(c => fold(c, false)); // the app opens the first card
  main.querySelectorAll('.h2,.eyb,.form .sec,.empty>b').forEach(h => { if (h.closest('.lore-nav')) return; h.setAttribute('role', 'heading'); h.setAttribute('aria-level', (h.closest('.cb') ? 3 : 2) + (CL ? 0 : 1)); });
  if (!CL) main.querySelectorAll('.ch').forEach(h => h.setAttribute('aria-level', 3)); // the rows are level 2
  dress(main);
  reach();
}
// Rows that scroll sideways: a name for the screen reader, a faded edge while there is more that way, and arrow buttons for a mouse.
const edges = s => { const over = s.scrollWidth - s.clientWidth, on = getComputedStyle(s).overflowX !== 'visible'; s.classList.toggle('more-l', on && s.scrollLeft > 4); s.classList.toggle('more-r', on && over - s.scrollLeft > 4); const n = s.nextElementSibling; if (n && n.matches('.nudges')) n.hidden = !on || over < 5; };
const sizes = 'ResizeObserver' in window && new ResizeObserver(l => l.forEach(e => edges(e.target)));
function dress(root) {
  root.querySelectorAll('.slide,.slide1,.strip,.chips,.flinks,.lore-nav,.tiles.line,.parts,#rest').forEach(s => {
    if (s.dataset.sr) return; s.dataset.sr = 1;
    if (!s.matches('nav,[aria-label]')) { s.setAttribute('role', 'group'); s.setAttribute('aria-label', s.dataset.l || (s.previousElementSibling && s.previousElementSibling.textContent.slice(0, 60)) || 'More'); }
    const n = document.createElement('div'); n.className = 'nudges'; n.hidden = true; n.innerHTML = '<button data-nudge="-1" aria-label="Scroll back">‹</button><button data-nudge="1" aria-label="Scroll on">›</button>'; s.after(n);
    s.addEventListener('scroll', () => edges(s), { passive: true }); if (sizes) sizes.observe(s); edges(s);
  });
  // A list of three or more cards that open gets one button for all of them.
  new Set([...root.querySelectorAll('.card>.ch')].map(h => h.parentNode.parentNode)).forEach(box => {
    const list = [...box.children].filter(c => c.matches('.card') && c.querySelector(':scope>.ch')); if (list.length < 3 || box.querySelector(':scope>.xp')) return;
    const x = document.createElement('div'); x.className = 'xp'; x.innerHTML = '<button data-xall></button>'; list[0].before(x); xname(box);
  });
}
const foldsIn = box => [...box.children].filter(c => c.matches('.card') && c.querySelector(':scope>.ch'));
const xname = box => { const b = box.querySelector(':scope>.xp>button'); if (b) b.textContent = foldsIn(box).every(c => !c.classList.contains('f')) ? 'Collapse all' : 'Expand all'; };
// A box that scrolls and holds nothing to focus gets a focus stop, so the keyboard can scroll it.
function reach() {
  main.querySelectorAll('.cb,.step,.why,.cap,.strip,.slide1,.parts,.acards,[data-view=lore] .card').forEach(e => {
    if ((e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) && e.clientHeight && !e.querySelector('a[href],button,input') && /auto|scroll/.test(getComputedStyle(e).overflowY + getComputedStyle(e).overflowX)) { e.tabIndex = 0; e.setAttribute('role', 'group'); const h = e.closest('.card') && e.closest('.card').querySelector('.ch button'); if (!e.dataset.l) e.setAttribute('aria-label', h ? h.firstChild.textContent : (e.querySelector('b,.h2') || e).textContent.slice(0, 60)); }
  });
}
function fold(c, shut) { c.classList.toggle('f', shut); const h = c.querySelector('button.h'); h.setAttribute('aria-expanded', !shut); xname(c.parentNode); if (c.closest('#hits')) openKinds[shut ? 'delete' : 'add'](h.firstChild.textContent); if (!shut) reach(); }
// The animal page in four parts, the same as the app: Overview, Spot it, Learn, Report it.
let part = 'Overview';
function groups() {
  if (!main.querySelector('.foot')) return; // that animal is not in the guide, and the page is on its way back
  const box = {}, names = ['Overview', 'Spot it', 'Learn', 'Report it']; let cur = 'Overview';
  [...main.children].forEach(el => {
    if (el.matches('.eyb') && ['Spot it', 'Learn', 'Lessons', 'Report it'].includes(el.textContent)) { cur = el.textContent === 'Lessons' ? 'Learn' : el.textContent; el.remove(); return; }
    if (el.matches('.card')) (box[cur] ||= []).push(el);
  });
  const nav = document.createElement('nav'); nav.className = 'seg'; nav.setAttribute('aria-label', 'Parts of this page');
  nav.innerHTML = names.map(n => `<button data-part="${n}" aria-pressed="${n === part}">${n}</button>`).join('');
  main.querySelector('.foot').before(nav);
  names.forEach(n => { const d = document.createElement('div'); d.className = 'cards'; d.dataset.g = n; d.hidden = n !== part; d.append(...(box[n] || [])); main.querySelector('.foot').before(d); });
}
let pressed = null; // the button behind this redraw; Safari doesn't focus a button that is tapped
function render(keepScroll) {
  const tv = $('#town') && $('#town').value;
  const y = scrollY;
  const was = main.contains(document.activeElement) && document.activeElement !== main ? document.activeElement : pressed && main.contains(pressed) ? pressed : null; pressed = null;
  const openWas = keepScroll ? [...main.querySelectorAll('.card:not(.f)>.ch>button')].map(b => b.textContent) : [];
  main.innerHTML = V[st.view](st); main.dataset.view = st.view; document.body.dataset.view = st.view;
  tidy(openWas);
  if (st.view === 'guide') {
    drawHits(st);
    $('#q').addEventListener('input', e => { st.q = e.target.value; drawHits(st); });
  }
  if (WXV() && jget(PK, null) && !freshWx()) refreshWx();
  const tw = $('#town'); if (tw) tw.closest('form').addEventListener('submit', e => { e.preventDefault(); findPlace(tw.value.trim()); });
  const tf = $('#tfile'); if (tf) tf.addEventListener('change', e => { const f = e.target.files[0]; if (f) tidFile(f); });
  const fa = $('#fa'); if (fa) fa.addEventListener('change', () => { $('#fnl').hidden = !!fa.value; });
  if (st.view === 'form') {
    $('#fi').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { draftImg = await shrink(f, 1400); const p = $('#fpv'); p.src = draftImg; p.hidden = false; $('#fx').hidden = false; } catch { toast('That photo could not be read'); }
    });
  }
  if (tv && $('#town')) $('#town').value = tv;
  const lbl = st.view === 'animal' ? (animal(st.id) || {}).common : nbEl.querySelector('.t').textContent;
  document.title = (lbl && lbl !== 'BackyardLore' ? lbl + ' · ' : '') + 'BackyardLore';
  // Redrawing removes the pressed button; give the keyboard the same button back, or the page.
  let to = null;
  if (was && !main.contains(document.activeElement)) {
    const k = JSON.stringify(was.dataset), same = k !== '{}' && [...main.querySelectorAll(was.tagName)].find(x => JSON.stringify(x.dataset) === k && !x.disabled);
    to = main.querySelector('[data-focus]') || (/^(tracks|game|lore)$/.test(st.view) && !same && main.querySelector('[data-q]')) || same || main;
    to.focus({ preventScroll: true });
  }
  if (keepScroll) scrollTo(0, y); else scrollTo(0, 0);
  if (!CL) drawRows(); // the lines under the names follow what was just saved
  if (keepScroll && to && to.matches('[data-focus]')) to.scrollIntoView({ behavior: smooth(), block: 'nearest' }); // the answer, if it is below the fold
}

/* ---------- clicks ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('button,a[data-open],[data-close]');
  if (!b) { const f = e.target.closest('.flip'); if (f && !e.target.closest('a')) turn(f); return; } // a tap anywhere on the card turns it too
  const d = b.dataset; if (main.contains(b)) pressed = b;
  if (d.row) { const r = ROWS.find(x => x[0] === d.row); location.hash = openRow === d.row ? '#/' : r[1]; return; }
  if (X && X.click(b)) return;
  if (d.close !== undefined) { $('#dlg').close(); return; }
  if (d.card) return openCard(d.card);
  if (d.tq) { tid.ans[d.tq] = tid.ans[d.tq] === d.v ? undefined : d.v; return render(true); }
  if (d.tidreset !== undefined) { tid = { img: null, ans: {}, photo: null, busy: false }; return render(); }
  if (d.human !== undefined) { humanIx = +d.human; return render(true); }
  if (d.tale !== undefined) return openTale(+d.tale);
  if (d.flip !== undefined) return turn(b.closest('.flip'), true);
  if (d.find !== undefined) return findPlace(($('#town') || {}).value?.trim());
  if (d.place !== undefined) { const r = wxPlaces[+d.place]; return setPlace({ name: r.name + (r.admin1 ? ', ' + r.admin1 : ''), lat: r.latitude, lon: r.longitude }); }
  if (d.locate !== undefined) { if (!navigator.geolocation) return toast('Location is not available here'); navigator.geolocation.getCurrentPosition(p => setPlace({ name: 'My location', lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }), () => toast('Location was not shared. Type a town instead.'), { maximumAge: 6e5, timeout: 1e4 }); return; }
  if (d.chplace !== undefined) { wxPlaces = []; return render(true); }
  if (d.wxoff !== undefined) return wxOff();
  if (d.logwx !== undefined) return logWx();
  if (d.nopic !== undefined) { draftImg = ''; $('#fpv').hidden = b.hidden = true; $('#fi').value = ''; $('#fi').focus(); return toast('Photo removed'); }
  if (d.delwx) return sure(b, 'Delete', () => { jset(WL, jget(WL, []).filter(x => x.id !== +d.delwx)); toast('Weather log deleted'); render(true); });
  if (d.person !== undefined) { personIx = +d.person; return render(true); }
  if (d.skill) { skillIx = Math.max(0, Math.min(L.skills.length - 1, skillIx + +d.skill)); return render(true); }
  if (d.practised) { const s = jget(SK, []); jset(SK, s.includes(d.practised) ? s.filter(x => x !== d.practised) : [...s, d.practised]); return render(true); }
  if (d.ff !== undefined) { ff.ans = +d.ff; if (ff.ans === ff.q[ff.i][1]) ff.score++; return render(true); }
  if (d.ffnext !== undefined) { ff.i++; ff.ans = null; if (ff.i >= ff.q.length) X.fable(ff.score); return render(true); }
  if (d.ffnew !== undefined) { newFF(); return render(true); }
  if (d.jsave !== undefined) { const t = $('#jt').value.trim(), body = $('#jb').value.trim(); if (!t && !body) return toast('Write a title or a note first');
    const l = jget(JK, []), old = st.jid && l.find(x => x.id === +st.jid), w = $('#jw') && $('#jw').checked ? (old ? old.wx : freshWx()) : null;
    const n = Object.assign(old || { id: Date.now() }, { t: new Date($('#jd').value).getTime() || Date.now(), title: t || 'Field note', body, aid: $('#ja').value, wx: w && { place: w.place, temp: w.temp, code: w.code, wind: w.wind, hum: w.hum } });
    if (!old) l.unshift(n); l.sort((x, y) => y.t - x.t); if (jset(JK, l)) { toast('Note saved'); location.replace('#/notes/journal/' + n.id); } return; }
  if (d.jdel !== undefined) return sure(b, 'Delete this note', () => { jset(JK, jget(JK, []).filter(x => x.id !== +st.jid)); toast('Note deleted'); location.replace('#/notes/journal'); });
  if (d.nudge) { const s = b.parentNode.previousElementSibling; s.scrollBy({ left: d.nudge * s.clientWidth * 0.8, behavior: smooth() }); return; }
  if (d.part) { part = d.part; main.querySelectorAll('[data-part]').forEach(x => x.setAttribute('aria-pressed', x === b)); main.querySelectorAll('.cards').forEach(x => { x.hidden = x.dataset.g !== part; }); reach(); return; }
  if (d.xall !== undefined) { const box = b.closest('.xp').parentNode, l = foldsIn(box), shut = l.every(c => !c.classList.contains('f')); l.forEach(c => fold(c, shut)); return say(shut ? 'All closed' : 'All open'); }
  if (b.classList.contains('h')) { const c = b.closest('.card'); return fold(c, !c.classList.contains('f')); }
  if (d.cat !== undefined) { st.cat = d.cat; document.querySelectorAll('[data-cat]').forEach(x => { x.classList.toggle('on', x.dataset.cat === st.cat); x.setAttribute('aria-pressed', x.dataset.cat === st.cat); }); drawHits(st); return; }
  if (d.who !== undefined) { st.ans.push(d.who); return render(); }
  if (d.whoreset !== undefined) { st.ans = []; return render(); }
  if (d.newgame !== undefined) { newGame(); return render(); }
  if (d.pick) { const t = game.order[game.r]; game.pick = d.pick; if (d.pick === t.id) game.score++; if (navigator.vibrate) navigator.vibrate(d.pick === t.id ? 20 : [30, 40, 30]); return render(true); }
  if (d.next !== undefined) { game.r++; game.pick = null; game.choices = null; return render(); }
  if (d.save !== undefined) return save();
  const s = st.view === 'detail' && store.get().find(x => x.id === +st.sid);
  if (s) {
    const a = animal(s.aid), rec = record(s, a);
    const mark = k => { const log = store.get(), x = log.find(y => y.id === s.id); if (!x.sent.includes(k)) x.sent.push(k); store.set(log); };
    if (d.copy !== undefined) { try { await navigator.clipboard.writeText(rec); toast('Record copied'); } catch { toast('Select the record to copy it'); } return; }
    if (d.open) { try { await navigator.clipboard.writeText(rec); toast('Record copied. Paste it on their form.'); } catch {} return; }
    if (d.tick) { const log = store.get(), x = log.find(y => y.id === s.id); x.sent = x.sent.includes(d.tick) ? x.sent.filter(k => k !== d.tick) : [...x.sent, d.tick]; store.set(log); return render(true); }
    if (d.share !== undefined) {
      const data = { title: 'Sighting: ' + s.name, text: rec };
      try {
        if (imgOf(s) && navigator.canShare) { const blob = await (await fetch(imgOf(s))).blob(); const file = new File([blob], 'sighting.jpg', { type: 'image/jpeg' }); if (navigator.canShare({ files: [file] })) data.files = [file]; }
        if (navigator.share) { await navigator.share(data); return; }
      } catch (err) { if (err && err.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(rec); toast('Sharing is not available here. Record copied instead.'); } catch { toast('Select the record to copy it'); }
      return;
    }
    if (d.del !== undefined) return sure(b, 'Delete this sighting', () => { if (!store.set(store.get().filter(x => x.id !== s.id))) return; putPic(s.id); toast('Sighting deleted'); location.replace('#/notes'); });
  }
});
function turn(f, move) {
  const on = f.classList.toggle('on'), [fa, ba] = [f.querySelector('.fa'), f.querySelector('.ba')];
  fa.inert = on; ba.inert = !on; if (on) ba.scrollTop = 0;
  if (move) { const to = on ? ba : fa.querySelector('[data-flip]'); if (on) to.tabIndex = -1; to.focus({ preventScroll: true }); }
}
// The address hash picks the page, so the skip link moves focus itself.
$('.skip').addEventListener('click', e => { e.preventDefault(); (CL ? main : $('#page')).focus(); });
window.addEventListener('hashchange', () => { if (!X) return; const d = $('#dlg'); if (d.open) d.close(); route(); });

/* ---------- install and offline (Chromebooks, Android, computers) ---------- */
let installer = null;
const savePhotos = async () => { // the installed app keeps every small photo, a few at a time, so the whole guide works offline
  const list = [...TRACKS.map(t => trackImg(t.id)), ...A.map(a => thumb(a.id))];
  for (const u of list) { try { if (!await caches.match(u)) await fetch(u); } catch (e) { return; } }
};
window.addEventListener('beforeinstallprompt', (e) => { installer = e; document.documentElement.classList.add('can-install'); });
window.addEventListener('appinstalled', () => { installer = null; document.documentElement.classList.remove('can-install'); savePhotos(); });
document.addEventListener('click', (e) => { if (!e.target.closest('[data-install]') || !installer) return; installer.prompt(); installer.userChoice.then(() => { installer = null; document.documentElement.classList.remove('can-install'); }); });
const goOffline = () => {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  navigator.serviceWorker.register(BASE + 'sw.js').then(() => navigator.serviceWorker.ready).then(() => { if (installed()) savePhotos(); }).catch(() => {});
};

/* ---------- boot ---------- */
// The guide comes first so the page can show; the lore and the photo credits follow while it is being read.
const load = n => fetch(`${BASE}data/${n}.json`).then(r => { if (!r.ok) throw new Error(n); return r.json(); });
const failed = () => { if (!CL) $('#rows').before(main); main.innerHTML = '<p>BackyardLore could not load its field guide. Please refresh the page.</p>'; };
let rest = null;
drawRows();
load('guide').then(async g => {
  G = g; A = g.animals; S = g.societies;
  rest = Promise.all([load('lore'), load('credits')]).then(([l, c]) => { L = l; CR = c; });
  rest.catch(() => { if (NEEDS_LORE.test(st.view)) failed(); });
  X = window.BLExtras({ esc, card, ul, ext, animal, thumb, photo, trackImg, nb, back, foot, toast, say, sure, sheet, store, jget, jset, shuffle, TRACKS, st, render, imgOf, placeOf, fmtDate, NGSS,
    A: () => A, L: () => L, S: () => S, CR: () => CR, best: () => best.get(), go: h => location.replace(h), pending: p => { pending = p; } });
  await Promise.race([openPics(), new Promise(ok => setTimeout(ok, 1500))]);
  route(); X.refresh(); setTimeout(goOffline, 1500);
  if (st.view === 'home' && window.BLTour) BLTour.first();
}).catch(failed);
})();
