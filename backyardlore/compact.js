/* Saved-data keys keep the old 'beastlore.' name, so visitors don't lose their sightings. */
/* BackyardLore on the web: the app's five tabs as a hash-routed page.
   Sightings live in this browser's localStorage only. Nothing is sent anywhere. */
(() => {
'use strict';
const BASE = new URL('.', document.currentScript && document.currentScript.src ? document.currentScript.src : location.href).href;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const main = $('#main'), nbEl = $('#nb'), tabsEl = $('#tabs');
let G, L, CR, A, S;

const TABS = [
  ['home', '⌂', 'Home', '#/'],
  ['guide', '▦', 'Field guide', '#/guide'],
  ['tracks', '⁂', 'Games', '#/tracks'],
  ['sight', '📓', 'Notebook', '#/notes'],
  ['lore', '❧', 'Lore', '#/lore'],
];
// The Classic page (the app's look) uses line icons; the Compact page keeps its own.
const CL = document.body.classList.contains('cl');
if (CL) TABS.forEach((t, k) => { t[1] = ['<svg class="ic" viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-5.5h4V20"/></svg>', '<svg class="ic" viewBox="0 0 24 24"><rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/></svg>', '<svg class="ic" viewBox="0 0 24 24"><circle cx="7" cy="9" r="2"/><circle cx="12" cy="6.500" r="2"/><circle cx="17" cy="9" r="2"/><path d="M12 12c-3 0-5.500 3-5.500 5.300 0 3 3 1.700 5.500 1.700s5.500 1.300 5.500-1.700C17.500 15 15 12 12 12z"/></svg>', '<svg class="ic" viewBox="0 0 24 24"><path d="M5 4h14v11l-5 5H5zM19 15h-5v5M8.500 8.500h7M8.500 12h5"/></svg>', '<svg class="ic" viewBox="0 0 24 24"><path d="M6 3h13v15H6.500A2.500 2.500 0 0 0 4 20.500V5a2 2 0 0 1 2-2zM19 18v3H6.500M8 3v15"/></svg>'][k]; });
// Lighter copies of img/photos: web/ at full size, thumbs/ 360 px wide for tiles and lists. The originals stay for the iPhone and iPad app.
const photo = id => `${BASE}img/web/${id}.webp`;
const thumb = id => `${BASE}img/thumbs/${id}.webp`;
// A new animal without lighter copies yet still shows its original photo.
document.addEventListener('error', e => { const i = e.target, m = i.tagName === 'IMG' && /\/img\/(?:web|thumbs)\/([^/]+)\.webp$/.exec(i.src); if (m) i.src = `${BASE}img/photos/${m[1]}.jpg`; }, true);
const trackImg = id => `${BASE}img/tracks/${id}.jpg`;

/* ---------- storage ---------- */
const KEY = 'beastlore.sightings', BEST = 'beastlore.tracks.best';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { toast('This browser could not save. Try a smaller photo.'); return false; } },
};
const best = { get: () => +(localStorage.getItem(BEST) || 0), set: v => { try { localStorage.setItem(BEST, v); } catch {} } };

/* ---------- small helpers ---------- */
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2000); };
const card = (t, body, o = {}) => `<section class="card ${o.f ? 'f' : ''} ${o.w ? 'w' : ''}"><button class="h" aria-expanded="${!o.f}">${esc(t)}<span aria-hidden="true">⌄</span></button><div class="cb">${body}</div></section>`;
const pill = a => a.origin === 'invasive' ? '<span class="pill inv">INVASIVE</span>' : a.origin === 'introduced' ? '<span class="pill nn">NON-NATIVE</span>' : '<span class="pill">NATIVE</span>';
const fact = (k, v) => `<div class="fact"><small>${esc(k)}</small>${esc(v)}</div>`;
const ul = a => '<ul class="l">' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
const ext = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;
const fmtDate = t => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const animal = id => A.find(a => a.id === id);
const credit = id => { const c = CR.find(x => x.id === id); return c ? `<p class="credit">Photo: ${esc(c.artist)}, ${esc(c.license)}, ${ext(c.url, 'Wikimedia Commons')}</p>` : ''; };
const today = () => A[Math.floor(Date.now() / 864e5) % A.length];
function nb(title, left = '', right = '') {
  nbEl.classList.toggle('sub', !!left);
  nbEl.innerHTML = `<span>${left}</span><span class="t">${esc(title)}</span><span class="r">${right}</span>`;
}
const back = (href, label = 'Back') => `<a href="${href}">‹ ${esc(label)}</a>`;
const foot = () => `<p class="foot"><b>On Android or a Chromebook? Use it right here in your browser, free.</b> ${CL ? 'Free iPhone, iPad and Apple Watch app coming soon to the App Store. ' : ''}BackyardLore is part of the BrunchLore™ family of Lore apps. It does not need an account, show ads or track you. <button class="lnk install" data-install>Install BackyardLore</button> <a href="/backyardlore/animals/">Animals A to Z</a> · <a href="${BASE}support/">Support</a> · <a href="${BASE}privacy/">Privacy</a></p>`;

/* ---------- views ---------- */
const V = {};

/* ---------- weather (Open-Meteo, asked for only when the visitor sets a place) ---------- */
const PK = 'beastlore.place', WK = 'beastlore.wx', WL = 'beastlore.wxlog', JK = 'beastlore.journal', SK = 'beastlore.skills';
const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { toast('This browser could not save that.'); return false; } };
const WMO = c => c === 0 ? ['☀️', 'Clear'] : c <= 2 ? ['⛅', 'Partly cloudy'] : c === 3 ? ['☁️', 'Overcast'] : c <= 48 ? ['🌫️', 'Fog'] : c <= 57 ? ['🌦️', 'Drizzle'] : c <= 67 ? ['🌧️', 'Rain'] : c <= 77 ? ['❄️', 'Snow'] : c <= 82 ? ['🌦️', 'Showers'] : ['⛈️', 'Thunderstorm'];
const wxLabel = w => w ? `${Math.round(w.temp)}°F, ${WMO(w.code)[1].toLowerCase()}, wind ${Math.round(w.wind)} mph` : '';
const hm = s => s ? new Date(s).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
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
      <p style="margin:2px 0 6px;color:#CFC6B4;font-size:14px">Set your place to see the weather and which animals are likely out.</p>
      <form data-geo><input id="town" placeholder="Town or city, e.g. Tallahassee" autocomplete="address-level2" aria-label="Town or city"></form>
      <div class="places">${(wxPlaces || []).map((r, i) => `<button data-place="${i}">${esc(r.name)}${r.admin1 ? ', ' + esc(r.admin1) : ''} <span style="color:#9c927d">${esc(r.country || '')}</span></button>`).join('')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="gb" data-find>Find</button><button class="gl" data-locate>📍 Use my location</button></div>${att}</div>`;
  }
  if (!w || w.place !== p.name) return `<div class="wx" id="wx"><small>FIELD WEATHER · ${esc(p.name.toUpperCase())}</small><p>Loading the weather…</p>${att}</div>`;
  const [ic, lab] = WMO(w.code);
  return `<div class="wx" id="wx"><small>FIELD WEATHER · ${esc(w.place.toUpperCase())}</small><span class="ic" aria-hidden="true">${ic}</span>
    <div class="tp">${Math.round(w.temp)}°</div><div style="font-weight:700">${lab}</div>
    <div class="row2"><span>H ${Math.round(w.hi)}° · L ${Math.round(w.lo)}°</span><span>💨 ${Math.round(w.wind)} mph</span><span>💧 ${Math.round(w.hum)}%</span><span>🌅 ${hm(w.sunrise)}</span><span>🌇 ${hm(w.sunset)}</span></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="gb" data-logwx>＋ Log weather</button><button class="gl" data-chplace>Change place</button></div>${att}</div>`;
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
  return `<div class="ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#EFE6D2" stroke-width="7"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="#C9A04A" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f)}" transform="rotate(-90 32 32)"/><text x="32" y="38" text-anchor="middle">${shown ?? v}</text></svg>${label}</div>`; };

V.home = () => {
  nb('BackyardLore');
  const t = today(), log = store.get(), w = freshWx() && jget(PK, null) ? jget(WK, null) : null;
  const species = new Set(log.map(s => s.aid).filter(Boolean)).size;
  const spots = spotting(w);
  const i = t.sections.idr;
  return `<div class="planet" style="background-image:url('${BASE}img/planet.webp')"><small>PLANET BACKYARDLORE</small><div class="disp">Meet the neighbors <em>with tails.</em></div><p>The guide starts with Florida; more regions are coming.</p></div>
  <div class="flip aotd" role="button" tabindex="0" data-flip aria-label="Animal of the day: ${esc(t.common)}. Select to flip."><div class="in">
      <div class="fa"><img src="${photo(t.id)}" alt=""><span class="hint">Flip card</span><div><small>ANIMAL OF THE DAY</small><b>${esc(t.common)}</b><i>${esc(t.scientific)}</i></div></div>
      <div class="ba"><small>QUICK FACTS</small><b> ${esc(t.common)}</b><p><b>Size:</b> ${esc(i.traits.size)}</p><p><b>Eats:</b> ${esc(i.traits.diet)}</p><p><b>Lives:</b> ${esc(i.traits.lifespan)}</p>
        <a class="lnk" href="#/animal/${t.id}">Open the full page ›</a></div></div></div>
  <div class="tiles four">
    <a class="tl g" href="#/sightings/new" data-i="＋"><i>＋</i><b>Log a sighting</b></a><a class="tl o" href="#/who" data-i="🔎"><i>🔎</i><b>Who did I see?</b></a>
    <a class="tl e" href="#/tracks" data-i="🐾"><i>🐾</i><b>Games</b></a><a class="tl f" href="#/notes/weather" data-i="📓"><i>📓</i><b>Notebook</b></a>
  </div>
  ${card(w ? `Field weather · ${w.place} · ${Math.round(w.temp)}°` : 'Field weather: who is likely out?', wxCard() + (w ? `<div class="eyb">Spotting forecast</div><div class="strip">${spots.map(s => s.warn ? `<div class="spot warn"><b>⛈️ Stay safe</b><span>${esc(s.text)}</span></div>` : `<a class="spot" href="#/animal/${s.id}"><img src="${thumb(s.id)}" alt=""><div><b>${esc(animal(s.id).common)}</b><span>${esc(s.why)}</span></div></a>`).join('') || '<p class="mut">A quiet day. Try a walk at dusk.</p>'}</div>` : ''), { f: !wxPlaces })}
  ${card('My progress', `<div class="rings">${ring(species, A.length, 'Species seen', `${species}/${A.length}`)}${ring(log.length, 10, 'Sightings')}${ring(best.get(), 8, 'Tracks best')}${ring(jget(WL, []).length, 10, 'Weather logs')}</div>`, { f: 1 })}
  ${card('Where to report', '<p>From the whole world down to Florida, these groups turn sightings into science.</p>' + Object.values(S).map(s => `<p>${ext(s.url, s.name)}<br><span class="mut">${esc(s.scope)}</span></p>`).join(''), { f: 1 })}
  ${card('Wildlife counts', `<p>🐦 The Christmas Bird Count runs 14 December to 5 January. ${ext('https://www.audubon.org/community-science/christmas-bird-count', 'Join a count')}</p>`, { f: 1 })}
  ${foot()}`;
};
async function refreshWx(force) {
  if (wxBusy) return; wxBusy = true;
  try { await loadWx(force); } catch { toast('The weather could not load. Try again soon.'); }
  wxBusy = false; if (st.view === 'home' || (st.view === 'notes' && st.seg === 'weather')) render(true);
}
async function findPlace(q) {
  if (!q) return toast('Type a town first');
  try { const d = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`)).json();
    wxPlaces = (d.results || []); if (!wxPlaces.length) toast('No place found with that name'); render(true);
  } catch { toast('Could not search places right now'); }
}
function setPlace(p) { jset(PK, p); wxPlaces = null; localStorage.removeItem(WK); render(true); refreshWx(true); }
function logWx() { const w = jget(WK, null); if (!w) return; const l = jget(WL, []); l.unshift({ id: Date.now(), t: Date.now(), place: w.place, temp: w.temp, code: w.code, wind: w.wind, hum: w.hum }); jset(WL, l); toast('Weather logged'); render(true); }

V.guide = (st) => {
  nb('Field guide');
  return `<input class="search" id="q" type="search" list="names" placeholder="Search bear, gator, monarch…" value="${esc(st.q)}" aria-label="Search the field guide">
  <div class="chips" role="group" aria-label="Filter">${[['', 'All'], ['mammal', 'Mammals'], ['bird', 'Birds'], ['reptile', 'Reptiles'], ['amphibian', 'Amphibians'], ['fish', 'Fish and sea'], ['insect', 'Insects'], ['spider', 'Spiders and kin']].map(([k, l]) => `<button class="${st.cat === k ? 'on' : ''}" data-cat="${k}" aria-pressed="${st.cat === k}">${l}</button>`).join('')}</div>
  <div class="tiles two"><a class="tl o" href="#/insects" data-i="🐞"><i>🐞</i><b>Insect almanac</b></a><a class="tl e" href="#/tracks" data-i="🐾"><i>🐾</i><b>Identify a track</b></a></div>
  <datalist id="names">${A.map(a => `<option value="${esc(a.common)}">`).join('')}</datalist>
  <p class="mut" id="cnt" style="margin:0 0 8px"></p><div id="hits"></div>
  <p style="margin-top:14px"><a class="lnk" href="#/who">Not sure what it was? Who did I see?</a></p>${foot()}`;
};
function drawHits(st) {
  const f = st.q.trim().toLowerCase();
  const hits = A.filter(a => (!st.cat || a.category === st.cat) && (!f || [a.common, a.scientific, ...(a.aliases || [])].some(n => n.toLowerCase().includes(f))));
  const ce = $('#cnt'); if (ce) ce.textContent = `${hits.length} of ${A.length} Florida animals, all free. Swipe to see more.`;
  $('#hits').innerHTML = hits.length
    ? `<div class="grid slide" tabindex="0">${hits.map(a => `<a class="tile" href="#/animal/${a.id}"><img src="${thumb(a.id)}" alt="" loading="lazy"><small>${a.category.toUpperCase()} ${pill(a)}</small><b>${esc(a.common)}</b><i>${esc(a.scientific)}</i></a>`).join('')}</div>`
    : '<p class="mut">No animals match yet. Try another name.</p>';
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
  <div class="eyb">Spot it</div>
  ${card('Field marks', ul(s.fieldMarks) + `<p><b>Voice:</b> ${esc(s.voice)}</p>`)}
  ${card('Tracks and signs', ul(s.signs), { f: 1 })}
  ${card('Where and when', `<p>${esc(s.habitat)}</p><div class="months" aria-label="Months you are most likely to see it">${s.months.map((v, k) => `<span><i style="opacity:${[.1, .35, .65, 1][v]}"></i>${'JFMAMJJASOND'[k]}</span>`).join('')}</div>`, { f: 1 })}
  ${card('Look-alikes', s.similar.map(x => `<p><b>${esc(x.name)}:</b> ${esc(x.how)}</p>`).join(''), { f: 1 })}
  ${card('Watch safely', `<p>${esc(s.etiquette)}</p>`, { f: 1, w: 1 })}
  ${moreSections(a)}
  <div class="eyb">Learn</div>
  ${card('How it survives', l.adaptations.map(x => `<p><b>${esc(x.title)}</b><br>${esc(x.text)}</p>`).join(''), { f: 1 })}
  ${card('History', `<p>${esc(l.history.overview)}</p>`, { f: 1 })}
  ${learnMore(a)}
  ${talesFor(a.id)}
  <div class="eyb">Lessons</div>
  ${card('Lessons', a.lessons.map(x => `<p><b style="color:var(--acc)">${esc(G.grades[x.grade] || 'Grade ' + x.grade)}</b> <span class="mut">Q${x.quarter} · ${esc(x.code)}</span><br>${esc(x.activity)}</p>`).join(''), { f: 1 })}
  <div class="eyb">Report it</div>
  ${card('Where to report it', a.report.societies.map(k => `<p>${ext(S[k].url, S[k].name)}<br><span class="mut">${esc(S[k].what)}</span></p>`).join(''), { f: 1 })}
  ${card('Tips for a good record', ul(a.report.tips), { f: 1 })}
  ${card('The rules', `<p>${esc(a.report.rules)}</p>`, { f: 1, w: 1 })}
  ${foot()}`;
};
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
  return `${dots}<div class="h2">Best matches</div>${scored.length ? `<div class="grid slide" tabindex="0">${scored.map(([n, a]) => `<a class="tile" href="#/animal/${a.id}"><img src="${thumb(a.id)}" alt=""><small>${n} OF ${K.length} MATCH</small><b>${esc(a.common)}</b><i>${esc(a.scientific)}</i></a>`).join('')}</div>` : '<p class="mut">Nothing in the guide matches yet. Log it anyway as "Not sure" and ask iNaturalist to help name it.</p>'}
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
V.tracks = () => {
  nb(game ? 'Whose track?' : 'Games', '', game && game.r > 0 ? '<button data-newgame>Restart</button>' : '');
  if (!game) {
    return `<div class="tiles two"><button class="tl e" data-newgame data-i="🐾"><i>🐾</i><b>Whose track?</b><span>Eight tracks in the sand. Best ${best.get()} of 8</span></button><a class="tl o" href="#/lore/game" data-i="🎲"><i>🎲</i><b>Fact or fable?</b><span>True, or made up?</span></a></div>
    ${card('Identify a track photo', tidView(), { f: !(tid.img || Object.values(tid.ans).some(Boolean)) })}
    ${card('How to read tracks', ul(['Count the toes. Mammals usually show four or five, birds three or four.', 'Look for claw marks in front of the toes. Cats hide theirs, bears and raccoons do not.', 'Measure the gap between prints. A longer gap means the animal was moving faster.', 'Follow the line. A tail drag or belly slide tells you it was a reptile.']), { f: 1 })}
    ${card('More games in the app', '<p>Every game is free. The iPhone and iPad app also has Daily Track, Look-alike Showdown, Native or Invader?, Lore Match and Animal Cards, with optional Game Center leaderboards and achievements. Its Apple Watch app plays Daily Track too.</p>', { f: 1 })}${foot()}`;
  }
  if (game.r >= game.order.length) {
    if (game.score > best.get()) best.set(game.score);
    const top = game.score >= 6;
    return `<div class="gamecard" style="text-align:center"><div class="big">${game.score}/8</div><div class="h2">${top ? 'The neighbors are impressed.' : 'Good tracking.'}</div>
    <p class="mut">${top ? 'You read the sand like a field biologist.' : 'Every track you miss is one you will spot next time.'} Best score: ${best.get()} of 8.</p>
    <button class="bt w" data-newgame>Play again</button> <button class="bt s" data-endgame>Identify a track photo</button>
    ${card('How to read tracks', ul(['Count the toes. Mammals usually show four or five, birds three or four.', 'Look for claw marks in front of the toes.', 'Measure the gap between prints. A longer gap means a faster animal.', 'Follow the line. A tail drag tells you it was a reptile.']), { f: 1 })}</div>`;
  }
  const t = game.order[game.r];
  if (!game.choices) game.choices = shuffle([t, ...shuffle(TRACKS.filter(x => x !== t)).slice(0, 3)]);
  const answered = game.pick !== null;
  const right = answered && game.pick === t.id;
  return `<div class="gamecard"><div class="score"><span>Track ${game.r + 1} of 8</span><span>Score ${game.score}</span></div>
  <div class="track"><img src="${trackImg(t.id)}" alt="A track pressed into sand"><span class="n">${game.r + 1}/8</span></div>
  <p><b>Clue:</b> ${esc(t.clue)}</p>
  <div class="choices">${game.choices.map(c => {
    const cls = !answered ? '' : c.id === t.id ? 'ok' : c.id === game.pick ? 'no' : '';
    return (answered && !cls) ? '' : `<button class="${cls}" data-pick="${c.id}" ${answered ? 'disabled' : ''}>${esc(c.name)}</button>`;
  }).join('')}</div>
  ${answered ? `${card(right ? 'Right! ' + t.name : 'It was a ' + t.name, `<p>${esc(t.fact)}</p>${t.gid ? `<a class="lnk" href="#/animal/${t.gid}">Open in the field guide</a>` : ''}`)}
  <button class="bt w" data-next>${game.r === 7 ? 'See my score' : 'Next track'}</button>` : ''}</div>`;
};

/* Sightings */
/* ---------- Notebook: sightings, weather log, journal ---------- */
const SEGS = [['sightings', 'Sightings', '#/notes'], ['weather', 'Weather', '#/notes/weather'], ['journal', 'Notes', '#/notes/journal']];
const segBar = s => `<nav class="seg" aria-label="Notebook">${SEGS.map(([k, l, h]) => `<a href="${h}" ${k === s ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
V.notes = (st) => {
  const s = st.seg || 'sightings';
  if (s === 'sightings') { nb('Notebook', '', '<a href="#/sightings/new">＋ New</a>'); return segBar(s) + sightList(); }
  if (s === 'weather') { nb('Notebook', '', ''); return segBar(s) + weatherView(); }
  nb('Notebook', '', '<a href="#/notes/journal/new">＋ Note</a>'); return segBar(s) + journalList();
};
function sightList() {
  const log = store.get();
  if (!log.length) return `<div class="empty"><b>Your sightings go here</b><p class="mut">Log what you see. It stays in this browser until you choose to send it.</p><a class="bt" href="#/sightings/new">＋ Log a sighting</a></div>${foot()}`;
  return '<div class="cap">' + log.map(s => `<a class="row" href="#/sightings/${s.id}">${s.img ? `<img src="${s.img}" alt="">` : s.aid ? `<img src="${thumb(s.aid)}" alt="">` : '<span class="ph0">?</span>'}<span><b>${esc(s.name)}</b><br><span class="mut" style="font-size:13px">${esc(fmtDate(s.t))} · ${esc(s.place)}</span>${s.wx ? `<br><span class="mut" style="font-size:12px">${WMO(s.wx.code)[0]} ${esc(wxLabel(s.wx))}</span>` : ''}${s.sent.length ? `<br><span class="sent">✓ Sent to ${s.sent.length}</span>` : ''}</span></a>`).join('') + `</div><p class="mut" style="font-size:13px;margin-top:8px">Saved only in this browser. Clearing your browser data removes them.</p>${foot()}`;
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
  ${card('Sightings by weather', Object.keys(by).length ? `<div class="bars">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div><span>${esc(k)}</span><i style="width:${v / bmax * 100}%"></i><b>${v}</b></div>`).join('')}</div><p class="mut" style="font-size:13px">New sightings pick up the weather on their own once your place is set.</p>` : '<p class="mut">Log a sighting with your place set, and you will see which weather brings out which animals.</p>')}
  ${card('Weather log', l.length ? l.map(e => `<div class="wxrow"><span class="e" aria-hidden="true">${WMO(e.code)[0]}</span><span style="flex:1"><b>${Math.round(e.temp)}°F ${esc(WMO(e.code)[1])}</b><br><span class="mut" style="font-size:13px">${esc(fmtDate(e.t))} · ${esc(e.place)} · wind ${Math.round(e.wind)} mph · ${Math.round(e.hum)}% humid</span></span><button class="xbtn" data-delwx="${e.id}">Delete</button></div>`).join('') : '<p class="mut">Nothing logged yet. Choose Log weather above each time you go out.</p>')}
  ${foot()}`;
}
function journalList() {
  const j = jget(JK, []);
  if (!j.length) return `<div class="empty"><b>Your field journal</b><p class="mut">Naturalists have kept field notes for 300 years. Write what you noticed, wondered or drew.</p><a class="bt" href="#/notes/journal/new">＋ Write a note</a></div>${foot()}`;
  return '<div class="cap">' + j.map(n => `<a class="row" href="#/notes/journal/${n.id}"><span class="ph0" aria-hidden="true">${n.wx ? WMO(n.wx.code)[0] : '📓'}</span><span><b>${esc(n.title)}</b><br><span class="mut" style="font-size:13px">${esc(fmtDate(n.t))}${n.aid && animal(n.aid) ? ' · ' + esc(animal(n.aid).common) : ''}</span><br><span style="font-size:14px">${esc(n.body.slice(0, 90))}${n.body.length > 90 ? '…' : ''}</span></span></a>`).join('') + '</div>' + foot();
}
V.jform = () => {
  nb('New note', back('#/notes/journal', 'Cancel'), '<button data-jsave>Save</button>');
  const w = freshWx();
  return `<form class="form" onsubmit="return false"><div class="grp"><label>Title<input id="jt" placeholder="Heron at the pond"></label>
    <label>Animal<select id="ja"><option value="">None</option>${A.map(a => `<option value="${a.id}">${esc(a.common)}</option>`).join('')}</select></label></div>
    <div class="sec">Notes</div><div class="grp"><label><textarea id="jb" rows="7" placeholder="What did you notice? What do you wonder?"></textarea></label></div>
    ${w ? `<div class="grp" style="margin-top:12px"><label>Attach today's weather<input id="jw" type="checkbox" checked style="flex:none;width:22px;height:22px"></label></div><p class="mut" style="font-size:13px;margin:6px 4px">${WMO(w.code)[0]} ${esc(wxLabel(w))} in ${esc(w.place)}</p>` : '<p class="mut" style="font-size:13px;margin:10px 4px">Set your place on the Weather page to attach the weather to notes.</p>'}
    <button class="bt w" style="margin-top:12px" data-jsave>Save note</button></form>`;
};
V.jdetail = (st) => {
  const n = jget(JK, []).find(x => x.id === +st.jid); if (!n) { location.hash = '#/notes/journal'; return ''; }
  nb('Note', back('#/notes/journal', 'Notes'), '<button data-jdel class="danger">Delete</button>');
  return `<div class="eyb">${esc(fmtDate(n.t))}</div><div class="h2">${esc(n.title)}</div>${n.wx ? `<p class="mut">${WMO(n.wx.code)[0]} ${esc(wxLabel(n.wx))} in ${esc(n.wx.place)}</p>` : ''}
  <div class="card" style="white-space:pre-wrap">${esc(n.body)}</div>${n.aid && animal(n.aid) ? `<a class="lnk" href="#/animal/${n.aid}">Open ${esc(animal(n.aid).common)} in the field guide ›</a>` : ''}`;
};

let draftImg = null;
V.form = (st) => {
  draftImg = null;
  nb('New sighting', back('#/notes', 'Cancel'), '<button data-save>Save</button>');
  const now = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  return `<form class="form" id="f" onsubmit="return false">
  <datalist id="places">${[...new Set(store.get().map(s => s.place))].slice(0, 30).map(p => `<option value="${esc(p)}">`).join('')}</datalist><datalist id="skies">${['Sunny', 'Sunny, cool', 'Hot and humid', 'Cloudy', 'Foggy', 'Light rain', 'After rain', 'Windy', 'Clear night'].map(p => `<option value="${p}">`).join('')}</datalist>
  <div class="sec">What did you see?</div><div class="grp">
    <label>Animal<select id="fa">${A.map(a => `<option value="${a.id}" ${a.id === st.id ? 'selected' : ''}>${esc(a.common)}</option>`).join('')}<option value="" ${st.id ? '' : 'selected'}>Not sure</option></select></label>
    <label>How many<input id="fc" type="number" min="1" value="1" inputmode="numeric"></label></div>
  <div class="sec">Where and when</div><div class="grp">
    <label>When<input id="ft" type="datetime-local" value="${now}"></label>
    <label>Place<input id="fp" list="places" placeholder="Park, street, town" autocomplete="street-address"></label>
    <label>Weather<input id="fw" list="skies" placeholder="Sunny, cool…" value="${esc(wxLabel(freshWx()))}"></label></div>
  <div class="sec">Notebook</div><div class="grp"><label><textarea id="fb" rows="3" placeholder="What was it doing?"></textarea></label></div>
  <div class="sec">Photo</div><div class="grp"><label>Add a photo<input id="fi" type="file" accept="image/*"></label></div><img id="fpv" class="preview" alt="" hidden>
  <p class="mut" style="font-size:13px;margin:10px 4px">Photos and notes stay in this browser. Nothing is sent until you choose a society.</p>
  <button class="bt w" data-save>Save sighting</button></form>`;
};
function shrink(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .72)); };
      im.onerror = rej; im.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
function save() {
  const aid = $('#fa').value, a = animal(aid), log = store.get();
  const s = { id: Date.now(), aid, name: a ? a.common : 'Unknown animal', t: new Date($('#ft').value || Date.now()).getTime(),
    place: $('#fp').value.trim() || 'No place noted', count: +$('#fc').value || 1, weather: $('#fw').value.trim(), beh: $('#fb').value.trim(), img: draftImg, wx: freshWx() ? (({ place, temp, code, wind, hum }) => ({ place, temp, code, wind, hum }))(freshWx()) : null, sent: [] };
  log.unshift(s);
  if (store.set(log)) { toast('Sighting saved'); location.hash = '#/sightings/' + s.id; }
}
const record = (s, a) => [`Sighting: ${s.name}${a ? ' (' + a.scientific + ')' : ''}`, `Date and time: ${fmtDate(s.t)}`, `Place: ${s.place}`, `How many: ${s.count}`, s.beh && `What it was doing: ${s.beh}`, s.weather && `Weather: ${s.weather}`, 'Recorded with BackyardLore'].filter(Boolean).join('\n');
V.detail = (st) => {
  const s = store.get().find(x => x.id === +st.sid);
  if (!s) { location.hash = '#/notes'; return ''; }
  const a = animal(s.aid), keys = a ? a.report.societies : ['inat', 'ebird', 'eddmaps'].filter(k => S[k]);
  nb(s.name, back('#/notes', 'Notes'), '<button data-del class="danger">Delete</button>');
  const img = s.img || (a && photo(a.id));
  return `${img ? `<img class="photo" src="${img}" alt="">` : ''}<div class="h2" style="margin-top:12px">${esc(s.name)}</div><p class="mut" style="margin:0">${esc(fmtDate(s.t))} · ${esc(s.place)}</p>
  ${card('The record', `<pre class="rec" id="rec">${esc(record(s, a))}</pre><button class="lnk" data-copy>Copy record</button>`)}
  ${card('Send it to a society', `<p>1. Share the record${s.img ? ' and photo' : ''}. On a phone, pick the iNaturalist app to upload straight away.</p><button class="bt w" data-share>Share record</button>
    <p style="margin-top:12px">2. Or open a society's page, paste the record, and tick it off here.</p>${keys.map(k => `<div class="soc"><span><a href="${esc(S[k].url)}" target="_blank" rel="noopener" data-open="${k}">↗ ${esc(S[k].name)}</a><br><span class="mut" style="font-size:13px">${esc(S[k].what)}</span></span><button class="tick ${s.sent.includes(k) ? 'on' : ''}" data-tick="${k}" aria-pressed="${s.sent.includes(k)}" aria-label="Mark sent to ${esc(S[k].name)}">${s.sent.includes(k) ? '✓' : ''}</button></div>`).join('')}`)}
  ${card('Before you send', `<p>${esc(a ? a.report.rules : 'Hide the exact place of nests, rare animals and your home.')}</p>`, { f: 1, w: 1 })}
  ${a ? `<p><a class="lnk" href="#/animal/${a.id}">Open ${esc(a.common)} in the field guide</a></p>` : ''}`;
};

/* Lore, interactive */
const PARTS = [['people', '🧭', 'People'], ['humans', '🪶', 'People and animals'], ['skills', '🔭', 'Skills'], ['origins', '🌍', 'Origins'], ['tales', '📖', 'Tales'], ['why', '📊', 'Why'], ['game', '🎲', 'Fact or fable?']];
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
  const nav = `<nav class="lore-nav" aria-label="Lore">${PARTS.map(([k, i, l]) => `<a href="#/lore/${k}" ${k === p ? 'aria-current="page"' : ''}><i aria-hidden="true">${i}</i>${l}</a>`).join('')}</nav>`;
  let body = '';
  if (p === 'humans') {
    if (st.sub) { const k = L.humans.findIndex(x => x.id === st.sub); if (k >= 0) humanIx = k; st.sub = ''; }
    body = humansView();
  } else if (p === 'people') {
    const n = L.naturalists[personIx] || L.naturalists[0];
    body = `<p class="mut">Choose a dot to meet the people who taught the world to watch animals.</p>
    <div class="tline" role="tablist">${L.naturalists.map((x, i) => `<button role="tab" aria-selected="${i === personIx}" class="${i === personIx ? 'on' : ''}" data-person="${i}"><i></i><b>${esc(String(x.years).split(/[–-]/)[0])}</b>${esc(x.name.split(' ').slice(-1)[0])}</button>`).join('')}</div>
    <div class="card"><div class="eyb" style="margin-top:0">${esc(n.years)} · ${esc(n.place)}</div><div class="h2">${esc(n.name)}</div><p><b>${esc(n.headline)}</b></p><p>${esc(n.story)}</p>${n.legacy ? `<p class="mut">${esc(n.legacy)}</p>` : ''}${(n.animals || []).filter(animal).map(id => `<a class="lnk" href="#/animal/${id}">${esc(animal(id).common)}</a> `).join('')}${n.source ? `<p>${ext(n.source, 'Source')}</p>` : ''}</div>`;
  } else if (p === 'skills') {
    const done = jget(SK, []), x = L.skills[skillIx];
    body = `<div class="step"><div class="n">SKILL ${skillIx + 1} OF ${L.skills.length}</div><div class="h2">${esc(x.title)}</div>${x.paragraphs.map(t => `<p>${esc(t)}</p>`).join('')}
      <button class="bt w ${done.includes(x.id) ? 'done' : ''}" data-practised="${esc(x.id)}">${done.includes(x.id) ? '✓ Practised' : 'I practised this'}</button>
      <div class="stepnav"><button class="bt s" data-skill="-1" ${skillIx ? '' : 'disabled'}>‹ Back</button><span class="mut">${done.length} of ${L.skills.length} practised</span><button class="bt s" data-skill="1" ${skillIx < L.skills.length - 1 ? '' : 'disabled'}>Next ›</button></div></div>`;
  } else if (p === 'origins') {
    body = `<p class="mut">Choose a card to flip it.</p><div class="fgrid slide1" tabindex="0">${L.origins.map((o, i) => `<div class="flip" role="button" tabindex="0" data-flip><div class="in"><div class="fa"><div class="tf c${i % 4 + 1}"><span class="em" aria-hidden="true">${['🐦', '🏷️', '🚢'][i] || '🌍'}</span><b>${esc(o.name)}</b><span>${esc(o.place)} · ${esc(o.when)}</span></div></div><div class="ba"><small>${esc(o.when)}</small><p>${esc(o.story)}</p></div></div></div>`).join('')}</div>`;
  } else if (p === 'tales') {
    body = `<p class="mut">Famous animals from stories told around the world. Flip a card to meet the real animal.</p><div class="fgrid slide1" tabindex="0">${L.tales.map((t, i) => `<div class="flip" role="button" tabindex="0" data-flip><div class="in"><div class="fa"><div class="tf c${i % 4 + 1}"><span class="em" aria-hidden="true">${TALE_EMOJI[i] || '📖'}</span><b>${esc(t.title)}</b><span>${esc(t.teller)} · ${esc(t.place)}</span></div></div>
      <div class="ba"><small>THE REAL ANIMAL</small><p style="font-size:14px">${esc(t.real)}</p><span class="lnk" role="link" tabindex="0" data-tale="${i}">Read the tale ›</span></div></div></div>`).join('')}</div>`;
  } else if (p === 'why') {
    body = '<div class="slide1 whys" tabindex="0">' + L.why.map(w => `<div class="why"><b>${esc(w.title)}</b><p>${esc(w.body)}</p>${w.examples ? '<ul>' + w.examples.map(e => `<li>${esc(e)}</li>`).join('') + '</ul>' : ''}</div>`).join('') + '</div>';
  } else {
    if (!ff) newFF();
    if (ff.i >= ff.q.length) body = `<div class="ff"><div class="big">${ff.score}/8</div><div class="h2">${ff.score >= 6 ? 'The neighbors are impressed.' : 'Myth busting in progress.'}</div><p class="mut">Every fable you catch is one you can set straight for someone else.</p><button class="bt w" data-ffnew>Play again</button></div>`;
    else { const [q, truth, why] = ff.q[ff.i];
      body = `<div class="ff"><div class="score"><span>${ff.i + 1} of 8</span><span>Score ${ff.score}</span></div><div class="q">“${esc(q)}”</div>
      ${ff.ans === null ? '<div class="two"><button class="fact-b" data-ff="1">Fact</button><button class="fable-b" data-ff="0">Fable</button></div>'
        : `<div class="card ${ff.ans === truth ? '' : 'w'}" style="text-align:left"><b>${ff.ans === truth ? 'Right!' : 'Not quite.'}</b><p>${esc(why)}</p></div><button class="bt w" data-ffnext>${ff.i === 7 ? 'See my score' : 'Next'}</button>`}</div>`; }
  }
  return `${p === 'people' && L.intro ? '' : ''}${nav}${body}${foot()}`;
};
function openTale(i) {
  const t = L.tales[i]; $('#dlgT').textContent = t.title;
  $('#dlgB').innerHTML = `<p class="mut">${esc(t.teller)} · ${esc(t.place)} · ${esc(t.when)}</p><p>${esc(t.story)}</p><p><b>The real animal.</b> ${esc(t.real)}</p>${(t.animals || []).filter(animal).map(id => `<a class="lnk" href="#/animal/${id}" data-close>${esc(animal(id).common)} in the field guide</a> `).join('')}${t.link ? `<p>${ext(t.link, 'Read more')}</p>` : ''}`;
  $('#dlg').showModal();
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
  ${answered ? '' : '<p class="mut" style="font-size:14px">Answer the questions below to match against every animal in the guide, not only our eight sample prints.</p>'}`;
}
function tidView() {
  return `<div class="gamecard tid" id="tid"><div class="h2">Identify a track</div>
  <p class="mut" style="margin-top:2px">Upload or take a photo of a track. We compare it with our sample prints and the track of every animal in the guide, then show the closest matches. Your photo stays on this device.</p>
  <label class="bt w upl"><input type="file" accept="image/*" capture="environment" id="tfile" hidden>📷 ${tid.img ? 'Use a different photo' : 'Upload a track photo'}</label>
  ${tid.img ? `<div class="track"><img src="${tid.img}" alt="Your track photo">${tid.busy ? '<span class="n">Reading…</span>' : ''}</div>` : ''}
  <p class="mut" style="font-size:13px">Tip: shoot straight down, in low side light, with a coin or key beside the print for size.</p>
  ${tidResults()}
  <div class="eyb">Look at your track</div>
  ${TQ.map(q => `<div class="tq"><b>${esc(q.q)}</b><div class="opts sm">${q.opts.map(([v, l]) => `<button data-tq="${q.k}" data-v="${v}" aria-pressed="${tid.ans[q.k] === v}" class="${tid.ans[q.k] === v ? 'on' : ''}">${esc(l)}</button>`).join('')}</div></div>`).join('')}
  <div class="btns"><button class="bt s" data-tidreset>Start over</button>${tid.img ? '<a class="bt" href="#/sightings/new">Log it as a sighting</a>' : ''}</div>
  <p class="mut" style="font-size:13px">Percentages show how closely your track fits each animal. It is a best guess, not a scientific ID. For an expert opinion, post your photo on ${ext('https://www.inaturalist.org/', 'iNaturalist')}.</p></div>`;
}
async function tidFile(f) {
  try { tid.img = await shrink(f); } catch { return toast('That photo could not be read'); }
  tid.busy = true; tid.photo = null; render(true);
  try { tid.photo = await photoMatch(tid.img); } catch { toast('Could not compare the photo. Answer the questions instead.'); }
  tid.busy = false; render(true);
  const r = document.querySelector('.mlist'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
/* Gallery card: the quick card, with the way into the full almanac page */
function openCard(id) {
  const a = animal(id); if (!a) return; const i = a.sections.idr;
  $('#dlgT').textContent = a.common;
  $('#dlgB').innerHTML = `<div class="gcard"><img src="${photo(a.id)}" alt="${esc(a.common)}"><div class="gbody"><small>${a.category.toUpperCase()} ${pill(a)}</small><div class="h2">${esc(a.common)}</div><i class="mut">${esc(a.scientific)}</i>
    <div class="facts">${fact('Size', i.traits.size)}${fact('Eats', i.traits.diet)}${fact('Lives', i.traits.lifespan)}${fact('Range', i.traits.nativeRange)}</div>
    ${a.track ? `<p><b>Its track:</b> ${esc(a.track.text)}</p>` : ''}
    <p><b>Spot it:</b> ${esc(a.sections.spot.fieldMarks[0])}</p>
    <div class="btns"><a class="bt w" href="#/animal/${a.id}" data-close>Open the full almanac page ›</a><a class="bt s" href="#/guide" data-close>Gallery</a></div></div></div>`;
  $('#dlg').showModal();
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
  <div class="grid slide" tabindex="0">${bugs.map(a => `<a class="tile" href="#/animal/${a.id}"><img src="${thumb(a.id)}" alt="" loading="lazy"><small>${a.category === 'spider' ? 'ARACHNID' : 'INSECT'} ${pill(a)}</small><b>${esc(a.common)}</b><i>${esc(a.scientific)}</i></a>`).join('')}</div>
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
  <div class="hchips" role="tablist">${H.map((x, i) => `<button role="tab" aria-selected="${i === humanIx}" class="${i === humanIx ? 'on' : ''}" data-human="${i}"><i aria-hidden="true">${x.em}</i>${esc(x.title)}</button>`).join('')}</div>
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
  if (a.track) h += card('Its track', `<p>${esc(a.track.text)}</p><a class="lnk" href="#/tracks">Identify a track photo</a>`, { f: 1 });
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

/* ---------- router ---------- */
const st = { q: '', cat: '', ans: [] };
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [a, b, c] = parts;
  let tab = 'home', view = 'home';
  if (a === 'guide') { tab = 'guide'; view = 'guide'; }
  else if (a === 'animal') { tab = 'guide'; view = 'animal'; st.id = b; }
  else if (a === 'who') { tab = 'guide'; view = 'who'; }
  else if (a === 'tracks') { tab = 'tracks'; view = 'tracks'; }
  else if (a === 'sightings' && b === 'new') { tab = 'sight'; view = 'form'; st.id = c || ''; }
  else if (a === 'sightings' && b) { tab = 'sight'; view = 'detail'; st.sid = b; }
  else if (a === 'sightings' || a === 'notes' && !b) { tab = 'sight'; view = 'notes'; st.seg = 'sightings'; }
  else if (a === 'notes' && b === 'journal' && c === 'new') { tab = 'sight'; view = 'jform'; }
  else if (a === 'notes' && b === 'journal' && c) { tab = 'sight'; view = 'jdetail'; st.jid = c; }
  else if (a === 'notes') { tab = 'sight'; view = 'notes'; st.seg = b === 'weather' ? 'weather' : 'journal'; }
  else if (a === 'lore') { tab = 'lore'; view = 'lore'; st.part = b; st.sub = c || ''; }
  else if (a === 'insects') { tab = 'guide'; view = 'insects'; }
  st.view = view; if (view === 'animal') part = 'Overview';
  if (!L && /^(lore|insects|animal)$/.test(view)) { main.innerHTML = '<p class="mut">Opening the almanac…</p>'; rest.then(route); }
  tabsEl.innerHTML = TABS.map(([k, i, l, h]) => `<a href="${h}" ${k === tab ? 'aria-current="page"' : ''}><i aria-hidden="true">${i}</i>${l}</a>`).join('');
  if (L || !/^(lore|insects|animal)$/.test(view)) render();
}
// One page: every card starts closed, one opens at a time, and long lists swipe sideways, so a page always fits the screen.
function tidy(openWas) {
  if (/^(animal|insects|notes|detail)$/.test(st.view)) main.querySelectorAll('.card>button.h').forEach(b => fold(b.parentElement, !openWas.includes(b.textContent)));
  if (st.view === 'animal') groups();
  if (CL && !openWas.length) main.querySelectorAll(st.view === 'animal' ? '.cards>.card:first-child' : st.view === 'tracks' && !game ? ':scope>.card:nth-of-type(2)' : 'i.none').forEach(c => fold(c, false)); // the app opens the first card
  if (CL && !openWas.length && innerHeight > 789) main.querySelectorAll(st.view === 'animal' ? '.cards>.card:first-child' : st.view === 'tracks' && !game ? ':scope>.card:nth-of-type(2)' : 'i.none').forEach(c => fold(c, false)); // the app opens the first card
  main.querySelectorAll('.slide,.slide1').forEach(s => {
    const n = document.createElement('div'); n.className = 'nudges'; n.innerHTML = '<button data-nudge="-1" aria-label="Earlier">‹</button><button data-nudge="1" aria-label="More">›</button>'; s.after(n);
  });
}
function fold(c, shut) { c.classList.toggle('f', shut); c.querySelector('button.h').setAttribute('aria-expanded', !shut); }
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
function render(keepScroll) {
  const tv = $('#town') && $('#town').value;
  const y = scrollY;
  const was = main.contains(document.activeElement) ? document.activeElement : null;
  const openWas = keepScroll ? [...main.querySelectorAll('.card:not(.f)>button.h')].map(b => b.textContent) : [];
  main.innerHTML = V[st.view](st); main.dataset.view = st.view; document.body.dataset.view = st.view;
  tidy(openWas);
  if (st.view === 'guide') {
    drawHits(st);
    $('#q').addEventListener('input', e => { st.q = e.target.value; drawHits(st); });
  }
  if ((st.view === 'home' || (st.view === 'notes' && st.seg === 'weather')) && jget(PK, null) && !freshWx()) refreshWx();
  const tw = $('#town'); if (tw) tw.closest('form').addEventListener('submit', e => { e.preventDefault(); findPlace(tw.value.trim()); });
  const tf = $('#tfile'); if (tf) tf.addEventListener('change', e => { const f = e.target.files[0]; if (f) tidFile(f); });
  if (st.view === 'form') {
    $('#fi').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { draftImg = await shrink(f); const p = $('#fpv'); p.src = draftImg; p.hidden = false; } catch { toast('That photo could not be read'); }
    });
  }
  if (tv && $('#town')) $('#town').value = tv;
  const lbl = st.view === 'animal' ? (animal(st.id) || {}).common : nbEl.querySelector('.t').textContent;
  document.title = (lbl && lbl !== 'BackyardLore' ? lbl + ' · ' : '') + 'BackyardLore';
  // Redrawing removes the pressed button; give the keyboard the same button back, or the page.
  if (was && !main.contains(document.activeElement)) { const k = JSON.stringify(was.dataset); (k !== '{}' && [...main.querySelectorAll(was.tagName)].find(x => JSON.stringify(x.dataset) === k && !x.disabled) || main).focus({ preventScroll: true }); }
  if (keepScroll) scrollTo(0, y); else scrollTo(0, 0);
}

/* ---------- clicks ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('button,a[data-open],[data-tale],[data-close],[data-flip],[data-card]'); if (!b) return;
  const d = b.dataset;
  if (d.close !== undefined) { $('#dlg').close(); return; }
  if (d.card) return openCard(d.card);
  if (d.tq) { tid.ans[d.tq] = tid.ans[d.tq] === d.v ? undefined : d.v; return render(true); }
  if (d.tidreset !== undefined) { tid = { img: null, ans: {}, photo: null, busy: false }; return render(); }
  if (d.endgame !== undefined) { game = null; return render(); }
  if (d.human !== undefined) { humanIx = +d.human; return render(true); }
  if (d.tale !== undefined) { e.stopPropagation(); return openTale(+d.tale); }
  if (d.flip !== undefined) { if (e.target.closest('a')) return; b.classList.toggle('on'); return; }
  if (d.find !== undefined) return findPlace(($('#town') || {}).value?.trim());
  if (d.place !== undefined) { const r = wxPlaces[+d.place]; return setPlace({ name: r.name + (r.admin1 ? ', ' + r.admin1 : ''), lat: r.latitude, lon: r.longitude }); }
  if (d.locate !== undefined) { if (!navigator.geolocation) return toast('Location is not available here'); navigator.geolocation.getCurrentPosition(p => setPlace({ name: 'My location', lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }), () => toast('Location was not shared. Type a town instead.'), { maximumAge: 6e5, timeout: 1e4 }); return; }
  if (d.chplace !== undefined) { wxPlaces = []; return render(true); }
  if (d.logwx !== undefined) return logWx();
  if (d.delwx) { if (b.dataset.armed) { jset(WL, jget(WL, []).filter(x => x.id !== +d.delwx)); return render(true); } b.dataset.armed = 1; b.textContent = 'Press again to delete'; return; }
  if (d.person !== undefined) { personIx = +d.person; return render(true); }
  if (d.skill) { skillIx = Math.max(0, Math.min(L.skills.length - 1, skillIx + +d.skill)); return render(true); }
  if (d.practised) { const s = jget(SK, []); jset(SK, s.includes(d.practised) ? s.filter(x => x !== d.practised) : [...s, d.practised]); return render(true); }
  if (d.ff !== undefined) { ff.ans = +d.ff; if (ff.ans === ff.q[ff.i][1]) ff.score++; return render(true); }
  if (d.ffnext !== undefined) { ff.i++; ff.ans = null; return render(true); }
  if (d.ffnew !== undefined) { newFF(); return render(true); }
  if (d.jsave !== undefined) { const t = $('#jt').value.trim(), body = $('#jb').value.trim(); if (!t && !body) return toast('Write a title or a note first');
    const w = $('#jw') && $('#jw').checked ? freshWx() : null; const n = { id: Date.now(), t: Date.now(), title: t || 'Field note', body, aid: $('#ja').value, wx: w && { place: w.place, temp: w.temp, code: w.code, wind: w.wind, hum: w.hum } };
    const l = jget(JK, []); l.unshift(n); if (jset(JK, l)) { toast('Note saved'); location.hash = '#/notes/journal/' + n.id; } return; }
  if (d.jdel !== undefined) { if (b.dataset.armed) { jset(JK, jget(JK, []).filter(x => x.id !== +st.jid)); toast('Note deleted'); location.hash = '#/notes/journal'; return; } b.dataset.armed = 1; b.textContent = 'Press again to delete'; return; }
  if (d.nudge) { const s = b.parentNode.previousElementSibling; s.scrollBy({ left: d.nudge * s.clientWidth * 0.8, behavior: 'smooth' }); return; }
  if (d.part) { part = d.part; main.querySelectorAll('[data-part]').forEach(x => x.setAttribute('aria-pressed', x === b)); main.querySelectorAll('.cards').forEach(x => { x.hidden = x.dataset.g !== part; }); return; }
  // Classic: on the home page and in the almanac a closed card opens as a sheet, so the page stays one screen.
  if (CL && b.classList.contains('h') && /^(home|insects)$/.test(st.view) && !b.parentElement.querySelector('.wx')) { $('#dlgT').textContent = b.firstChild.textContent; $('#dlgB').innerHTML = b.nextElementSibling.innerHTML; $('#dlg').showModal(); $('#dlg').scrollTop = 0; return; }
  if (b.classList.contains('h')) { const c = b.parentElement, shut = !c.classList.contains('f'); if (!shut) main.querySelectorAll('.card:not(.f)>button.h').forEach(x => fold(x.parentElement, true)); fold(c, shut); if (CL && !shut) c.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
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
        if (s.img && navigator.canShare) { const blob = await (await fetch(s.img)).blob(); const file = new File([blob], 'sighting.jpg', { type: 'image/jpeg' }); if (navigator.canShare({ files: [file] })) data.files = [file]; }
        if (navigator.share) { await navigator.share(data); return; }
      } catch (err) { if (err && err.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(rec); toast('Sharing is not available here. Record copied instead.'); } catch { toast('Select the record to copy it'); }
      return;
    }
    if (d.del !== undefined) {
      if (b.dataset.armed) { store.set(store.get().filter(x => x.id !== s.id)); toast('Sighting deleted'); location.hash = '#/notes'; }
      else { b.dataset.armed = '1'; b.textContent = 'Press again to delete'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Delete'; } }, 4000); }
      return;
    }
  }
});
document.addEventListener('keydown', e => { const t = e.target.closest && e.target.closest('[data-tale]'); if (t && e.key === 'Enter') { e.preventDefault(); openTale(+t.dataset.tale); return; } const f = e.target.closest && e.target.closest('[data-flip]'); if (f && e.target === f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); f.classList.toggle('on'); } });
// A card turns over when the keyboard reaches the link on its back.
document.addEventListener('focusin', e => { if (e.target.matches('[data-tale]:focus-visible')) e.target.closest('[data-flip]').classList.add('on'); });
// The address hash picks the page, so the skip link moves focus itself.
$('.skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });
window.addEventListener('hashchange', () => { const d = $('#dlg'); if (d.open) d.close(); route(); });

/* ---------- install and offline (Chromebooks, Android, computers) ---------- */
let installer = null;
const installed = () => matchMedia('(display-mode: standalone)').matches;
const savePhotos = async () => { // the installed app keeps every small photo, a few at a time, so the whole guide works offline
  const list = [...TRACKS.map(t => trackImg(t.id)), ...A.map(a => thumb(a.id))];
  for (const u of list) { try { if (!await caches.match(u)) await fetch(u); } catch (e) { return; } }
};
window.addEventListener('beforeinstallprompt', (e) => { installer = e; document.documentElement.classList.add('can-install'); });
window.addEventListener('appinstalled', () => { installer = null; document.documentElement.classList.remove('can-install'); savePhotos(); });
document.addEventListener('click', (e) => { if (!e.target.closest('[data-install]') || !installer) return; installer.prompt(); installer.userChoice.then(() => { installer = null; document.documentElement.classList.remove('can-install'); }); });
const goOffline = () => {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  navigator.serviceWorker.register(BASE + 'sw.js').then(() => navigator.serviceWorker.ready).then(() => { if (installed()) savePhotos(); }).catch(() => {});
};

/* ---------- boot ---------- */
// The guide comes first so the page can show; the lore and the photo credits follow while it is being read.
const load = n => fetch(`${BASE}data/${n}.json`).then(r => { if (!r.ok) throw new Error(n); return r.json(); });
const failed = () => { main.innerHTML = '<p>BackyardLore could not load its field guide. Please refresh the page.</p>'; };
let rest = null;
load('guide').then(g => {
  G = g; A = g.animals; S = g.societies;
  rest = Promise.all([load('lore'), load('credits')]).then(([l, c]) => { L = l; CR = c; });
  rest.catch(() => { if (/^(lore|insects|animal)$/.test(st.view)) failed(); });
  route(); setTimeout(goOffline, 1500);
}).catch(failed);
})();
