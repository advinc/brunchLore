// BloomLore on the web: the screens. core.js works out the answers. Your garden, log, photos and guesses are kept in your own browser only.
(function () {
  'use strict';
  const C = window.BloomCore, $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const app = $('#app'), head = $('#head'), tabs = $('#tabs'), COMPACT = document.documentElement.dataset.view === 'compact';
  const BASE = new URL('.', document.currentScript.src).href; // data and photos live next to this script
  // thumbs/ holds 320 px copies of photos/. A new plant without one yet shows its full photo.
  document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && /\/thumbs\/[^/]+\.webp$/.test(i.src)) i.src = i.src.replace('/thumbs/', '/photos/').replace('.webp', '.jpg'); }, true);
  let G = null, F = null, CRED = {}, L = null; // G: the light plant list. F: every plant's full notes, loaded after the first screen.

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CATS = { herb: 'Herbs', medicinal: 'Medicinal', vegetable: 'Vegetables', fruit: 'Fruits', flower: 'Flowers', houseplant: 'Houseplants', succulent: 'Succulents' };
  const many = (n, one, more) => `${n} ${n === 1 ? one : more || one + 's'}`;
  const ul = a => (a && a.length) ? '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '';
  const facts = (...a) => { const h = a.filter(x => x[1]).map(([k, v]) => `<div class="fact"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join(''); return h ? `<dl class="facts">${h}</dl>` : ''; };
  const say2 = (k, v, cls) => v ? `<p${cls ? ` class="${cls}"` : ''}><b>${esc(k)}:</b> ${esc(v)}</p>` : '';
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, json(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } } };
  const metric = () => store.get('bl.units') === 'metric';

  const HOWTO = [[["fish emulsion", "compost tea", "fertiliz", "feed with", "feeding", "balanced organic"], "Feed it", "how to fertilize {p} plants organically"], [["top inch", "overwater", "water less", "stop watering", "soil an inch"], "Check soil moisture", "how to check soil moisture before watering plants"], [["soil ph", "ph;"], "Test soil pH", "how to test soil pH at home"], [["chelated iron"], "Chelated iron", "how to use chelated iron on plants"], [["epsom"], "Epsom salt", "how to use epsom salt on {p} plants"], [["water deeply", "water slowly", "water at the base", "deep and even", "water mornings"], "Water deeply", "how to water {p} plants deeply at the base"], [["mulch"], "Mulch", "how to mulch {p} plants"], [["shade"], "Shade cloth", "how to give garden plants afternoon shade"], [["flush"], "Flush the pot", "how to flush potted plant soil"], [["drainage"], "Improve drainage", "how to improve soil drainage for plants"], [["mushy roots", "root rot", "repot"], "Fix root rot", "how to save a plant from root rot and repot"], [["remove spotted", "remove infected", "remove badly", "damaged leaves", "remove dead", "leaves touching the soil"], "Remove bad leaves", "how to remove diseased leaves from {p} plants"], [["airflow"], "Improve airflow", "how to prune {p} for better airflow"], [["milk", "potassium bicarbonate", "powdery mildew"], "Treat mildew", "how to treat powdery mildew naturally"], [["downy mildew"], "Downy mildew", "how to treat downy mildew"], [["blight", "leaf spot"], "Treat leaf spot", "how to treat early blight on {p}"], [["hand-pick", "flashlight"], "Hand-pick pests", "how to hand pick garden pests at night"], [["bt ", "bt;", "bt.", "bacillus"], "Bt spray", "how to use Bt spray for caterpillars"], [["spray off", "spray of water", "rinse", "knock off"], "Hose off pests", "how to spray aphids off plants with water"], [["insecticidal soap"], "Insecticidal soap", "how to use insecticidal soap on plants"], [["neem"], "Neem oil", "how to use neem oil on plants safely"], [["humidity"], "Raise humidity", "how to raise humidity for plants"], [["grow light"], "Grow light", "how to set up a grow light for {p}"], [["more direct sun", "more light", "direct sun", "full sun"], "Find more sun", "how much sun does {p} need"], [["pinch flower", "bolting"], "Pinch flowers", "how to stop {p} from bolting"], [["sow a new round", "succession"], "Succession planting", "how to do succession planting"], [["bone meal"], "Bone meal", "how to use bone meal fertilizer"], [["nights under", "frost", "cold"], "Protect from cold", "how to protect plants from cold nights"], [["weed killer", "herbicide"], "Herbicide damage", "herbicide drift damage on plants what to do"], [["stake", "cage"], "Stake or cage", "how to stake or cage {p}"], [["prune", "pruning", "sucker"], "Prune", "how to prune {p}"], [["pinch"], "Pinch back", "how to pinch back {p}"], [["plant deep"], "Plant deep", "how to plant {p} deep"], [["blossom-end rot", "blossom end rot"], "Blossom-end rot", "how to prevent blossom end rot"], [["identify the pest", "pests", "insects"], "Identify pests", "common {p} pests and how to identify them"], [["lady beetle", "ladybug"], "Attract ladybugs", "how to attract ladybugs to your garden"], [["companion", "trap crop"], "Companion plants", "companion plants for {p}"], [["compost"], "Add compost", "how to add compost to garden soil"]];
  function howtoTopics(text, plantName) {
    const t = ' ' + String(text).toLowerCase() + ' ', pn = plantName ? plantName.toLowerCase() : 'garden', out = [];
    for (const [keys, label, q] of HOWTO) {
      if (keys.some(k => t.includes(k))) { const query = q.replace('{p}', pn); if (!out.some(o => o.query === query)) out.push({ label, query }); if (out.length === 3) break; }
    }
    if (!out.length) out.push({ label: 'How to do this', query: 'how to ' + String(text).split(/[.;:]/)[0].split(' ').slice(0, 8).join(' ').toLowerCase() + ' ' + pn });
    return out;
  }
  const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q), wh = q => 'https://www.wikihow.com/wikiHowTo?search=' + encodeURIComponent(q);
  const howLinks = (text, name) => `<span class="howto">${howtoTopics(text, name).map(x => `<a href="${yt(x.query)}" rel="noopener">${ic('play')}${esc(x.label)}<span class="vh"> on YouTube</span></a><a href="${wh(x.query)}" rel="noopener">Steps<span class="vh"> for ${esc(x.label)} on wikiHow</span></a>`).join('')}</span>`;
  const howto = (text, name) => `<p>${esc(text)}</p>${howLinks(text, name)}`;
  const howList = (a, name) => (a && a.length) ? '<ul class="plain">' + a.map(x => `<li>${howto(x, name)}</li>`).join('') + '</ul>' : '';

  const P = { // line icons drawn for this site
    grid: '<path fill="currentColor" stroke="none" d="M5.500 4h4A1.500 1.500 0 0 1 11 5.500v4A1.500 1.500 0 0 1 9.500 11h-4A1.500 1.500 0 0 1 4 9.500v-4A1.500 1.500 0 0 1 5.500 4zm9 0h4A1.500 1.500 0 0 1 20 5.500v4a1.500 1.500 0 0 1-1.500 1.500h-4A1.500 1.500 0 0 1 13 9.500v-4A1.500 1.500 0 0 1 14.500 4zm-9 9h4a1.500 1.500 0 0 1 1.500 1.500v4A1.500 1.500 0 0 1 9.500 20h-4A1.500 1.500 0 0 1 4 18.500v-4A1.500 1.500 0 0 1 5.500 13zm9 0h4a1.500 1.500 0 0 1 1.500 1.500v4a1.500 1.500 0 0 1-1.500 1.500h-4a1.500 1.500 0 0 1-1.500-1.500v-4a1.500 1.500 0 0 1 1.500-1.500z"/>',
    leaf: '<path d="M4 6c1 9 5 13 13 12 1.500-6-2-11-13-12zM9 11c3 2 7 5 11 9"/>', bars: '<path fill="currentColor" stroke="none" d="M4 11h4v7H4zM10 5h4v13h-4zM16 8h4v10h-4zM3 19.500h18V21H3z"/>',
    book: '<path d="M6 4h12v16H7.500A2.500 2.500 0 0 1 5 17.500V5a1 1 0 0 1 1-1zM5 17.500A2.500 2.500 0 0 1 7.500 15H18"/>', gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800"/><circle cx="12" cy="12" r="6.800"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', right: '<path d="m9 5 7 7-7 7"/>', left: '<path d="m15 5-7 7 7 7"/>', check: '<path d="m5 13 4.500 4.500L19 7"/>', search: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>', share: '<path d="M12 15V3.500M8 7l4-3.500L16 7M7 10.500H5.500V20h13v-9.500H17"/>',
    drop: '<path fill="currentColor" d="M12 4c3.500 4.500 5.500 7.300 5.500 10a5.500 5.500 0 0 1-11 0c0-2.700 2-5.500 5.500-10z"/>', sun: '<circle fill="currentColor" cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>',
    rain: '<path fill="currentColor" d="M7 14a3.800 3.800 0 0 1 .5-7.500A5 5 0 0 1 17 7.500 3.300 3.300 0 0 1 17 14z"/><path d="m8.500 17-1 3M12.500 17l-1 3M16.500 17l-1 3"/>', weather: '<path fill="currentColor" d="M8 19a3.500 3.500 0 0 1 .4-7A4.700 4.700 0 0 1 17 13a3 3 0 0 1 0 6z"/><path d="M14 4v1.500M19.500 6.500l-1 1M8.500 6.500l1 1M11.500 8.500a3.500 3.500 0 0 1 6 2.500"/>',
    soil: '<path d="M7 4h5M8 4v13a1.500 1.500 0 0 0 3 0V4M14 4h5M15 4v13a1.500 1.500 0 0 0 3 0V4M8 12h3M15 9h3"/>', fertilizer: '<path d="M12 20a8 8 0 1 1 8-8M20 7v5h-5"/><path fill="currentColor" d="M9 10c4-1 6 0 6 4-4 1-6-.500-6-4z"/>', pest: '<ellipse fill="currentColor" cx="12" cy="15" rx="3" ry="4.500"/><circle fill="currentColor" cx="12" cy="8" r="2"/><path d="m9.500 13-4-2M9 15.500H5M9.500 18l-3 2M14.500 13l4-2M15 15.500h4M14.500 18l3 2M11 6 9.500 4M13 6l1.500-2"/>',
    prune: '<circle cx="7" cy="17.500" r="2.500"/><circle cx="17" cy="17.500" r="2.500"/><path d="M8.500 15.500 16 4M15.500 15.500 8 4"/>', harvest: '<path fill="currentColor" d="M4 11h16l-1.800 8.500H5.800z"/><path d="m7 11 3-6M17 11l-3-6"/>', observation: '<path d="M3 12c4-6.500 14-6.500 18 0-4 6.500-14 6.500-18 0z"/><circle fill="currentColor" cx="12" cy="12" r="2.500"/>',
    list: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 9.500h8M8 12.500h8M8 15.500h5"/>', basket: '<path d="M4 10h16l-1.800 9H5.800zM8 10l3-6M16 10l-3-6M10 13v3M14 13v3"/>', water: '', globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c5 5 5 11 0 16M12 4c-5 5-5 11 0 16"/>'
  };
  P.water = P.drop;
  Object.assign(P, { play: '<path fill="currentColor" d="M8 5.500v13l10.500-6.500z"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', cross: '<path d="M6 6l12 12M18 6 6 18"/>', heart: '<path d="M3 12h4l2-5 4 10 2-5h6"/>', chat: '<path d="M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 19 16h-7l-4.500 4V16H5a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5 5zM8 9h8M8 12h5"/>', edit: '<path d="M5 19l1-4L16.500 4.500l3 3L9 18z"/>', report: '<path d="M6 3.500h8l4 4V20.500H6zM14 3.500V8h4M9 12h6M9 15.500h6"/>', phone: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 18h2"/>', camera: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.500"/>', warn: '<path d="M12 4 3 20h18zM12 10v5M12 17.500v.5"/>' });
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[n] || ''}</svg>`;
  const eye = s => s ? `<p class="eye">${esc(s)}</p>` : '';
  const byId = id => G.plants.find(p => p.id === id);
  const full1 = id => F && F.plants.find(p => p.id === id);
  const thumb = (id, alt) => `<img src="${BASE}thumbs/photo-${id}.webp" alt="${esc(alt || '')}" loading="lazy" decoding="async" width="320" height="320">`;
  // Real pictures behind headings and buttons. scenes/ holds 640 px crops of the guide's own photos; each has a deep color taken from its flower or fruit, which sits behind the words.
  const SCENES = { chives: '#4A1D5C', cucumber: '#1F4212', lavender: '#38235F', nasturtium: '#6E2206', carrot: '#6A2C06', dandelion: '#2C4214', passionflower: '#2B4712', spiderplant: '#1A4028', tulip: '#701420', potato: '#5C2A16', beet: '#5A1226', peach: '#6C2609', catnip: '#1C3F30', tomatillo: '#4B3A08', zucchini: '#54400A', cactus: '#4A3806' };
  const HUES = { herb: '#24491A', medicinal: '#17474A', vegetable: '#643006', fruit: '#6E1733', flower: '#5B1760', houseplant: '#1B4B33', succulent: '#454B10' }, CATPIC = { herb: 'chives', medicinal: 'catnip', vegetable: 'beet', fruit: 'peach', flower: 'tulip', houseplant: 'spiderplant', succulent: 'cactus' };
  const bg = (src, now) => `<img class="bg" src="${BASE}${src}" alt="" ${now ? '' : 'loading="lazy" '}decoding="async" width="640" height="360">`, sceneOf = (k, now) => bg(`scenes/${k}.webp`, now);
  const crop = id => `<img class="crop" src="${BASE}thumbs/photo-${id}.webp" alt="" decoding="async" width="320" height="320">`;
  const face = p => p.pic ? `<img data-pic="${p.id}" alt="" width="320" height="320">` : p.g && byId(p.g) ? thumb(p.g) : `<span class="noface">${ic('leaf')}</span>`;

  // The top of the page: a real picture from edge to edge, the title over it, and the page's own color fading in.
  const scene = (src, now) => `<div class="scene">${bg(src, now)}</div>`;

  /* ---------- the garden, saved in this browser ---------- */
  let plants = [], logs = [];
  function read() {
    const p = store.json('bl.plants', null), l = store.json('bl.log2', null);
    if (Array.isArray(p)) { plants = p.map(C.cleanPlant).filter(Boolean); logs = (Array.isArray(l) ? l : []).map(C.cleanLog).filter(Boolean); return; }
    const old = C.migrate(store.json('bl.garden', []), store.json('bl.logs', []), byId); plants = old.plants; logs = old.logs.sort(C.byDay);
    if (plants.length || logs.length) save();
  }
  function save() {
    const a = store.get('bl.log2'); if (!store.set('bl.log2', JSON.stringify(logs))) return false;
    if (store.set('bl.plants', JSON.stringify(plants))) return true;
    if (a !== null) store.set('bl.log2', a); return false;
  }
  // Reads what is saved first, so a garden open in two tabs never loses an entry.
  function change(fn) {
    read(); fn(); logs.sort(C.byDay);
    if (save()) { keep(); return true; }
    read(); say('This browser is out of space, or saving is turned off. Nothing was changed.'); return false;
  }
  let asked = false; const keep = () => { if (asked) return; asked = true; try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => { }); } catch (e) { } };
  const mine = id => plants.find(p => p.id === id);
  // Grown photos stay in this browser's own database.
  const pics = {
    db: null, urls: {},
    open() { return this.db || (this.db = new Promise((ok, no) => { const r = indexedDB.open('bloomlore', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); },
    async run(mode, fn) { const db = await this.open(); return new Promise((ok, no) => { const t = db.transaction('photos', mode), r = fn(t.objectStore('photos')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); },
    async get(id) { const x = await this.run('readonly', s => s.get(id)); return x && x.b ? new Blob([x.b], { type: x.t }) : x; }, // kept as plain bytes: some Safari versions lose stored Blobs,
    async put(id, blob) { if (this.urls[id]) { URL.revokeObjectURL(this.urls[id]); delete this.urls[id]; } const b = await blob.arrayBuffer(); return this.run('readwrite', s => s.put({ b, t: blob.type }, id)); },
    async del(id) { if (this.urls[id]) { URL.revokeObjectURL(this.urls[id]); delete this.urls[id]; } return this.run('readwrite', s => s.delete(id)); },
    async fill() { for (const i of $$('img[data-pic]:not([src])')) { const id = i.dataset.pic; try { if (!this.urls[id]) { const b = await this.get(id); if (b) this.urls[id] = URL.createObjectURL(b); } const p = mine(id); if (this.urls[id]) i.src = this.urls[id]; else if (p && p.g) i.src = `${BASE}thumbs/photo-${p.g}.webp`; } catch (e) { const p = mine(id); if (p && p.g) i.src = `${BASE}thumbs/photo-${p.g}.webp`; } } }
  };
  async function shrink(file, side) {
    const url = URL.createObjectURL(file);
    try { const i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, side / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('photo')), 'image/jpeg', .82)); }
    finally { URL.revokeObjectURL(url); }
  }

  /* ---------- BloomLore Plus: the app's own free amounts, paid through Stripe (/assets/lore-plus.js) ----------
     Plants already in the garden are never taken away. Plant safety, care plans, reports, the gallery, the riddle and the games never count. */
  const FREE = C.FREE, noPlus = { active: () => false, limited: () => false, left: () => Infinity, use: () => true, fits: () => true, open() { } };
  const plus = window.LorePlus ? window.LorePlus.app('bloomlore') : noPlus;
  const mayAdd = () => plus.fits(plants.length, FREE.garden, `Your free garden holds ${FREE.garden} plants, and everything in it stays. Add as many as you like with Plus.`);
  const mayLog = () => plus.use('log', FREE.logs, `That was your ${FREE.logs} free care logs for today. They come back at midnight.`);
  const mayCheck = () => plus.use('check', FREE.checks, `That was your ${FREE.checks} free health checks for today. They come back at midnight.`);
  const leftLine = (key, max, what) => plus.limited() ? `<p class="fine" data-left>${plus.left(key, max)} of ${max} free ${what} left today. They come back at midnight. <button type="button" class="link" data-plus>See BloomLore Plus</button></p>` : '';

  /* ---------- small pieces ---------- */
  const live = document.createElement('div'); live.className = 'vh'; live.setAttribute('role', 'status'); document.body.appendChild(live);
  let toastEnd = 0; const tell = msg => { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 60); };
  function say(msg) { let t = $('.toast'); if (!t) { t = document.createElement('p'); t.className = 'toast'; t.setAttribute('aria-hidden', 'true'); document.body.appendChild(t); } t.textContent = msg; tell(msg); clearTimeout(toastEnd); toastEnd = setTimeout(() => t.remove(), Math.max(4000, msg.length * 70)); }
  const pill = (t, tone) => `<span class="pill ${tone || ''}">${esc(t)}</span>`;
  // A fold with a heading. Folds with the same group close each other, so a page never turns into a long scroll.
  const card = (title, body, o) => { o = o || {}; return body ? `<details class="card ${o.cls || ''}" ${o.id ? `id="${o.id}"` : ''} ${o.data || ''} ${o.open ? 'open' : ''}><summary${o.pic ? ` class="shot" style="--sh:${o.hue}"` : ''}>${o.pic || ''}${o.pic ? '<span class="tx">' : ''}<h2>${esc(title)}</h2>${o.say ? `<small>${esc(o.say)}</small>` : ''}${o.pic ? '</span>' : ''}${ic('right')}</summary><div class="in">${body}</div></details>` : ''; };
  document.addEventListener('toggle', e => { const d = e.target; if (!d.open || !d.classList.contains('card')) return; if (!d.getAttribute('name')) return; $$('details.card[open][name="page"]').forEach(x => { if (x !== d) x.open = false; }); requestAnimationFrame(() => { const y = d.getBoundingClientRect().top; if (y < head.offsetHeight) window.scrollBy(0, y - head.offsetHeight - 8); }); }, true);
  const row = (href, icon, title, sub, o) => { o = o || {}; const tag = href ? 'a' : 'button'; if (SCENES[icon]) return `<a class="row shot" style="--sh:${SCENES[icon]}" href="${href}">${sceneOf(icon)}<span class="tx"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${ic('right')}</a>`; return `<${tag} class="row ${o.cls || ''}" ${href ? `href="${href}"` : `type="button" ${o.data || ''}`}>${o.img || ic(icon)}<span class="tx"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${ic('right')}</${tag}>`; };
  const field = (label, input, hint) => `<label class="lab"><span>${esc(label)}</span>${input}${hint ? `<small>${esc(hint)}</small>` : ''}</label>`;
  const sel = (id, opts, now) => `<select id="${id}">${opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(now) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const check = (attrs, label, on) => `<label class="check"><input type="checkbox" ${attrs} ${on ? 'checked' : ''}><span>${esc(label)}</span></label>`;
  const ring = (score, small) => `<span class="ringbox${small ? ' s' : ''}"><svg viewBox="0 0 80 80" class="ring ${score >= 75 ? '' : score >= 60 ? 'warn' : 'bad'}" aria-hidden="true" focusable="false"><circle cx="40" cy="40" r="34"/><circle class="v" cx="40" cy="40" r="34" pathLength="100" stroke-dasharray="${score} 100"/></svg><b><span class="vh">Health </span>${score}<span class="vh"> of 100</span></b></span>`;
  // The source under a note: one link, or a short list when there are several.
  const refName = r => r.publisher ? `${r.title}, ${r.publisher}` : r.title;
  const refLine = x => { const r = C.refs(x); if (!r.length) return ''; if (r.length === 1) return `<p class="ref">${ic('book')}<a href="${esc(r[0].url)}" rel="noopener"><span class="vh">Source: </span>${esc(refName(r[0]))}</a></p>`; return `<details class="ref many"><summary>${ic('book')}${r.length} sources</summary><ul>${r.map(y => `<li><a href="${esc(y.url)}" rel="noopener">${esc(refName(y))}</a></li>`).join('')}</ul></details>`; };
  const refCard = list => list.length ? card(`References (${list.length})`, `<ul class="refs">${list.map(r => `<li><a href="${esc(r.url)}" rel="noopener">${esc(r.title)}</a><small>${esc(r.publisher)}</small></li>`).join('')}</ul><details class="ref many"><summary>${ic('warn')}Link not working?</summary><p>Which link? Our page helps you tell us.</p><ul>${list.map(r => `<li><a href="${esc(C.fixPage(r))}">${esc(r.title)}</a></li>`).join('')}</ul></details>`) : '';
  const note = t => `<p class="fine">${esc(t)}</p>`;
  const MED = 'For information and history only. This is not medical advice. Check with a doctor or pharmacist before using any plant medicinally, especially if you are pregnant or take medication.';
  const names = () => { if ($('#names')) return; const d = document.createElement('datalist'); d.id = 'names'; d.innerHTML = G.plants.map(p => `<option value="${esc(p.common)}">`).join(''); document.body.appendChild(d); };
  const chips = ids => { const ps = (ids || []).map(byId).filter(Boolean); return ps.length ? `<p class="pchips">${ps.map(x => `<a href="#/plant/${x.id}/learn">${esc(x.common)}</a>`).join('')}</p>` : ''; };
  function line(points, o) { // points: [[x, y]]
    const w = 320, h = 130, x1 = Math.max(...points.map(p => p[0]), 1), x0 = Math.min(...points.map(p => p[0])), y1 = o.max || Math.max(...points.map(p => p[1])) * 1.1 || 1, X = x => 4 + (x - x0) / Math.max(1, x1 - x0) * (w - 8), Y = y => h - 4 - y / y1 * (h - 12), at = points.map(p => `${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(' L');
    const now = o.now != null && o.now >= x0 && o.now <= x1;
    return `<figure class="fig"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.label)}" preserveAspectRatio="none"><path class="area" d="M${at} L${X(x1)} ${h - 4} L${X(x0)} ${h - 4}Z"/><path class="curve" d="M${at}" vector-effect="non-scaling-stroke"/>${now ? `<path class="now" d="M${X(o.now)} 0V${h}" vector-effect="non-scaling-stroke"/>` : ''}</svg><figcaption><span>${esc(o.from)}</span>${now ? '<span class="nowkey">dashed line: today</span>' : ''}<span>${esc(o.to)}</span></figcaption></figure>`;
  }
  // The navigation bar: a back button on inner pages.
  function bar(o) {
    // Compact: a row's own page closes with its row. Pages further in go back to that row.
    if (COMPACT && o.back === '#/garden') o.back = { mine: '#/today', add: '#/today', install: '#/settings', app: '#/settings' }[document.body.dataset.p] || '';
    head.classList.toggle('inner', !!o.back); const b = $('.back', head); b.hidden = !o.back; if (o.back) b.href = o.back;
    $('.ttl', head).textContent = o.title || ''; $('.acts', head).innerHTML = o.acts || ''; document.title = o.doc || `${o.title} · BloomLore`;
  }
  const big = (t, right, pic) => pic ? `<header class="big ${COMPACT ? 'root' : 'pic'}" style="--sh:${SCENES[pic]}">${COMPACT ? '' : scene(`scenes/${pic}.webp`, true)}<h1 tabindex="-1">${esc(t)}</h1>${right || ''}</header>` : `<header class="big"><h1 tabindex="-1">${esc(t)}</h1>${right || ''}</header>`;

  /* ---------- Garden ---------- */
  const ready = () => plants.some(p => p.check && p.check.score < 75) && !F;
  const guideOf = p => { const g = byId(p.g); if (!g && !p.check) return null; const f = g && full1(g.id); return { water: g ? g.water : 3, harvest: g ? g.harvest : 0, grow: f && f.sections.grow, idr: f && f.sections.idr, symptoms: F && F.symptoms }; };
  const tasksNow = () => C.tasks(plants, logs, guideOf, metric());
  const dayNo = () => C.since('1970-01-01', C.today());
  const tryThese = n => { const have = new Set(plants.map(p => p.g)), pool = G.plants.filter(p => !have.has(p.id)), out = []; for (let i = 0; out.length < Math.min(n, pool.length) && i < 300; i++) { const p = pool[(dayNo() * 11 + i * 17) % pool.length]; if (!out.includes(p)) out.push(p); } return out; };
  const taskRow = (t, i) => {
    const one = t.kind === 'water' || t.kind === 'harvest' || t.kind === 'feed' || t.kind === 'pot', words = `<span class="tx"><b>${esc(t.title)}</b><small>${esc(t.why)}</small></span>`, dot = `<span class="tick">${ic('check')}</span>`;
    if (t.done) return `<li class="task done">${dot}${words}<span class="vh">Done</span></li>`;
    const logKind = t.kind === 'feed' ? 'fertilizer' : t.kind === 'pot' ? 'repot' : t.kind;
    return `<li class="task">${one ? `<button type="button" data-task="${logKind}" data-id="${t.p.id}">${dot}${words}<span class="vh">Log it as done</span></button>` : `<a href="#/${t.kind === 'recheck' ? 'health' : 'mine'}/${t.p.id}">${dot}${words}${ic('right')}</a>`}</li>`;
  };
  const plantCard = (p, tasks) => { const [t, tone] = C.status(p, tasks), g = byId(p.g); return `<li><a class="pcard" href="#/mine/${p.id}"><span class="pic">${face(p)}${p.check ? ring(p.check.score, true) : ''}</span>${pill(t, tone)}<b>${esc(p.name)}</b><i>${esc(p.sci || (g ? g.scientific : 'Not in the guide yet'))}</i></a></li>`; };
  const tryCard = p => `<li><a class="shot try" style="--sh:${HUES[p.category]}" href="#/add/${p.id}/try">${bg(`thumbs/photo-${p.id}.webp`)}<span class="tx"><b><span class="vh">Try growing </span>${esc(p.common)}</b><small>${esc(CATS[p.category])}</small></span></a></li>`;
  // One topic, one row of cards that scrolls sideways: by swipe, with the Tab key from card to card, or with the two arrow buttons.
  // The last card in view fades at the edge while there is more to see. If every card fits, the arrows and the fade go away.
  const strip = (title, li, o) => { o = o || {}; return li.length ? `<section class="part strip" aria-label="${esc(title)}"><div class="h">${o.quiet ? `<p class="fine">${o.quiet}</p>` : `<h2>${esc(title)}</h2>`}<span class="btns"><button type="button" class="round" data-slide="-1" aria-label="${esc(title)}: back" aria-disabled="true">${ic('left')}</button><button type="button" class="round" data-slide="1" aria-label="${esc(title)}: more">${ic('right')}</button></span></div><ul role="list">${li.join('')}</ul></section>` : ''; };
  const ends = u => { const max = u.scrollWidth - u.clientWidth, [a, b] = $$('[data-slide]', u.parentElement); if (!u.clientWidth) return; const at = u.scrollLeft; a.setAttribute('aria-disabled', at < 4); b.setAttribute('aria-disabled', at > max - 4); u.parentElement.classList.toggle('fits', max < 4); u.classList.toggle('on', at < max - 4); }, slides = () => $$('.strip ul').forEach(ends);
  const hitRow = p => `<li><a class="row" href="#/plant/${p.id}"><span class="mug">${thumb(p.id)}</span><span class="tx"><b>${esc(p.common)}</b><small>${esc(p.scientific)}</small></span>${ic('right')}</a></li>`;
  const plantOfDay = () => G.plants[dayNo() % G.plants.length];
  // The top of both views: plant of the day, the search, and the three buttons used most.
  const hero = () => {
    const p = plantOfDay();
    return `<section class="hero" style="--sh:${HUES[p.category]}"><div class="over-pic">${scene(`photos/photo-${p.id}.jpg`, true)}<h1 tabindex="-1">BloomLore</h1><div class="low"><article class="tonight"><p>Plant of the day</p><h2>${esc(p.common)}</h2><a class="primary" href="#/plant/${p.id}">Open the plant</a></article><div class="stage"><a class="round go" href="#/add" aria-label="Add a plant">${ic('plus')}</a><a class="round" href="#/ask" aria-label="Ask BloomLore">${ic('chat')}</a><a class="round" href="#/settings" aria-label="Settings">${ic('gear')}</a></div></div></div><div class="find" role="search">${ic('search')}<input id="hq" type="search" autocomplete="off" aria-label="Search the plants" placeholder="Try basil, tomato or lavender"></div><ul id="hits" class="lines" role="list" hidden></ul></section>`;
  };
  document.addEventListener('input', e => {
    if (e.target.id !== 'hq') return; const v = e.target.value.trim(), hit = v ? C.search(G.plants, v) : [], u = $('#hits'); u.hidden = !v;
    u.innerHTML = hit.slice(0, 8).map(hitRow).join('') || `<li><p>Nothing matches that name. You can still <a href="#/add">add it to your garden</a>.</p></li>`;
    if (v) tell(hit.length ? `${many(hit.length, 'plant')} found` : 'Nothing matches that name');
  });
  function lotd() {
    if (!L) return '<p class="fine">Opening…</p>'; const o = L.origins[dayNo() % L.origins.length], id = (o.plants || []).find(byId);
    return `<div class="story">${id ? `<span class="pic">${thumb(id)}</span>` : ''}<h3 class="ser">${esc(o.name)}</h3><p class="hl">From: ${esc(o.parents)}</p><p class="fine">${esc([o.place, o.when].filter(Boolean).join(' · '))}</p><p>${esc(o.story)}</p>${refLine(o)}<p><a href="#/lore/origins">More in the Lore tab</a></p></div>`;
  }
  const riddleRow = () => row('#/riddle', 'dandelion', `Mimi vs. the Garden #${C.riddleNo()}`, 'Name today’s mystery plant in five clues.');
  const kidsRow = () => row('#/kids', 'carrot', 'Kids corner', 'Three plant games with real pictures.');
  const healthRow = () => row('#/health', 'nasturtium', 'Leaves looking off?', 'Tick what you see for a score and likely fixes.');
  const li1 = x => `<li>${x}</li>`, moreRow = () => strip('More to do', [riddleRow(), kidsRow(), healthRow(), row('/butterlore/', 'potato', 'Cook what you grow', 'ButterLore, from the BrunchLore family.')].map(li1));
  // One button that opens or closes every fold on the page.
  const allBtn = '<p class="right"><button type="button" class="soft" data-all aria-expanded="false">Expand all</button></p>', foldsOf = () => $$('details.card', app), syncAll = () => { const b = $('[data-all]', app); if (!b) return; const every = foldsOf().every(d => d.open); b.textContent = every ? 'Collapse all' : 'Expand all'; b.setAttribute('aria-expanded', every); };
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  // Three sample plants as round photos: the middle one is the biggest. Swipe, tap a side photo, press the buttons, or use the arrow keys.
  const SAMPLES = ['chives', 'tulip', 'peach']; let spin = 0;
  const wheel = () => `<div class="wheel" role="group" aria-roledescription="carousel" aria-label="Sample plants"><div class="disc">${SAMPLES.map((id, i) => `<a href="#/plant/${id}" data-i="${i}" draggable="false"><img src="${BASE}thumbs/photo-${id}.webp" alt="" width="320" height="320" decoding="async" draggable="false"></a>`).join('')}</div><div class="turn"><button type="button" class="round" data-spin="-1" aria-label="Previous sample plant">${ic('left')}</button><p aria-live="polite"><b class="ser"></b><small></small></p><button type="button" class="round" data-spin="1" aria-label="Next sample plant">${ic('right')}</button></div></div>`;
  function turnTo(i) {
    const w = $('.wheel', app); if (!w) return; const n = SAMPLES.length; spin = (i + n) % n;
    $$('.disc a', w).forEach((a, k) => { const at = (k - spin + n) % n, name = byId(SAMPLES[k]).common; a.dataset.at = at === n - 1 ? -1 : at; a.setAttribute('aria-label', `${name}, open the plant`); if (at) { a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); } else { a.removeAttribute('tabindex'); a.removeAttribute('aria-hidden'); } });
    $('.turn b', w).textContent = byId(SAMPLES[spin]).common; $('.turn small', w).textContent = `Sample plant ${spin + 1} of ${n}`;
  }
  {
    let x0 = null, dragged = false; const pull = v => { const d = $('.disc', app); if (d) d.style.setProperty('--pull', v + 'px'); };
    document.addEventListener('pointerdown', e => { if (e.isPrimary && e.target.closest('.disc')) { x0 = e.clientX; dragged = false; } });
    document.addEventListener('pointermove', e => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) > 8) dragged = true; if (!calm.matches) pull(Math.max(-60, Math.min(60, d))); });
    const end = e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; pull(0); if (e.type === 'pointerup' && Math.abs(d) > 30) turnTo(spin + (d < 0 ? 1 : -1)); };
    document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
    document.addEventListener('click', e => { const a = e.target.closest('.disc a'); if (!a) return; if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } else if (a.dataset.at !== '0') { e.preventDefault(); e.stopPropagation(); turnTo(+a.dataset.i); } }, true);
    document.addEventListener('keydown', e => { const w = e.target.closest && e.target.closest('.wheel'), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!w || !d || e.altKey || e.metaKey || e.ctrlKey) return; e.preventDefault(); const onPic = e.target.matches('.disc a'); turnTo(spin + d); if (onPic) $('.disc a[data-at="0"]', w).focus(); });
  }
  const hello = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening'; };
  function gardenPage() {
    const tasks = tasksNow(), open = tasks.filter(t => !t.done).length, n = plants.length;
    bar({ title: 'My garden', doc: 'BloomLore: my garden' });
    const greet = `<section class="part"><h2 class="ser hi">${COMPACT ? '' : 'My garden'}</h2><p class="lead">${hello()}, grower. ${n ? `${many(n, 'plant')} growing · ${open ? `${many(open, 'thing')} to do today` : 'everything’s done for today'}.` : `Start with any of ${G.plants.length} plants.`}</p></section>`.replace('<h2 class="ser hi"></h2>', '');
    const first = 4, today = tasks.length ? `<section class="part"><div class="h"><h2>Today</h2><small>${tasks.length - open} of ${tasks.length} done</small></div>${taskList(tasks, first)}</section>` : '';
    const empty = `<section class="empty">${wheel()}<h2>Your garden is empty</h2><p>Add a plant by name. BloomLore builds its care plan, harvest timeline, chemistry, history and market guide.</p><a class="primary" href="#/add">Add a plant</a><button type="button" class="link" data-sample>Start with a sample basil</button></section>`;
    const cards = plants.slice().sort((a, b) => b.at - a.at).map(p => plantCard(p, tasks)), tries = strip('Try growing', n < 4 ? tryThese(8).map(tryCard) : []);
    const shelf = (n ? strip('Plants', cards) : '') + tries;
    const lore = card('Lore of the day', `<div id="lotd">${lotd()}</div>`, { say: 'Where our food came from', pic: sceneOf('lavender'), hue: SCENES.lavender });
    app.innerHTML = (COMPACT ? big('My garden', '', 'tulip') : hero()) + `<div class="cols"><div>${greet}${n ? today : empty}</div><div>${lore}${COMPACT ? row('/butterlore/', 'basket', 'Cook what you grow', 'ButterLore, from the BrunchLore family.') : ''}</div></div>${shelf}${COMPACT ? '' : moreRow()}`;
  }
  const taskList = (tasks, first) => listMore(tasks.map(taskRow), first, 'jobs', 'tasks');
  // The first few of a long list, with one button to show the rest and to fold it up again.
  const more = (a, first, what) => a.length > first ? `<button type="button" class="soft wide" data-reveal="${first}" aria-expanded="false">Show all ${a.length} ${what}</button>` : '', cutTo = (a, first) => a.map((x, i) => i < first ? x : x.replace(/^<(\w+)/, '<$1 hidden')).join('');
  const listMore = (li, first, what, cls) => `<ul class="${cls}">${cutTo(li, first)}</ul>${more(li, first, what)}`;

  /* ---------- Add and edit ---------- */
  const BOXES = ['Raised bed', 'Garden bed', 'Clay pot', 'Plastic pot', 'Hanging basket', 'Window box', 'Grow bag', 'Greenhouse', 'Self-watering pot', 'Glass jar in water', 'Terrarium', 'In the ground'];
  const guideOptions = () => [['', 'Match by name'], ...G.plants.slice().sort((a, b) => a.common.localeCompare(b.common)).map(p => [p.id, p.common])];
  function plantForm(p, pre) {
    const edit = !!p, g = pre && byId(pre), v = p || { name: g ? g.common : '', g: g ? g.id : '', out: !g || !/houseplant|succulent/.test(g.category), on: C.today(), box: '', loc: store.get('bl.place') || '', notes: '', pic: 0 };
    names(); bar({ title: edit ? 'Edit details' : 'Add a plant', back: edit ? '#/mine/' + p.id : '#/garden' });
    app.innerHTML = `${big(edit ? 'Edit details' : 'Add a plant', '', edit ? '' : 'tulip')}${!edit && plus.limited() && plants.length >= FREE.garden ? `<p class="box">Your free garden holds ${FREE.garden} plants, and it is full. BloomLore Plus grows as many as you like. You can also remove a plant to make room. <button type="button" class="link" data-plus>See BloomLore Plus</button></p>` : ''}
      <form id="pf" class="form">
        <div class="photo"><span class="pic" id="shot">${edit ? face(p) : g ? thumb(g.id) : `<span class="noface">${ic('leaf')}</span>`}</span><div><label class="soft filebtn">${ic('camera')}<span id="shotl">${v.pic ? 'Change the photo' : 'Add a photo'}</span><input type="file" id="ph" accept="image/*" class="vh"></label>${v.pic ? '<button type="button" class="link" id="nopic">Remove the photo</button>' : ''}<p class="fine">Your photo stays in this browser.</p></div></div>
        ${field('Name', `<input id="pn" list="names" autocomplete="off" maxlength="120" value="${esc(v.name)}" ${edit ? '' : 'placeholder="Basil, tomato, rose…"'}>`)}
        <div id="near"></div>
        ${field('Guide plant', sel('pg', guideOptions(), v.g), 'Its care plan and notes come from this plant.')}
        ${check('id="po"', 'Grown outdoors', v.out)}
        ${field('Planted or acquired', `<input id="pd" type="date" max="${C.today()}" value="${v.on}">`)}
        ${field('Container or bed', `<input id="pb" list="boxes" autocomplete="off" maxlength="200" value="${esc(v.box)}"><datalist id="boxes">${BOXES.map(x => `<option value="${x}">`).join('')}</datalist>`)}
        ${field('Location (city, state, country)', `<input id="pl" autocomplete="address-level2" maxlength="200" value="${esc(v.loc)}">`, 'Used for selling rules and buyers in your area. It is not sent anywhere.')}
        ${field(edit ? 'Notes' : 'What you’ve noticed', `<textarea id="pt" rows="3" maxlength="5000" ${edit ? '' : 'placeholder="Yellow leaves, spots, drooping…"'}>${esc(v.notes)}</textarea>`)}
        <p id="pe" class="err" role="alert"></p>
        <button class="primary wide">${edit ? 'Save' : 'Add to my garden'}</button>${edit ? `<button type="button" class="danger wide" data-gone="${p.id}">Delete plant</button>` : ''}
      </form>`;
    let picked = !!(g || (edit && v.g)), blob = null, drop = false; const n = $('#pn'), pg = $('#pg');
    const near = () => {
      const t = n.value.trim(), m = C.match(G.plants, t); if (edit ? m : !picked) { if (edit && m) pg.value = m.id; else if (!edit) pg.value = m ? m.id : ''; }
      const box = $('#near'); if (pg.value || t.length < 3) { box.innerHTML = pg.value && !blob && !(edit && v.pic) ? '' : ''; if (!blob && !(edit && p.pic && !drop) && pg.value) $('#shot').innerHTML = thumb(pg.value); return; }
      const close = C.search(G.plants, t).slice(0, 4); box.innerHTML = close.length ? `<p class="box">Pick the plant from the guide to get its full care plan.<span class="pchips">${close.map(x => `<button type="button" data-near="${x.id}">${esc(x.common)}</button>`).join('')}</span></p>` : `<p class="box">“${esc(t)}” isn’t in the free guide yet. You can still add it and keep its care log and health checks. Or choose the closest plant under Guide plant to get its care plan.</p>`;
    };
    n.addEventListener('input', near); n.addEventListener('change', near); pg.addEventListener('change', () => { picked = !!pg.value; near(); });
    $('#near').addEventListener('click', e => { const b = e.target.closest('[data-near]'); if (!b) return; pg.value = b.dataset.near; picked = true; near(); pg.focus(); });
    $('#ph').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { blob = await shrink(f, 1000); drop = false; $('#shot').innerHTML = `<img alt="The photo you chose" src="${URL.createObjectURL(blob)}">`; $('#shotl').textContent = 'Change the photo'; tell('Photo added.'); } catch (x) { blob = null; $('#pe').textContent = 'That photo couldn’t be opened. Try a JPEG or PNG.'; } });
    const no = $('#nopic'); if (no) no.onclick = () => { drop = true; blob = null; $('#shot').innerHTML = pg.value ? thumb(pg.value) : `<span class="noface">${ic('leaf')}</span>`; no.remove(); tell('Photo removed when you save.'); };
    $('#pf').onsubmit = async e => {
      e.preventDefault(); const gp = byId(pg.value), name = n.value.trim() || (gp ? gp.common : edit ? v.name : ''), err = $('#pe'), d = $('#pd').value;
      if (!name) { err.textContent = 'Type a name or choose a guide plant first.'; n.focus(); return; }
      if (d && (!C.isDay(d) || d > C.today())) { err.textContent = 'The planting date can’t be in the future.'; $('#pd').focus(); return; }
      if (!edit && !mayAdd()) return;
      const id = edit ? p.id : C.uid('p'); let pic = v.pic && !drop ? 1 : 0;
      if (blob) { try { await pics.put(id, blob); pic = 1; } catch (x) { say('The photo couldn’t be saved in this browser. Everything else was.'); } } else if (drop) pics.del(id).catch(() => { });
      const data = { name, g: gp ? gp.id : '', sci: gp ? gp.scientific : '', out: $('#po').checked, on: d, box: $('#pb').value.trim(), loc: $('#pl').value.trim(), notes: $('#pt').value.trim(), pic };
      const ok = change(() => { const old = mine(id); if (old) Object.assign(old, data); else plants.push(C.cleanPlant(Object.assign({ id, at: Date.now() }, data))); });
      if (!ok) return; if (!store.get('bl.place') && data.loc) store.set('bl.place', data.loc);
      if (location.hash.endsWith('/try')) store.set('bl.tried', '1');
      say(edit ? 'Saved' : `${name} is in your garden`); swap('#/mine/' + id);
    };
    near();
  }
  const swap = hash => { if (location.hash === hash) route(); else { history.replaceState(null, '', hash); route(); } };
  function sample() { if (!mayAdd()) return; const g = byId('basil'), id = C.uid('p'); if (change(() => plants.push(C.cleanPlant({ id, g: 'basil', name: g.common, sci: g.scientific, out: true, loc: store.get('bl.place') || '', on: C.add(C.today(), -21), box: '12-inch pot', notes: 'Sample plant. Delete it anytime: open it and tap Edit.', at: Date.now() })))) { say('Sweet basil is in your garden'); location.hash = '#/mine/' + id; } }
  // A question before something that cannot be undone.
  function sure(title, msg, yes, then) {
    const d = document.createElement('dialog'); d.className = 'ask'; d.setAttribute('aria-labelledby', 'askh'); d.innerHTML = `<h2 id="askh">${esc(title)}</h2><p>${esc(msg)}</p><div class="btns"><button type="button" class="soft" value="" autofocus>Keep it</button><button type="button" class="danger" value="yes">${esc(yes)}</button></div>`;
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; d.close(); if (b.value) then(); }); d.addEventListener('close', () => d.remove()); document.body.appendChild(d); d.showModal();
  }

  /* ---------- One plant ---------- */
  const TABS = [['overview', 'Overview', 'leaf'], ['care', 'Care', 'drop'], ['log', 'Log', 'list'], ['learn', 'Learn', 'book'], ['market', 'Market', 'basket']];
  function plantPage(own, g, tab) { // own: a plant in the garden, or null when looking at the guide
    const base = own ? '#/mine/' + own.id : '#/plant/' + g.id, tabsNow = TABS.filter(t => own || t[0] !== 'log'); tab = tabsNow.some(t => t[0] === tab) ? tab : 'overview';
    const p = g && full1(g.id), name = own ? own.name : g.common, sci = own ? own.sci || (g ? g.scientific : '') : g.scientific, c = g && CRED[g.id];
    bar({ title: name, doc: `${name}${sci && sci !== name ? ` (${sci})` : ''} · BloomLore`, back: own ? '#/garden' : '#/plants' });
    if (!own) saw('gallery', g.id);
    const day = own && own.on ? C.since(own.on, C.today()) : null;
    const info = own ? `<dl class="where"><div><dt>Locality</dt><dd>${esc(own.loc || 'Not set')}</dd></div><div><dt>Habitat</dt><dd>${own.out ? 'Outdoors' : 'Indoors'}${own.box ? ' · ' + esc(own.box) : ''}</dd></div><div><dt>Planted</dt><dd>${own.on ? `${esc(C.long(own.on))} · day ${day}` : 'Not set'}</dd></div></dl>` : '';
    const health = own && own.check ? `<div class="scored">${ring(own.check.score)}<div>${pill(C.grade(own.check.score), own.check.score >= 75 ? '' : own.check.score >= 60 ? 'warn' : 'bad')}<p>${esc(C.health(F.symptoms, own.check).summary)}</p></div></div>` : '';
    const twins = !own ? plants.filter(x => x.g === g.id) : [];
    const acts = own ? `<div class="btns"><a class="primary" href="#/health/${own.id}">${ic('heart')}Health check</a><a class="soft" href="#/log/${own.id}">${ic('plus')}Log care</a><a class="soft" href="#/edit/${own.id}">${ic('edit')}Edit</a><a class="soft" href="#/report/${own.id}">${ic('report')}Full report</a></div>` : `<div class="btns"><a class="primary" href="#/add/${g.id}">${ic('plus')}Add to my garden</a>${twins.length === 1 ? `<a class="soft" href="#/mine/${twins[0].id}">${ic('check')}In my garden</a>` : twins.length ? `<a class="soft" href="#/today">${ic('check')}${twins.length} in my garden</a>` : ''}</div>`;
    const photo = own ? face(own) : `<img src="${BASE}photos/photo-${g.id}.jpg" alt="${esc(g.common)}" width="800" height="530" fetchpriority="high">`;
    const top = `<section class="label"><span class="pic${own ? '' : ' wide'}">${photo}</span><div class="tx">${eye(g ? g.family : '')}<h1 class="ser" tabindex="-1">${esc(name)}</h1>${sci ? `<p class="ser sci"><i>${esc(sci)}</i></p>` : ''}${info}</div>${health}${acts}${c && !(own && own.pic) ? `<p class="fine credit">Photo: <a href="${esc(c.url)}" rel="noopener">${esc(c.artist.replace(/^photo by /i, ''))}</a>, ${esc(c.license)}</p>` : ''}</section>`;
    const nav = `<nav class="itabs" aria-label="${esc(name)}">${tabsNow.map(([k, l, i]) => `<a href="${base}/${k}"${k === tab ? ' aria-current="page"' : ''}>${ic(i)}${l}</a>`).join('')}</nav>`;
    const none = `<p class="box">${esc(name)} isn’t in the free guide yet. The free guide covers ${G.plants.length} plants and grows with every update. <a href="#/edit/${own ? own.id : ''}">Choose the closest one under Edit</a>, or keep logging its care here.</p>`;
    const parts = { overview: () => overview(own, p, day), care: () => p ? care(own, p, day) : none, log: () => plantLog(own), learn: () => p ? learn(p) : none, market: () => p ? market(own, p) : none };
    app.innerHTML = `${top}${nav}${tab === 'log' ? '' : allBtn}<div class="cards">${parts[tab]()}</div>`;
    if (tab === 'market' && p) wireMarket(own, p); if (tab === 'log') wireLog(own); if (tab === 'care' && p) wireLightCheck(p);
  }
  const recoveryCard = own => {
    if (!own || !own.check || own.check.score >= 75) return ''; const g = full1(own.g), plan = C.recovery(own, g && g.sections.grow, F.symptoms); if (!plan) return '';
    const done = own.done || [], days = [...new Set(plan.steps.map(s => s.day))], left = d => plan.steps.filter(s => s.day === d && !done.includes(s.id)).length, pending = days.filter(left), due = pending.filter(d => C.add(plan.start, d) <= C.today()), open = due.length ? due : pending.slice(0, 1), n = plan.steps.filter(s => done.includes(s.id)).length;
    return card('Recovery plan', `<p><b>Back to green in about 2 weeks</b></p><p class="fine">Health ${plan.score} of 100. Tap a day to open it, and tick each step as you go.</p><progress max="${plan.steps.length}" value="${n}" aria-label="Steps done"></progress>${days.map(d => `<details class="dayplan" data-day="${d}" ${open.includes(d) ? 'open' : ''}><summary><b>Day ${d + 1} · ${esc(C.short(C.add(plan.start, d)))}</b><small>${left(d) ? left(d) + ' to do' : 'Done'}</small>${ic('right')}</summary>${plan.steps.filter(s => s.day === d).map(s => `<div class="step">${check(`data-step="${s.id}" data-id="${own.id}"`, s.title, done.includes(s.id))}<div>${s.check ? `<p>${esc(s.detail)}</p><p><a class="soft" href="#/health/${own.id}">Start health check</a></p>` : howto(s.detail, own.name)}</div></div>`).join('')}</details>`).join('')}`, { open: true, say: `${n} of ${plan.steps.length} steps done`, id: 'recovery' });
  };
  function overview(own, p, day) {
    const i = p ? p.sections.idr : {}, t = i.traits || {}, g = p && p.sections.grow, h = own && own.check ? C.health(F.symptoms, own.check) : null, nm = own ? own.name : p.common;
    const about = card('About this plant', p ? facts(['Lifecycle', t.lifecycle], ['Native range', t.nativeRange], ['Hardiness', t.hardinessZones], ['Mature height', t.matureHeight], ['Mature spread', t.matureSpread], ['Growth rate', t.growthRate]) + ((i.otherNames || []).length ? say2('Also called', i.otherNames.join(', ')) : '') : `<p>Not in the free guide yet. <a href="#/edit/${own.id}">Choose the closest guide plant under Edit</a> to get its care plan.</p>`, { open: !own || !own.check || own.check.score >= 75 });
    const notes = own && own.notes ? card('My notes', `<p class="pre">${esc(own.notes)}</p>`) : '';
    const glance = !own ? card('At a glance', facts(['Direct sun', g.light.hours], ['Water', g.water.amount], ['How often', g.water.frequency], ['Soil pH', g.soil.ph], ['Lowest temperature', (g.temperature || {}).min], ['First harvest', firstPick(g.harvest.firstDay)])) : '';
    const prompt = own && !h ? card('How healthy is it?', `<p>Answer a quick checklist about the leaves, stems and soil. BloomLore scores it 0–100 and explains what’s wrong.</p><p><a class="primary" href="#/health/${own.id}">Start health check</a></p>`) : !own ? card('How healthy is yours?', `<p>Tick what you see on the leaves, stems and soil to get a score and likely causes.</p><p><a class="soft" href="#/health/${p.id}">Start the health check</a></p>`) : '';
    const why = h ? card('Why the leaves look this way', dxList(h.dx, nm)) : '', now = h ? card('What to do now', (h.urgent.length ? howList(h.urgent, nm) : '<p>Nothing urgent.</p>') + (h.observations.length ? '<h3>What you saw</h3>' + ul(h.observations) : '') + `<p class="fine">Checked ${esc(C.long(own.check.d))}</p>`) : '';
    const past = own && own.past.length > 1 ? card('Health over time', line(own.past.map((x, k) => [C.since(own.past[0].d, x.d) + k / 1000, x.s]), { max: 100, label: `Health score from ${own.past[0].s} on ${C.long(own.past[0].d)} to ${own.past[own.past.length - 1].s} on ${C.long(own.past[own.past.length - 1].d)}`, from: C.short(own.past[0].d), to: C.short(own.past[own.past.length - 1].d) }) + `<table><caption class="vh">Every health check</caption><thead><tr><th scope="col">Date</th><th scope="col">Score</th></tr></thead><tbody>${own.past.slice(-8).reverse().map(x => `<tr><td>${esc(C.long(x.d))}</td><td>${x.s} · ${C.grade(x.s)}</td></tr>`).join('')}</tbody></table>`) : '';
    return recoveryCard(own) + about + notes + glance + prompt + why + now + past + refCard(C.refsOf(i, h ? h.dx : [])) + (h ? note('Health is scored on BloomLore’s own scale. The advice for each sign links to its source.') : '');
  }
  const firstPick = d => !d ? '' : d < 365 ? `About day ${d} after planting` : `About ${many(Math.round(d / 365), 'year')} after planting`;
  const dxList = (dx, name) => dx.length ? dx.map(c => `<div class="item"><h3>${esc(c.cause)}</h3>${pill(`${c.likelihood} likelihood`, c.likelihood === 'high' ? 'bad' : c.likelihood === 'medium' ? 'warn' : '')}<p class="fine">${esc(c.symptom)}</p>${say2('Evidence', c.evidence)}<p><b>Fix:</b> ${esc(c.fix)}</p>${howLinks(c.fix, name)}${refLine(c)}</div>`).join('') : '<p>BloomLore didn’t find any discoloration or leaf problems.</p>';

  function feedPotCard(own, p) {
    const g = p.sections.grow, idr = p.sections.idr, mineLogs = own ? logs.filter(l => l.p === own.id) : [];
    const plan = C.feeding(g && g.fertilizer);
    const fmtDue = d => d <= C.today() ? 'Due now' : C.short(d);
    let feedLine = '';
    if (own) {
      const fDue = C.feedDue(own, mineLogs, g, C.today());
      const lastFed = mineLogs.filter(l => l.t === 'fertilizer').reduce((m, l) => l.d > m ? l.d : m, '');
      if (own.check && own.check.score < 60) feedLine = say2('Next feeding', 'Wait until this plant looks better');
      else if (fDue) feedLine = say2('Next feeding', fmtDue(fDue));
      else if (plan.kind === 'byNeed') feedLine = '<p>Feeding depends on a soil test for this plant, so BloomLore does not set a feeding reminder.</p>';
      else feedLine = say2('Next feeding', 'Done for this season');
      if (lastFed) feedLine += say2('Last fed', C.long(lastFed));
      feedLine += `<div class="btns"><button type="button" class="soft" data-feed-log="${own.id}">${ic('fertilizer')}I fed it today</button></div>`;
    }
    let potBlock = '';
    if (own && C.inPot(own)) {
      const pDue = C.potDue(own, mineLogs, idr, C.today());
      potBlock = `<hr>${pDue ? say2('Next pot check', fmtDue(pDue)) : ''}${ul(['Look for roots coming out of the drainage holes, or a plant that wilts soon after watering.', 'If the roots fill the pot, choose one 1 or 2 inches wider.', 'Spring and early summer are the best times, while the plant is growing.'])}<div class="btns"><button type="button" class="soft" data-pot-ok="${own.id}">Checked, still fits</button><button type="button" class="soft" data-pot-repot="${own.id}">Repotted today</button></div>`;
    }
    if (!own) return '';
    return card('Feeding and pot', feedLine + potBlock + note('Feeding rests in winter for indoor plants and while a plant is recovering.'), { id: 'feedpot' });
  }

  function lightCheckBox(p) {
    const li = p.sections.grow.light || {}, noteTxt = [li.type, li.hours].filter(Boolean).join('. ');
    return `<div class="lightcheck" data-light-note="${esc(noteTxt)}"><h3>Check this spot’s light</h3><p class="fine">Pick a photo you took right where the plant stands (flash off). BloomLore reads only the camera’s exposure settings and works out an estimate in lux and foot-candles. The photo is never kept or sent.</p><label class="soft filebtn">${ic('camera')}<span>Choose a photo to check light</span><input type="file" id="lcFile" accept="image/*" class="vh"></label><div id="lcOut" role="status" aria-live="polite"></div><details class="ref many"><summary>Or pick the light in words</summary><div class="btns" id="lcWords">${C.LIGHT_LEVELS.map(lv => `<button type="button" class="soft" data-lc-level="${lv.id}">${esc(lv.name)}</button>`).join('')}</div></details><p class="fine">Estimate only, not a light meter (formula: 250 &times; f-number&sup2; &divide; (seconds &times; ISO), adjusted for exposure bias). Sources: University of Maryland Extension, University of Florida IFAS.</p></div>`;
  }
  function wireLightCheck(p) {
    const box = $('.lightcheck', app); if (!box) return;
    const out = $('#lcOut', box), noteTxt = box.dataset.lightNote || '';
    const showLevel = (lv, wordsLine) => {
      const verdict = C.lightVerdict(lv, noteTxt);
      out.innerHTML = `<div class="box"><p><b>${esc(lv.name)}</b>${wordsLine ? ' · ' + esc(wordsLine) : ''}</p><p>${esc(lv.usual)}</p>${verdict ? `<p><b>For this plant:</b> ${esc(verdict)}</p>` : ''}</div>`;
    };
    const fileInput = $('#lcFile', box);
    if (fileInput) fileInput.addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return; e.target.value = '';
      try {
        const res = C.readExifLux(await f.arrayBuffer());
        if (res.error === 'flash') { out.innerHTML = '<p class="box">That photo used the flash, which changes the light reading. Turn the flash off and take another photo, or pick the light in words below.</p>'; return; }
        if (res.error) { out.innerHTML = '<p class="box">That photo’s camera settings could not be read. Some phones remove those settings when you choose a photo. Pick the light in words below instead.</p>'; const d = $('details', box); if (d) d.open = true; return; }
        showLevel(res.level, C.lightWords(res.lux));
      } catch (err) {
        out.innerHTML = '<p class="box">That photo’s camera settings could not be read. Pick the light in words below instead.</p>';
      }
    });
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-lc-level]'); if (!b) return;
      const lv = C.LIGHT_LEVELS.find(x => x.id === b.dataset.lcLevel);
      if (lv) showLevel(lv, '');
    });
  }

  function care(own, p, day) {
    const g = p.sections.grow, w = g.water, li = g.light, so = g.soil, te = g.temperature || {}, pr = g.projection || {}, hv = g.harvest, co = g.companions, nm = own ? own.name : p.common, m = metric();
    const curve = (pr.curve || []).filter(c => isFinite(c.day) && isFinite(c.height)).map(c => [+c.day, +c.height]), last = curve.length ? curve[curve.length - 1] : null, unit = pr.unit === 'in' ? 'inches' : pr.unit || '';
    const first = hv.firstDay ? own && own.on ? `Day ${hv.firstDay} · ${C.long(C.add(own.on, hv.firstDay))}` : firstPick(hv.firstDay) : '', end = Math.max(1, day || 0, ...(g.timeline || []).map(x => x.endDay));
    const pals = list => list.map(c => `<li><p><b>${esc(c.plant)}:</b> ${esc(c.why)}</p>${refLine(c)}</li>`).join('');
    return recoveryCard(own) + card('Water', facts(['Amount', w.amount], ['How often', w.frequency]) + (w.method ? `<p>${esc(w.method)}</p>` : '') + (own ? `<p class="box"><b>Based on your log:</b> ${esc(C.waterAdvice(own, logs, w.intervalDays || 3, m))}</p><p><a class="soft" href="#/log/${own.id}/water">${ic('plus')}Log a watering</a></p>` : '') + say2('Too much', w.signsOver) + say2('Too little', w.signsUnder), { open: !(own && own.check && own.check.score < 75) })
      + feedPotCard(own, p)
      + card('Light, soil and temperature', facts(['Direct sun', li.hours], ['Light type', li.type], ['Soil pH', so.ph], ['N-P-K', so.npk], ['Ideal temperature', te.ideal], [te.max ? 'Min / max' : 'Lowest temperature', [te.min, te.max].filter(Boolean).join(' / ')]) + (own ? say2('Sun check', C.lightAdvice(own, logs, li.hours, m)) : '') + lightCheckBox(p) + say2('Soil', [so.texture, so.amendments].filter(Boolean).join('. ')))
      + card('Grow it well', howList(g.maximize, nm) + say2('Feeding', g.fertilizer) + say2('Pruning', g.pruning))
      + card('Projected growth', facts(['Max height', pr.maxHeight ? `${pr.maxHeight} ${unit}` : ''], ['Max spread', pr.maxSpread ? `${pr.maxSpread} ${unit}` : ''], ['Days to maturity', pr.daysToMaturity]) + (curve.length > 1 ? line(curve, { now: day, label: `Projected height, from ${curve[0][1]} ${unit} on day ${curve[0][0]} to ${last[1]} ${unit} on day ${last[0]}${day != null && day <= last[0] ? `. Today is day ${day}` : ''}`, from: `day ${curve[0][0]}: ${curve[0][1]} ${unit}`, to: `day ${last[0]}: ${last[1]} ${unit}` }) : '') + (pr.assumptions ? note(pr.assumptions) : ''))
      + card('Harvest timing', facts(['First harvest', first], ['Window', hv.window], ['How often', hv.frequency], ['Expected yield', hv.yield]) + say2('Ready when', hv.signs) + say2('How', hv.method) + (first || hv.yield ? note('The first harvest day, how often to pick and the yield are BloomLore’s own estimates. Weather, variety and care change them.') : ''))
      + card('Season timeline', (g.timeline || []).length ? `<ol class="plain">${g.timeline.map(x => { const here = day != null && day >= x.startDay && day <= x.endDay; return `<li class="stage${here ? ' here' : ''}"><b>${esc(x.stage)}</b> <small>day ${x.startDay} to ${x.endDay}${here ? ' · you are here' : ''}</small><span class="bar" aria-hidden="true"><i style="left:${x.startDay / end * 100}%;width:${Math.max(2, (x.endDay - x.startDay) / end * 100)}%"></i>${day != null ? `<u style="left:${Math.min(day, end) / end * 100}%"></u>` : ''}</span><p>${esc(x.todo)}</p></li>`; }).join('')}</ol>` : '')
      + card('Companion planting', (co.good.length ? `<h3>Plant nearby</h3><ul class="plain">${pals(co.good)}</ul>` : '') + (co.avoid.length ? `<h3>Keep apart</h3><ul class="plain">${pals(co.avoid)}</ul>` : ''))
      + card('Pests and natural control', (g.pests || []).map(x => `<div class="item"><h3>${esc(x.pest)}</h3><p>${esc(x.signs)}</p>${(x.natural || []).length ? `<p><b>Natural controls:</b></p>${howList(x.natural, nm)}` : ''}${(x.companions || []).length ? say2('Repellent plants', x.companions.join('; ')) : ''}${(x.conventional || []).length ? say2('Conventional', x.conventional.join('; ')) : ''}${refLine(x)}</div>`).join('')) + refCard(C.refsOf(g));
  }

  function learn(p) {
    const c = p.sections.chem, h = p.sections.hist, sf = c.safety || {}, refs = C.refsOf(c, h);
    return card('Safety and interactions', facts(['Contraindications', sf.contraindications], ['Drug interactions', sf.interactions], ['Toxicity', sf.toxicity], ['Pregnancy', sf.pregnancy]) + refLine(sf), { open: true, cls: 'warn' })
      + card('Chemical and molecular profile', (c.compounds || []).map(x => `<div class="item"><h3>${esc(x.name)}</h3><p class="fine">${esc([x.formula, x.class, x.part, x.amount].filter(Boolean).join(' · '))}</p>${x.activity ? `<p>${esc(x.activity)}</p>` : ''}<p class="ref">${ic('soil')}<a href="https://pubchem.ncbi.nlm.nih.gov/${x.cid ? 'compound/' + esc(x.cid) : '#query=' + encodeURIComponent(x.name)}" rel="noopener">Formula and weight<span class="vh"> of ${esc(x.name)}</span> on PubChem</a></p>${refLine(x)}</div>`).join(''))
      + card('Medicinal properties', (c.medicinal || []).length ? `${note('Evidence: traditional = recorded in historic or folk practice · preclinical = lab or animal studies · clinical = human trials')}${c.medicinal.map(m => `<div class="item"><h3>${esc(m.use)}</h3>${pill(m.evidence, m.evidence === 'clinical' ? '' : m.evidence === 'preclinical' ? 'warn' : 'plain')}<p class="fine">${esc([m.system, m.part].filter(Boolean).join(' · '))}</p>${say2('Preparation', m.prep)}${m.notes ? `<p>${esc(m.notes)}</p>` : ''}${refLine(m)}</div>`).join('')}` : '')
      + card('History', h.overview ? `<p>${esc(h.overview)}</p>` : '') + card('Peoples and practices', (h.entries || []).map(e => `<div class="item"><h3>${esc(e.people)}</h3><p class="fine">${esc([e.region, e.era].filter(Boolean).join(' · '))}</p>${e.use ? `<p>${esc(e.use)}</p>` : ''}${say2('Preparation', e.prep)}${say2('Cultural role', e.culture)}${refLine(e) || (e.source ? note('Source: ' + e.source) : '')}</div>`).join(''))
      + card('Timeline', (h.timeline || []).length ? `<ul class="plain">${h.timeline.map(t => `<li><b>${esc(t.year)}</b> ${esc(t.event)}</li>`).join('')}</ul>` : '') + plantLore(p) + refCard(refs) + note(MED);
  }
  function plantLore(p) {
    if (!L) return ''; const has = x => (x.plants || []).includes(p.id), o = L.origins.filter(has), b = L.botanists.filter(has), rest = [...L.pollination.filter(has).map(x => ['pollination', x]), ...L.why.filter(has).map(x => ['why', x])];
    if (!o.length && !b.length && !rest.length) return '';
    return card('Lore', o.map(x => `<h3>Where it came from</h3><p><b>From:</b> ${esc(x.parents)} · ${esc(x.place)}</p><p>${esc(x.story)}</p>${refLine(x)}`).join('') + b.map(x => `<p><a href="#/lore/botanists/${x.id}"><b>${esc(x.name)}</b></a> (${esc(x.years)})<br>${esc(x.headline)}</p>`).join('') + (rest.length ? `<p>Also in the Lore tab: ${rest.map(([s, x]) => `<a href="#/lore/${s}/${x.id}">${esc(x.title)}</a>`).join(', ')}</p>` : ''));
  }
  function market(own, p) {
    const m = p.sections.market, hv = m.harvest || {}, d = m.demand || {}, pc = m.pricing || {}, rg = m.regulations || {};
    return card('Harvest', facts(['Best time', hv.bestTime], ['Tools', hv.tools]) + say2('Method', hv.method) + say2('After harvest', hv.post), { open: true })
      + card('Preserve', (m.preserve || []).map(x => `<div class="item"><h3>${esc(x.method)}</h3>${x.shelfLife ? pill(x.shelfLife) : ''}${x.steps ? `<p>${esc(x.steps)}</p>` : ''}${say2('Best for', x.bestFor)}${refLine(x)}</div>`).join(''))
      + card('Package for sale', (m.package || []).map(x => `<div class="item"><h3>${esc(x.format)}</h3>${say2('Materials', x.materials)}${say2('Label must show', x.label)}${say2('Shelf life', x.shelfLife)}</div>`).join('') + facts(['Retail', pc.retail], ['Wholesale', pc.wholesale], ['Farmers market', pc.farmersMarket]) + (pc.note ? `<p>${esc(pc.note)}</p>` : '') + note('Packaging ideas are BloomLore’s own, not market data.') + '<p class="box">Labeling tip: a food label can list history and ingredients freely, but a claim that it treats a disease can get the product reclassified as an unapproved drug. Put the medicinal write-up on your website or a separate info card.</p>')
      + card('Selling rules for your area', [rg.summary, rg.cottage].filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('') + refLine(rg) + ((rg.links || []).length ? `<ul class="refs">${rg.links.filter(l => /^https:/.test(l.url)).map(l => `<li><a href="${esc(l.url)}" rel="noopener">${esc(l.name)}</a></li>`).join('')}</ul>` : ''))
      + card('Who buys this', (d.cuisines || []).map(c => `<p><b>${esc(c.cuisine)}:</b> ${esc([c.dishes, c.why].filter(Boolean).join('. '))}</p>`).join('') + ((d.buyers || []).length ? say2('Other buyers', d.buyers.join(', ')) : '') + note('Dishes and buyers are BloomLore’s own ideas to get you started.'))
      + card('Find buyers on the map', `<p class="fine">Live searches in your maps app, with current listings, hours and phone numbers.</p>${field('Near', `<input id="near2" autocomplete="address-level2" placeholder="City, state" value="${esc((own && own.loc) || store.get('bl.place') || '')}">`, 'A city and state. Or pick a state:')}${field('State', sel('state', [['', 'Choose a state'], ...Object.entries(F.stateNames).filter((x, i, a) => a.findIndex(y => y[1] === x[1]) === i).map(([n, k]) => [k, n.replace(/\b\w/g, z => z.toUpperCase()).replace(/ Of /, ' of ')]).sort((a, b) => a[1].localeCompare(b[1]))], ''))}<div id="leads"></div><p><a href="https://www.usdalocalfoodportal.com/" rel="noopener">USDA Local Food Directories (markets, CSAs, food hubs)</a></p>`)
      + refCard(C.refsOf(m));
  }
  // Apple devices open Apple Maps, as the app does. Everything else opens Google Maps, which Android has.
  const APPLE = /iPhone|iPad|Macintosh/.test(navigator.userAgent), maps = q => APPLE ? 'https://maps.apple.com/?q=' + encodeURIComponent(q) : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  function wireMarket(own, p) {
    const near = $('#near2'), st = $('#state'), out = $('#leads'); if (!near) return;
    const draw = () => {
      const cities = C.cities(F, near.value), cs = (p.sections.market.demand || {}).cuisines || [], found = C.stateCode(F, near.value); if (found) st.value = found; else if (!near.value.trim()) st.value = '';
      out.innerHTML = cities.map((city, i) => `<details class="dayplan" ${i ? '' : 'open'}><summary><b>${esc(city)}</b><small>${i === 0 && near.value.includes(',') ? 'Your area' : i ? 'A larger city in your state' : ''}</small>${ic('right')}</summary><p class="pchips">${[...cs.map(c => [c.cuisine, c.search || (/restaurants$/i.test(c.cuisine) ? c.cuisine : c.cuisine + ' restaurants')]), ...['Farmers markets', 'Specialty grocers', 'Food co-ops', 'Produce distributors'].map(x => [x, x])].map(([l, q]) => `<a href="${maps(`${q} in ${city}`)}" rel="noopener">${esc(l)}<span class="vh"> in ${esc(city)}, on the map</span></a>`).join('')}</p></details>`).join('');
    };
    near.addEventListener('change', () => { if (near.value.trim()) store.set('bl.place', near.value.trim()); draw(); }); st.addEventListener('change', () => { if (st.value) { near.value = st.selectedOptions[0].textContent; draw(); } }); draw();
  }

  /* ---------- The plant gallery ---------- */
  let query = '', folds = store.json('bl.folds', []);
  const tile = p => `<li><a class="tile" href="#/plant/${p.id}">${thumb(p.id)}<b>${esc(p.common)}</b><i>${esc(p.scientific)}</i>${plants.some(x => x.g === p.id) ? `<small class="got">${ic('check')}In my garden</small>` : ''}</a></li>`;
  function plantsPage() {
    bar({ title: 'Plants', doc: 'Plant gallery · BloomLore' });
    app.innerHTML = `${big('Plants', '', 'chives')}<p class="lead">All ${G.plants.length} plants, each with a care plan, history and market guide.</p><div class="find" role="search">${ic('search')}<input id="q" type="search" autocomplete="off" aria-label="Search the plants" placeholder="Search the plants" value="${esc(query)}"></div><div id="shelves"></div>${COMPACT ? '' : moreRow()}`;
    const shelf = c => { const l = G.plants.filter(p => p.category === c); return strip(CATS[c], l.map(tile), { quiet: 'Slide sideways to see them all' }); }, box = $('#shelves'), draw = said => {
      if (query.trim()) { const hit = C.search(G.plants, query); box.innerHTML = `<h2 class="count">${hit.length ? many(hit.length, 'plant') : 'Nothing matches that name'}</h2>${hit.length ? listMore(hit.map(hitRow), 8, 'plants', 'lines') : `<p>“${esc(query)}” isn’t in the guide yet. You can <a href="#/add">add it to your garden</a> and keep its care log.</p>`}`; if (said) tell(hit.length ? many(hit.length, 'plant') + ' found' : 'Nothing matches that name'); return; }
      const all = Object.keys(CATS);
      box.innerHTML = `${allBtn}${all.map(c => { const list = G.plants.filter(p => p.category === c); return `<details class="card shelf" data-cat="${c}" ${folds.includes(c) ? 'open' : ''}><summary class="shot" style="--sh:${HUES[c]}">${sceneOf(CATPIC[c])}<span class="tx"><h2>${CATS[c]}</h2><small>${many(list.length, 'plant')}</small></span>${ic('right')}</summary><div class="in">${folds.includes(c) ? shelf(c) : ''}</div></details>`; }).join('')}`;
    };
    $('#q').addEventListener('input', e => { query = e.target.value; draw(true); syncAll(); slides(); });
    box.addEventListener('toggle', e => { const d = e.target, c = d.dataset.cat; if (!c) return; const g = $('.in', d); if (d.open && !g.children.length) { g.innerHTML = shelf(c); $$('.strip ul', g).forEach(ends); } folds = folds.filter(x => x !== c).concat(d.open ? c : []); store.set('bl.folds', JSON.stringify(folds)); }, true);
    draw();
  }

  /* ---------- Care log ---------- */
  const typeOptions = first => [...(first ? [['', first]] : []), ...Object.keys(C.TYPES).map(t => [t, C.label(t)])];
  const HINTS = { method: ['At the base', 'Drip', 'Watering can', 'Hose', 'Bottom watering'], conditions: ['Sunny', 'Partly cloudy', 'Cloudy', 'Rain', 'Windy'] };
  const logFields = t => C.TYPES[t][1].map(([k, l, kind]) => { const u = C.unit(kind, metric()), hint = HINTS[k] && t !== 'prune' && t !== 'pest'; return field(l + (u ? ` (${u})` : ''), kind === 'yes' ? `<select data-f="${k}"><option value="">Not set</option><option value="yes">Yes</option><option value="no">No</option></select>` : `<input data-f="${k}" autocomplete="off" maxlength="120" ${C.isNumber(kind) ? 'inputmode="decimal" data-novoice' : ''} ${hint ? `list="h-${k}"` : ''}>${hint ? `<datalist id="h-${k}">${HINTS[k].map(x => `<option value="${x}">`).join('')}</datalist>` : ''}`); }).join('');
  const entryForm = (own, type) => `<form id="ef" class="form" data-id="${own.id}">${field('Type', sel('et', typeOptions(), type))}${field('Date', `<input id="ed" type="date" max="${C.today()}" value="${C.today()}">`)}<div id="ff" class="form">${logFields(type)}</div>${field('Notes', '<textarea id="en" rows="2" maxlength="5000"></textarea>')}<p id="ee" class="err" role="alert"></p><button class="primary wide">Add entry</button>${leftLine('log', FREE.logs, 'care logs')}</form>`;
  function wireEntry(after) {
    const f = $('#ef'); if (!f) return; const t = $('#et'); t.addEventListener('change', () => { $('#ff').innerHTML = logFields(t.value); });
    f.addEventListener('submit', e => {
      e.preventDefault(); const v = {}, err = $('#ee'), type = t.value, d = $('#ed').value; err.textContent = '';
      for (const i of $$('[data-f]', f)) { const raw = i.value.trim(); if (!raw) continue; const kind = C.TYPES[type][1].find(x => x[0] === i.dataset.f)[2]; if (C.isNumber(kind)) { const n = C.num(raw); if (n === null) { err.textContent = `${i.closest('.lab').querySelector('span').textContent} needs a number, such as 7.5.`; i.focus(); return; } v[i.dataset.f] = String(n); } else v[i.dataset.f] = raw; }
      if (!C.isDay(d) || d > C.today()) { err.textContent = 'Choose today or an earlier date.'; $('#ed').focus(); return; }
      const n = $('#en').value.trim(); if (!Object.keys(v).length && !n && type !== 'water') { err.textContent = 'Enter a reading or a note first.'; return; }
      if (!mayLog()) return; if (addLog({ d, p: f.dataset.id, t: type, v, n })) { say(`${C.label(type)} logged`); after(); }
    });
  }
  const addLog = l => { const c = C.cleanLog(Object.assign({ i: C.uid('l'), u: metric() ? 'm' : '' }, l)); return !!c && change(() => logs.push(c)); };
  function logFor(own, type) {
    bar({ title: 'Log care', back: '#/mine/' + own.id + '/log', doc: `Log care for ${own.name} · BloomLore` });
    app.innerHTML = `${big('Log care')}<p class="lead">For ${esc(own.name)}</p><section class="plain">${entryForm(own, C.TYPES[type] ? type : 'water')}</section>`; wireEntry(() => swap('#/mine/' + own.id + '/log'));
  }
  const entryRow = (l, who) => `<li class="entry">${ic(l.t)}<div class="tx"><b>${esc(C.label(l.t))}${who ? ` · ${esc((mine(l.p) || {}).name || 'Plant removed')}` : ''}</b><time datetime="${l.d}">${esc(C.long(l.d))}</time>${l.v ? `<p>${esc(C.values(l, metric()))}</p>` : ''}${l.n ? `<p>${esc(l.n)}</p>` : ''}${l.s ? `<small>${esc(l.s)}</small>` : ''}</div><button type="button" class="round" data-del="${l.i}" aria-label="Delete ${esc(C.label(l.t))}, ${esc(C.short(l.d))}">${ic('cross')}</button></li>`;
  // A month of daily totals as bars, with the same numbers in words.
  function bars(title, days, kind, unit) {
    const keys = Object.keys(days).sort(); if (!keys.length) return `<div class="mini"><h3>${esc(title)}</h3><p class="fine">Nothing logged yet</p></div>`;
    const top = Math.max(...Object.values(days)) || 1, at = Array.from({ length: 31 }, (x, i) => C.add(C.today(), i - 30)), best = keys.reduce((a, k) => days[k] > days[a] ? k : a), sum = keys.reduce((a, k) => a + days[k], 0), r = n => String(Math.round(n * 10) / 10);
    return `<figure class="mini"><h3>${esc(title)}</h3><svg viewBox="0 0 310 80" preserveAspectRatio="none" aria-hidden="true" class="k-${kind}">${at.map((d, i) => days[d] > 0 ? `<rect x="${i * 10 + 1}" y="${(80 - days[d] / top * 76).toFixed(1)}" width="8" height="${(days[d] / top * 76).toFixed(1)}" rx="1.500"/>` : '').join('')}</svg><figcaption>${r(sum)} ${esc(unit)} over ${many(keys.length, 'day')}. Most: ${r(days[best])} on ${esc(C.short(best))}.</figcaption></figure>`;
  }
  let only = '';
  const pastList = (list, who, id) => { const show = list.filter(l => !only || l.t === only); return `${field('Show', sel(id, typeOptions('All types'), only))}<div id="hist">${show.length ? listMore(show.map(l => entryRow(l, who)), 8, 'entries', 'entries') : `<p class="fine">There aren’t any entries ${only ? 'of this kind ' : ''}yet.</p>`}</div>`; };
  function plantLog(own) {
    const l = logs.filter(x => x.p === own.id), m = metric();
    return card('Add a log entry', entryForm(own, 'water'), { open: true }) + card('Last 30 days', bars('Direct sun', C.daily(l, 'sun', m), 'sun', 'hours') + bars('Water given', C.daily(l, 'water', m), 'water', C.unit('volume', m)) + bars('Rain', C.daily(l, 'rain', m), 'rain', C.unit('rain', m))) + card('History', pastList(l, false, 'hf'), { say: many(l.length, 'entry', 'entries'), id: 'histcard' })
      + card('Import data', `<p>Bring in readings from a soil probe, weather station or your own program as a CSV or JSON file. Columns like date, sun, rain, water, ph, moisture, n, p and k are recognized.</p>${field('Source name', '<input id="is" maxlength="100" autocomplete="off" placeholder="Backyard soil probe">')}<label class="soft filebtn">${ic('list')}<span>Choose a file</span><input type="file" id="if" accept=".csv,.json,.txt,text/csv,application/json,text/plain" class="vh"></label><p id="im" role="status"></p><p class="fine">The numbers are read in the units you chose in Settings. <a href="sample-log.csv" download>Get a sample file</a></p>`);
  }
  function wireLog(own) {
    wireEntry(() => { route(true); const s = $('#et'); if (s) s.focus(); });
    const w = () => { const s = $('#hf'); s.addEventListener('change', () => { only = s.value; $('#histcard .in').innerHTML = pastList(logs.filter(x => x.p === own.id), false, 'hf'); w(); $('#hf').focus(); }); }; w();
    $('#if').addEventListener('change', async e => {
      const f = e.target.files[0], out = $('#im'); if (!f) return; let all = []; try { all = C.importRows(await f.text()); } catch (x) { } e.target.value = '';
      if (!all.length) { out.textContent = 'That file doesn’t have any rows with a date.'; return; }
      const rows = plus.limited() ? all.slice(0, FREE.rows) : all, src = 'import: ' + ($('#is').value.trim() || f.name.replace(/\.\w+$/, ''));
      if (!change(() => rows.forEach(r => logs.push(C.cleanLog(Object.assign({ i: C.uid('l'), p: own.id, s: src, u: metric() ? 'm' : '' }, r)))))) return;
      const msg = rows.length < all.length ? `Imported the first ${rows.length} of ${all.length} entries. BloomLore Plus brings in whole files.` : `Imported ${many(rows.length, 'entry', 'entries')}.`; route(true); $('#histcard').open = true; say(msg);
    });
  }
  function logPage() {
    bar({ title: 'Log', doc: 'Garden log · BloomLore' }); const t = C.today(), week = logs.filter(l => l.d > C.add(t, -7)), from = C.add(t, -13), recent = logs.filter(l => l.d >= from && l.d <= t);
    const days = Array.from({ length: 14 }, (x, i) => C.add(from, i)), n = days.map(d => recent.filter(l => l.d === d).length), top = Math.max(...n, 1), kinds = {}; recent.forEach(l => { kinds[l.t] = (kinds[l.t] || 0) + 1; });
    const facts3 = `<dl class="nums"><div><dt>This week</dt><dd>${week.length}</dd></div><div><dt>Waterings this week</dt><dd>${week.filter(l => l.t === 'water').length}</dd></div><div><dt>Harvests</dt><dd>${logs.filter(l => l.t === 'harvest').length}</dd></div></dl>`;
    const chart = recent.length ? `<figure class="mini"><svg viewBox="0 0 280 80" preserveAspectRatio="none" aria-hidden="true">${n.map((x, i) => x ? `<rect x="${i * 20 + 2}" y="${80 - x / top * 76}" width="16" height="${x / top * 76}" rx="2"/>` : '').join('')}</svg><div class="ends" aria-hidden="true"><span>${esc(C.short(from))}</span><span>Today</span></div><figcaption>${many(recent.length, 'entry', 'entries')}: ${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${C.label(k)} ${v}`).join(' · ')}</figcaption></figure>` : '<p class="fine">Your activity chart fills in as you log.</p>';
    app.innerHTML = `${big('Log', '', 'cucumber')}<p class="lead">Every watering, sunny hour, rain, soil test and harvest, all in one place.</p>${facts3}<div class="cols"><div><section class="part"><h2>Add an entry</h2>${plants.length ? listMore(plants.slice().sort((a, b) => b.at - a.at).map(p => `<li><a class="row" href="#/log/${p.id}"><span class="mug">${face(p)}</span><span class="tx"><b>${esc(p.name)}</b></span>${ic('plus')}</a></li>`), 6, 'plants', 'lines') : '<p>Add a plant first, then log its care here. <a href="#/add">Add a plant</a></p>'}${leftLine('log', FREE.logs, 'care logs')}</section></div><div>${card('Last 14 days', chart, { open: true })}${card('History', pastList(logs, true, 'hf2'), { say: many(logs.length, 'entry', 'entries'), id: 'allhist' })}${logs.length ? `<button type="button" class="soft wide" data-csv>${ic('list')}Save the log as a CSV file</button>` : ''}</div></div>`;
    const w = () => { const s = $('#hf2'); s.addEventListener('change', () => { only = s.value; $('#allhist .in').innerHTML = pastList(logs, true, 'hf2'); w(); $('#hf2').focus(); }); }; w();
  }
  // Text that starts with = + - @ would run as a formula in a spreadsheet, so it gets a quote in front.
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v) && C.num(v) === null) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  function csvOut() { const ks = [...new Set(logs.flatMap(l => Object.keys(l.v || {})))], m = metric(); download('bloomlore-log.csv', 'text/csv', [['date', 'plant', 'type', ...ks, 'notes', 'source'], ...logs.map(l => [l.d, (mine(l.p) || {}).name || l.p, l.t, ...ks.map(k => { const n = C.reading(l, k, m); return n === null ? (l.v || {})[k] : Math.round(n * 100) / 100; }), l.n, l.s])].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n'); }
  function download(name, type, body) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([body], { type })); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); say(`${name} saved to your downloads`); }

  /* ---------- Health check ---------- */
  const SIGNS = [['Leaf color', ['yellow_lower', 'yellow_veins', 'crispy_edges', 'mosaic', 'purple_tint']], ['Spots, powder and mold', ['white_powder', 'gray_fuzz', 'gray_mold', 'ring_spots', 'leaf_spots', 'rust_bumps', 'fruit_end']], ['Wilting and stems', ['wilt_dry', 'wilt_wet', 'black_stem', 'split_stem']], ['Insects and holes', ['holes', 'sticky_bugs', 'speckles_webs', 'pests']], ['Shape and growth', ['leggy', 'bolting', 'droop_new']]];
  const signGroups = () => {
    const left = F.symptoms.filter(s => !SIGNS.some(g => g[1].includes(s.id))).map(s => s.id), box = id => { const s = F.symptoms.find(x => x.id === id); return id === 'pests' ? check('id="pests"', 'Insects or eggs on the plant') : s ? check(`value="${esc(id)}"`, s.question) : ''; };
    return [...SIGNS, ...(left.length ? [['Other signs', left]] : [])].map(([t, ids]) => card(t, ids.map(box).join(''), { cls: 'signs', say: many(ids.length, 'sign') })).join('');
  };
  function healthPage(id) {
    const own = mine(id), g = own ? byId(own.g) : byId(id), nm = own ? own.name : g ? g.common : '';
    bar({ title: 'Health check', back: own ? '#/mine/' + own.id : g ? '#/plant/' + g.id : '#/garden', doc: `Health check${nm ? ' for ' + nm : ''} · BloomLore` });
    app.innerHTML = `${big('Health check', '', 'nasturtium')}${nm ? `<p class="lead">For ${esc(nm)}</p>` : ''}${!own && plants.length ? field('Which plant?', sel('hp', [['', g ? g.common : 'Any plant (not saved)'], ...plants.map(p => [p.id, p.name])], '')) : ''}<p>Look at the whole plant, both sides of a few leaves, the stem at the soil, and feel the soil an inch down. Open a group and tick everything you see.</p>
      <form id="hc" class="cols"><fieldset class="checks"><legend>What do you see?</legend>${allBtn}<div class="cards">${signGroups()}</div></fieldset><div>${field('Anything else?', '<textarea id="hn" rows="2" maxlength="2000"></textarea>')}<div id="score" class="scored"></div><button class="primary wide">${own ? 'Save this health check' : 'See likely causes and fixes'}</button>${leftLine('check', FREE.checks, 'health checks')}</div></form><div id="found" class="cards"></div>`;
    const input = () => ({ signs: $$('#hc input[value]:checked').map(i => i.value), pests: $('#pests').checked, note: $('#hn').value.trim() });
    const draw = () => { const h = C.health(F.symptoms, input()); $('#score').innerHTML = `${ring(h.score)}<div>${pill(h.grade, h.score >= 75 ? '' : h.score >= 60 ? 'warn' : 'bad')}<p>${esc(h.summary)}</p></div>`; return h; }; draw();
    $('#hc').addEventListener('change', e => { if (e.target.type === 'checkbox') { const h = draw(), g = e.target.closest('.signs'), n = $$('input:checked', g).length; $('summary small', g).textContent = n ? `${n} ticked` : many($$('input', g).length, 'sign'); tell(`Score ${h.score}, ${h.grade}`); $('#found').innerHTML = ''; } });
    if ($('#hp')) $('#hp').addEventListener('change', e => { if (e.target.value) swap('#/health/' + e.target.value); });
    $('#hc').addEventListener('submit', e => {
      e.preventDefault(); if (!mayCheck()) return; const c = input(), h = C.health(F.symptoms, c), d = C.today();
      if (own) { if (change(() => { const p = mine(own.id); if (!p) return; p.check = Object.assign({ d, score: h.score }, c); p.done = []; p.past.push({ d, s: h.score }); logs.push(C.cleanLog({ i: C.uid('l'), d, p: own.id, t: 'observation', n: `Health check: ${h.grade} ${h.score}/100`, s: 'health check' })); })) { say(`Health check saved. ${h.grade}, ${h.score} of 100.`); swap('#/mine/' + own.id); } return; }
      $('#found').innerHTML = card('What to do now', h.urgent.length ? howList(h.urgent, nm) : '<p>Nothing urgent.</p>', { open: true }) + card('Why the leaves look this way', dxList(h.dx, nm)) + refCard(C.refsOf(h.dx)); const t = $('#found summary'); t.focus(); t.scrollIntoView({ block: 'center' });
    });
  }

  /* ---------- Full report ---------- */
  const linkify = s => esc(s).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" rel="noopener">${u}</a>`);
  function reportPage(own) {
    const g = full1(own.g), body = C.report(own, g, logs, F, metric()), parts = body.split('\n\n'), top = parts.shift().split('\n');
    bar({ title: 'Full report', back: '#/mine/' + own.id, doc: `Full report for ${own.name} · BloomLore` });
    app.innerHTML = `${big('Full report')}<div class="btns noprint"><button type="button" class="primary" id="rs">${navigator.share ? 'Share' : 'Copy the text'}</button><button type="button" class="soft" id="rp">Print or save as PDF</button><button type="button" class="soft" id="rt">Save as a text file</button></div><section class="plain report">${top.map((x, i) => i === 1 ? `<h2 class="ser">${esc(x)}</h2>` : `<p>${esc(x)}</p>`).join('')}</section>${allBtn}<div class="cards report">${parts.map((p, i) => { const l = p.split('\n'); if (l.length < 2) return `<p>${esc(p)}</p>`; const t = l.shift(), small = l.map(x => x.startsWith('• ') ? `<li>${linkify(x.slice(2))}</li>` : `<p>${linkify(x)}</p>`).join('').replace(/(<li>.*?<\/li>)(?=<p>|$)/g, '$1').replace(/((?:<li>.*?<\/li>)+)/g, '<ul>$1</ul>'); return card(t[0] + t.slice(1).toLowerCase(), small, { open: !i }); }).join('')}</div>`;
    const file = `${own.name.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}-report.txt`;
    $('#rs').onclick = () => share(`${own.name} report`, body); $('#rt').onclick = () => download(file, 'text/plain', body); $('#rp').onclick = () => window.print();
  }
  addEventListener('beforeprint', () => $$('.report details').forEach(d => { d.dataset.was = d.open ? '1' : ''; d.open = true; }));
  addEventListener('afterprint', () => $$('.report details').forEach(d => { d.open = !!d.dataset.was; }));
  async function share(title, words) {
    if (navigator.share) { try { await navigator.share({ title, text: words }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(words); say('Copied. Paste it anywhere.'); } catch (e) { say('This browser couldn’t copy it. Use the text file instead.'); }
  }

  /* ---------- Lore ---------- */
  const LORE = [['botanists', 'Botanists', 'Famous botanists', 'The people who named, studied and bred the plants we grow.'], ['pollination', 'Pollination', 'Cross-pollination', 'How flowers make seeds, and how crosses make new plants.'], ['origins', 'Origins', 'Where our food came from', 'Ancient foods and the wild plants they came from, like the lemon and the lime.'], ['why', 'Why', 'Why people changed plants', 'Survival, culture, faith, medicine, money and law.']];
  const LOREPIC = { botanists: 'passionflower', pollination: 'zucchini', origins: 'potato', why: 'peach' };
  function lorePage(sec, id) {
    const cur = LORE.find(x => x[0] === sec); bar({ title: 'Lore', doc: `${cur ? cur[2] : 'Lore'} · BloomLore` });
    const body = {
      botanists: b => `<p class="fine">${esc(b.years)} · ${esc(b.place)}</p><p class="hl">${esc(b.headline)}</p><p>${esc(b.story)}</p><p>${esc(b.legacy)}</p>${chips(b.plants)}<p class="fine">Known for: ${esc(b.source)}</p>`,
      pollination: x => x.paragraphs.map(t => `<p>${esc(t)}</p>`).join('') + chips(x.plants),
      origins: o => `<p class="fine">${esc([o.place, o.when].filter(Boolean).join(' · '))}</p><p><b>From:</b> ${esc(o.parents)}</p><p>${esc(o.story)}</p>${chips(o.plants)}`,
      why: w => `<p>${esc(w.body)}</p>${ul(w.examples)}${chips(w.plants)}`
    };
    // Four topics, all closed at first. Each opens to its own list, and each person or story in it opens and closes too.
    const topic = ([k, name, title, about]) => {
      const all = L[k], shown = plus.limited() ? all.filter((x, i) => i < FREE.stories || x.id === id) : all, mineTo = cur && cur[0] === k, first = Math.max(6, mineTo ? shown.findIndex(x => x.id === id) + 1 : 0);
      const items = shown.map(x => card(x.name || x.title, body[k](x) + refLine(x), { id: 's-' + x.id, open: mineTo && x.id === id, say: x.years || '', data: k === 'botanists' ? `data-who="${x.id}"` : '' }));
      return card(title, `<p class="lead">${about}</p><div class="cards">${cutTo(items, first)}</div>${more(items, first, k === 'botanists' ? 'botanists' : 'stories')}${shown.length < all.length ? `<p class="box">${all.length - shown.length} more ${k === 'botanists' ? 'botanists' : 'stories'} in this section with BloomLore Plus. Lore of the day stays free and changes every morning. <button type="button" class="link" data-plus>See BloomLore Plus</button></p>` : ''}`, { id: 't-' + k, open: mineTo, say: many(all.length, k === 'botanists' ? 'person' : 'story', k === 'botanists' ? 'people' : 'stories'), pic: sceneOf(LOREPIC[k]), hue: SCENES[LOREPIC[k]] });
    };
    app.innerHTML = `${big('Lore', '', 'lavender')}<p class="lead">The people who named our plants, and the stories behind what we grow.</p>${allBtn}<div class="cards">${LORE.map(topic).join('')}</div><p class="fine">${esc(L.intro)}</p>`;
    const at = cur && document.getElementById(id ? 's-' + id : 't-' + cur[0]); if (at) requestAnimationFrame(() => { at.scrollIntoView({ block: 'start' }); window.scrollBy(0, -head.offsetHeight - 8); });
    if (id && cur && cur[0] === 'botanists') saw('botanists', id);
  }
  const seenOf = k => store.json('bl.seen.' + k, []);
  function saw(k, id) { const s = seenOf(k); if (Array.isArray(s) && !s.includes(id)) { s.push(id); store.set('bl.seen.' + k, JSON.stringify(s)); } }

  /* ---------- Mimi vs. the Garden ---------- */
  function riddlePage() {
    const no = C.riddleNo(), p = C.riddlePlant(G.plants, no), key = 'bl.riddle.' + no, g = store.json(key, []), clues = C.clues(p), won = g.includes(p.id), over = won || g.length >= 5, n = over ? 5 : g.length + 1, last = g[g.length - 1];
    names(); bar({ title: `Mimi vs. the Garden #${no}`, back: '#/garden' });
    app.innerHTML = `${big(`Mimi vs. the Garden #${no}`, '', 'dandelion')}<p class="lead">Mimi is stumped. Help her name today’s plant. Every miss gives you a new clue.</p><p class="tries"><span aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i class="${i < g.length ? (g[i] === p.id ? 'yes' : 'miss') : ''}"></i>`).join('')}</span>${won ? `Solved in ${g.length} of 5 tries` : `${g.length} of 5 tries used`}</p><ol class="clues">${clues.slice(0, n).map(c => `<li>${esc(c)}</li>`).join('')}</ol>${n === 5 ? `<div class="mystery ${over ? '' : 'dim'}">${thumb(p.id, over ? p.common : 'The mystery plant, blurred')}</div>` : ''}
      ${over ? `<section class="plain"><h2>${won ? 'You got it!' : 'Mimi says: it was…'}</h2><p><a href="#/plant/${p.id}"><b class="ser">${esc(p.common)}</b></a><br><i>${esc(p.scientific)}</i></p><button type="button" class="primary" id="shr">Share your result</button><p class="fine">A new plant tomorrow.</p></section>` : `<form id="guess" class="form plain">${last ? `<p class="hl">${last === '-' ? 'Here’s another clue.' : `Not ${esc((byId(last) || {}).common)}. Here’s another clue.`}</p>` : ''}${field('Your guess', '<input id="gi" list="names" autocomplete="off" autocapitalize="none" placeholder="Type a plant name">')}<p id="ge" class="err" role="alert"></p><div class="btns"><button class="primary">Guess</button><button type="button" class="soft" id="skip">Skip, give me a clue</button></div></form>`}`;
    const put = v => { g.push(v); store.set(key, JSON.stringify(g)); riddlePage(); tell(v === p.id ? `You got it! ${p.common}.` : g.length >= 5 ? `Mimi says: it was ${p.common}.` : `New clue: ${clues[g.length]}`); const f = $('#gi') || $('h1'); f.focus({ preventScroll: true }); };
    if (over) { $('#shr').onclick = () => share('Mimi vs. the Garden', `Mimi vs. the Garden #${no}: ${won ? `solved in ${g.length} of 5 tries` : 'not solved today'}.\nPlay free in BloomLore · brunchlore.com/bloomlore`); return; }
    $('#guess').onsubmit = e => { e.preventDefault(); const t = $('#gi').value, f = C.match(G.plants, t); if (!f) $('#ge').textContent = t.trim() ? 'That plant isn’t in the guide. Pick one from the list.' : 'Type a plant name first.'; else if (g.includes(f.id)) $('#ge').textContent = `You already tried ${f.common}.`; else put(f.id); }; $('#skip').onclick = () => put('-');
  }

  /* ---------- Kids corner ---------- */
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const kidName = p => p.common.split(' (')[0], pool = () => G.plants.filter(p => /^(fruit|vegetable|flower|herb)$/.test(p.category));
  const GAMES = [['match', 'tulip', 'Plant Match', 'Flip the cards and find the pairs.'], ['name', 'zucchini', 'Name That Plant', 'Look at the picture and pick its name.'], ['sort', 'tomatillo', 'Which Basket?', 'Is it a fruit, a vegetable, a flower or an herb?']];
  const BINS = [['fruit', 'Fruit', 'peach'], ['vegetable', 'Vegetable', 'carrot'], ['flower', 'Flower', 'tulip'], ['herb', 'Herb', 'chives']];
  const win = (t, d) => `<section class="win"><p class="trio" aria-hidden="true">${crop('cosmos')}${crop('sunflower')}${crop('zinnia')}</p><h2 tabindex="-1">${t}</h2><p>${d}</p><button type="button" class="primary" data-again>Play again</button></section>`;
  function kidsPage(which) {
    const game = GAMES.find(x => x[0] === which); bar({ title: game ? game[2] : 'Kids corner', back: game ? '#/kids' : '#/garden' });
    if (!game) { app.innerHTML = `${big('Kids corner', '', 'carrot')}${strip('Pick a game', GAMES.map(([k, e, t, s]) => li1(row('#/kids/' + k, e, t, s))))}`; return; }
    ({ match: matchGame, name: () => quiz('name'), sort: () => quiz('sort') })[which]();
  }
  function matchGame(pairs) {
    pairs = pairs || 4; const p = mix(pool()).slice(0, pairs), t = mix([...p, ...p]).map(x => ({ p: x, up: false, done: false })); let turns = 0;
    const show = c => c.up || c.done, name = (c, i) => `Card ${i + 1}: ${c.done ? kidName(c.p) + ', matched' : c.up ? kidName(c.p) : 'face down'}`, face2 = c => show(c) ? `${thumb(c.p.id).replace('loading="lazy" ', '')}<span>${esc(kidName(c.p))}</span>${c.done ? ic('check') : ''}` : sceneOf('lavender', true);
    app.innerHTML = `${big('Plant Match')}<div class="seg three" role="group" aria-label="Level">${[[4, 'Easy'], [6, 'Medium'], [8, 'Hard']].map(([n, l]) => `<button type="button" data-level="${n}" aria-pressed="${n === pairs}">${l}</button>`).join('')}</div><p id="turns">Turns: 0</p><div id="won"></div><div class="mem">${t.map((c, i) => `<button type="button" data-i="${i}" aria-label="${name(c, i)}">${face2(c)}</button>`).join('')}</div>`;
    const paint = i => { const b = $(`[data-i="${i}"]`); b.innerHTML = face2(t[i]); b.setAttribute('aria-label', name(t[i], i)); b.className = t[i].done ? 'done' : show(t[i]) ? 'up' : ''; };
    $('.mem').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, open = t.map((c, k) => c.up && !c.done ? k : -1).filter(k => k >= 0); if (t[i].done) return;
      if (open.length === 2) open.forEach(k => { t[k].up = false; paint(k); }); else if (t[i].up) return; // two cards stay up until the next tap, so there is time to look
      t[i].up = true; paint(i); const now = t.map((c, k) => c.up && !c.done ? k : -1).filter(k => k >= 0), nm = kidName(t[i].p); if (now.length < 2) { tell(nm); return; }
      turns++; $('#turns').textContent = 'Turns: ' + turns; if (t[now[0]].p !== t[now[1]].p) { tell(`${nm}. Not a pair.`); return; } now.forEach(k => { t[k].done = true; paint(k); }); tell(`${nm}. A pair!`);
      if (t.every(c => c.done)) { $('#won').innerHTML = win('You found them all!', `${pairs} pairs in ${turns} turns`); $('#won h2').focus(); $('[data-again]').onclick = () => { matchGame(pairs); $('h1').focus(); }; }
    });
    $$('[data-level]').forEach(b => { b.onclick = () => { matchGame(+b.dataset.level); $(`[data-level="${b.dataset.level}"]`).focus(); }; });
  }
  function quiz(kind) {
    const list = mix(pool()).slice(0, 10); let i = 0, score = 0;
    const ask = first => {
      const title = GAMES.find(x => x[0] === kind)[2]; if (i >= 10) { app.innerHTML = big(title) + win(kind === 'name' ? score >= 8 ? 'Plant expert!' : score >= 5 ? 'Great job!' : 'Nice try!' : score >= 8 ? 'Super sorter!' : 'Well done!', kind === 'name' ? `You got ${score} of 10 right` : `You sorted ${score} of 10 right`); $('.win h2').focus(); $('[data-again]').onclick = () => { quiz(kind); $('h1').focus(); }; return; }
      const p = list[i], c = C.clues(p), opts = kind === 'name' ? mix([p, ...mix(pool().filter(x => x !== p)).slice(0, 2)]).map(x => [x.id, kidName(x), '']) : BINS, right = kind === 'name' ? p.id : p.category;
      app.innerHTML = `${big(title)}<p id="turns">${kind === 'name' ? 'Picture' : 'Plant'} ${i + 1} of 10 · ${score} right</p><div class="play"><div class="mystery">${thumb(p.id, kind === 'name' ? `Mystery plant. ${c[0]} ${c[1]} ${c[3]}` : '').replace('loading="lazy" ', '')}</div><div><h2 tabindex="-1">${kind === 'name' ? 'What plant is this?' : esc(kidName(p))}</h2>${kind === 'sort' ? '<p>Which basket does it go in?</p>' : ''}<div class="opts ${kind}">${opts.map(([v, l, e]) => `<button type="button" data-v="${v}">${e ? crop(e) : ''}<span>${esc(l)}</span></button>`).join('')}</div><div id="res"></div></div></div>`;
      if (!first) $('.play h2').focus();
      $('.opts').addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || $('#nx')) return; const ok = b.dataset.v === right, bin = BINS.find(x => x[0] === p.category), nm = kidName(p); if (ok) score++;
        $$('.opts button').forEach(x => { const r = x.dataset.v === right; x.className = r ? 'right' : x === b ? 'wrong' : 'off'; x.setAttribute('aria-disabled', 'true'); if (r || x === b) x.insertAdjacentHTML('beforeend', ic(r ? 'check' : 'cross') + `<span class="vh">${r ? 'Right answer' : 'Your answer'}</span>`); });
        const msg = kind === 'name' ? ok ? `Yes! That’s ${nm}.` : `Almost! It’s ${nm}.` : ok ? `Yes! ${nm} goes with the ${bin[1].toLowerCase()}s.` : `Good guess! ${nm} is ${bin[0] === 'herb' ? 'an' : 'a'} ${bin[1].toLowerCase()}.`;
        $('#res').innerHTML = `<p><b>${esc(msg)}</b></p><button type="button" class="primary" id="nx">Next</button>`; tell(msg); $('#nx').onclick = () => { i++; ask(); }; $('#nx').focus();
      });
    }; ask(true);
  }

  /* ---------- Ask ---------- */
  let finder = null, asked2 = '';
  function askPage() {
    bar({ title: 'Ask BloomLore', back: '#/garden' });
    app.innerHTML = `${big('Ask BloomLore', '', 'passionflower')}<p class="lead">Ask how to grow a plant, or describe what looks wrong with one.</p><form id="af" class="form plain" role="search">${field('Your question', `<textarea id="aq" rows="2" maxlength="400" enterkeyhint="search">${esc(asked2)}</textarea>`)}<button class="primary">Ask</button><p class="pchips">${['Lower leaves are turning yellow', 'How often do I water basil?', 'What grows well with tomatoes?'].map(x => `<button type="button" data-q="${x}">${x}</button>`).join('')}</p><p class="fine">Answers are notes from BloomLore’s own guide, found on this device. Your question isn’t sent anywhere.</p></form><div id="ans" class="cards"></div>`;
    const go = said => {
      asked2 = $('#aq').value.trim(); const out = $('#ans'); if (!asked2) { out.innerHTML = ''; return; } finder = finder || C.finder(C.notes(F, L)); const tip = C.askTip(asked2), found = tip && tip.urgent ? [] : finder(asked2);
      out.innerHTML = `${tip ? `<p class="box warn" ${tip.urgent ? 'role="alert"' : ''}>${esc(tip.text)}${tip.urgent ? ' <a href="tel:988">Call 988</a> <a href="sms:988">Text 988</a>' : ''}</p>` : ''}${found.length ? found.map((n, i) => card(n.title, `<p>${esc(n.text)}</p>${refLine(n)}<p><a href="${n.link}">Open this in BloomLore</a></p><p class="fine">${esc(n.source)}</p>`, { open: !i })).join('') : tip && tip.urgent ? '' : '<p>BloomLore’s notes don’t cover that. Try the plant’s name with a word like water, light, harvest or pests.</p>'}`;
      if (said) tell(found.length ? many(found.length, 'note') + ' found' : 'BloomLore’s notes don’t cover that');
    };
    $('#af').addEventListener('submit', e => { e.preventDefault(); go(true); }); $('#aq').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(true); } });
    $('#af').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) { $('#aq').value = b.dataset.q; go(true); } }); go();
  }

  /* ---------- Settings, sources, install, credits ---------- */
  const PALS = [['moss', 'Peony & Fern', 'Follows your device’s light or dark setting.'], ['glass', 'Fig & Lime', 'Follows your device’s light or dark setting.'], ['night', 'Night Garden', 'Always dark.']];
  const paintBar = () => { const m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim(); };
  function settingsPage(open) {
    bar({ title: 'Settings', back: '#/garden' }); const pal = store.get('bl.palette') || 'moss', b = C.badges(plants, logs, { gallery: seenOf('gallery'), botanists: seenOf('botanists'), tried: store.get('bl.tried') }), got = b.list.filter(x => x[3]).length, on = plus.active();
    app.innerHTML = `${big('Settings', '', 'spiderplant')}${allBtn}<div class="cards">${card('Your garden', `${field('Units', sel('su', [['us', 'US (oz, in, °F)'], ['metric', 'Metric (ml, mm, °C)']], metric() ? 'metric' : 'us'))}${field('Default location (city, state, country)', `<input id="sp" autocomplete="address-level2" maxlength="200" value="${esc(store.get('bl.place') || '')}">`, 'New plants start with it. It stays in this browser.')}`, {})}
      ${card('Look', `<fieldset class="checks"><legend class="vh">Colors</legend>${PALS.map(([k, t, s]) => `<label class="check"><input type="radio" name="pal" value="${k}" ${k === pal ? 'checked' : ''}><span><b>${t}</b><small>${s}</small></span></label>`).join('')}</fieldset>`)}
      ${card('Reminders', plants.length ? `<p>A web page can’t remind you while it is closed, but your calendar can. Save your watering and harvest days as a calendar file, open it, and your phone reminds you at 8 in the morning.</p><button type="button" class="primary" data-ics>Save the calendar file</button><p class="fine">It covers the next 90 days. Make a new one when your plants change.</p>` : '<p>Add a plant first. Then you can save its watering and harvest days to your phone’s calendar.</p>')}
      ${card('Backup', `<p>Your garden lives in this browser only. Clearing the browser’s data erases it, so keep a copy. The file holds your plants, log and photos.</p><div class="btns"><button type="button" class="primary" data-backup>Save a backup</button><label class="soft filebtn"><span>Restore a backup</span><input type="file" id="rb" accept=".json,application/json" class="vh"></label></div><p class="fine">Restoring adds what is missing. It never removes or replaces anything.</p>`, { open: open === 'backup', id: 'backup' })}
      ${card('BloomLore Plus', on ? `<p><b>BloomLore Plus is active.</b> Thank you!</p><p><a href="${esc((window.LorePlus || {}).manage || '/plus/')}" rel="noopener">Manage your plan</a></p>` : `<p>Free: ${FREE.garden} plants in your garden, ${FREE.logs} care logs and ${FREE.checks} health checks a day, ${FREE.rows} rows from each imported file, and ${FREE.stories} stories in each Lore section. Plus lifts every limit.</p><button type="button" class="primary" data-plus>See the plans</button><p class="fine">Plans bought on this website and plans bought in the App Store are separate.</p>`)}
      ${card('Garden badges', `<p>Longest watering streak: ${many(b.streak, 'day')}. Harvests: ${b.harvests}.</p><ul class="badges">${b.list.map(x => `<li class="${x[3] ? 'got' : ''}">${ic(x[3] ? 'check' : 'leaf')}<span class="tx"><b>${x[1]}</b><small>${x[2]}${x[3] ? ' · Earned' : ''}</small></span></li>`).join('')}</ul>`, { say: `${got} of ${b.list.length}` })}</div>
      <div class="lines part">${row('#walkthrough', 'leaf', 'Take the Walkthrough', 'What BloomLore does, one step at a time.')}${row('#/install', 'phone', 'Put BloomLore on your phone', 'It opens like an app and works offline.')}${row('#/sources', 'book', 'Crossroads · Sources', 'Where this knowledge comes from.')}${row('#/credits', 'camera', 'Photo credits', 'Every photographer.')}${row('privacy/', 'gear', 'Privacy', 'What you save stays in this browser.')}${row('support/', 'chat', 'Support', 'Help and contact.')}</div>`;
    $('#su').onchange = e => { store.set('bl.units', e.target.value); tell('Units changed'); }; $('#sp').onchange = e => { store.set('bl.place', e.target.value.trim()); tell('Location saved'); };
    $$('[name=pal]').forEach(r => { r.onchange = () => { store.set('bl.palette', r.value); document.documentElement.dataset.pal = r.value; paintBar(); }; }); $('#rb').onchange = e => restore(e.target);
  }
  const toData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  async function backup() { read(); const photos = {}; for (const p of plants) if (p.pic) try { const b = await pics.get(p.id); if (b) photos[p.id] = await toData(b); } catch (e) { } download(`bloomlore-backup-${C.today()}.json`, 'application/json', JSON.stringify({ app: 'BloomLore', version: 1, saved: C.today(), units: metric() ? 'metric' : 'us', place: store.get('bl.place') || '', plants, logs, photos })); }
  async function restore(input) {
    const f = input.files[0]; if (!f) return; input.value = ''; let j; try { j = JSON.parse(await f.text()); } catch (e) { } if (!j || j.app !== 'BloomLore' || !Array.isArray(j.plants)) { say('That isn’t a BloomLore backup. Nothing was changed.'); return; }
    let r; const ok = change(() => { r = C.merge({ plants, logs }, j); plants = r.plants; logs = r.logs; }); if (!ok) return; let lost = 0;
    for (const id of r.added) { const p = mine(id), d = (j.photos || {})[id]; if (!p || !p.pic) continue; try { if (!/^data:image\/(jpeg|png|webp);base64,/.test(d || '')) throw 0; await pics.put(id, await (await fetch(d)).blob()); } catch (e) { lost++; change(() => { const q = mine(id); if (q) q.pic = 0; }); } }
    if (!store.get('bl.place') && typeof j.place === 'string') store.set('bl.place', j.place.slice(0, 200)); if (!store.get('bl.units') && j.units === 'metric') store.set('bl.units', 'metric'); route(true); say(`Added ${many(r.np, 'plant')} and ${many(r.nl, 'log entry', 'log entries')}.${lost ? ` ${many(lost, 'photo')} couldn’t be restored.` : ''}`);
  }
  const src = (n, t, u, lic) => `<div class="item"><h3>${n}</h3><p>${t}</p>${lic ? note('License: ' + lic) : ''}${u ? `<p><a href="${u}" rel="noopener">${u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}</a></p>` : ''}</div>`;
  function sourcesPage() {
    bar({ title: 'Crossroads', back: '#/settings' });
    app.innerHTML = `${big('Crossroads')}<p class="lead">Where this knowledge comes from.</p>${allBtn}<div class="cards">${card('Content and facts', src('Every note names its source', 'Each plant page ends with a References list, and each Lore story and Ask answer links to the pages and studies it was checked against. These are the ones used most.') + src('University extension services', 'Plant care, pests, plant problems and food storage: NC State, Minnesota, Maryland, Wisconsin, Penn State, University of California and others.', 'https://plants.ces.ncsu.edu') + src('PubMed', 'Published studies on plant compounds, plants as medicine, history and where foods came from.', 'https://pubmed.ncbi.nlm.nih.gov') + src('National Center for Home Food Preservation', 'Safe canning, freezing and drying, from the University of Georgia.', 'https://nchfp.uga.edu') + src('Native American Ethnobotany Database', 'Traditional uses of plants, recorded by people and place.', 'http://naeb.brit.org') + src('NIH National Center for Complementary and Integrative Health', 'Herbs at a Glance fact sheets: what research says about herbs, and their safety.', 'https://www.nccih.nih.gov/health/herbsataglance') + src('European Medicines Agency', 'Herbal monographs, for traditional medicinal use.', 'https://www.ema.europa.eu/en/human-regulatory-overview/herbal-medicinal-products') + src('ASPCA Animal Poison Control Center', 'Which plants are toxic to pets.', 'https://www.aspca.org/pet-care/animal-poison-control/toxic-and-non-toxic-plants') + src('Wikipedia', 'Some history and Lore facts, each linked to its article.', 'https://en.wikipedia.org', 'CC BY-SA 4.0') + src('USDA Plant Hardiness Zone Map', 'The hardiness zones shown for each plant.', 'https://planthardiness.ars.usda.gov') + src('USDA Local Food Directories', 'Farmers markets, CSAs and food hubs on the Market tab.', 'https://www.usdalocalfoodportal.com') + src('YouTube and wikiHow', 'How-to links open a search on these sites for the care step you are reading.'))}${card('Pictures', src('Wikimedia Commons', 'Guide photos of plants, each credited to its photographer. <a href="#/credits">Photo credits</a>', 'https://commons.wikimedia.org', 'Public domain, CC0, CC BY and CC BY-SA, as each photo says'))}${card('Maps and data', src('PubChem', 'Links to chemical formulas and weights for plant compounds, from the U.S. National Library of Medicine.', 'https://pubchem.ncbi.nlm.nih.gov') + src(APPLE ? 'Apple Maps' : 'Google Maps', 'Market tab searches for buyers and markets near you open there.'))}</div>`;
  }
  function installPage() {
    const ios = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); bar({ title: 'On your phone', back: '#/garden', doc: 'Put BloomLore on your phone' });
    const steps = { Android: ['Open this page in Chrome.', 'Tap the menu with three dots.', 'Tap <b>Add to Home screen</b> or <b>Install app</b>, then follow the steps.'], 'iPhone or iPad': ['Open this page in Safari.', 'Tap <b>Share</b>. It may be behind the button with three dots.', 'Tap <b>Add to Home Screen</b>, then <b>Add</b>.'], Computer: ['Open this page in Chrome or Edge.', 'Click the install icon at the end of the address bar.'] };
    const list = ios ? ['iPhone or iPad', 'Android', 'Computer'] : ['Android', 'iPhone or iPad', 'Computer'];
    app.innerHTML = `${big('BloomLore on your phone')}${installed() ? '<p class="box">You’re already using BloomLore from your Home Screen.</p>' : '<p class="lead">It opens like an app, does not need an app store, and works offline after the first visit.</p>'}<button type="button" class="primary install" data-install>Install BloomLore</button>${allBtn}<div class="cards">${list.map((k, i) => card(k, `<ol>${steps[k].map(x => `<li>${x}</li>`).join('')}</ol>${k.startsWith('iPhone') ? note('On an iPhone, the Home Screen copy keeps its own garden, separate from Safari’s. To bring plants along, save a backup in Settings here and restore it there.') : ''}`, { open: !i && !installed() })).join('')}${card('What only the iPhone app has', `<p>BloomLore for iPhone, iPad, Mac and Apple Watch is coming to the App Store. These parts can’t be on a web page, or aren’t here yet:</p>${ul(['Home Screen widgets and the Apple Watch app', 'Notifications on watering days. Here, a calendar file does that job (Settings).', 'Daily weather logged by itself', 'Naming a plant, or finding illness, from a photo', 'Game Center'])}`)}</div>`;
  }
  function creditsPage() {
    bar({ title: 'Photo credits', back: '#/settings' }); const list = Object.values(CRED).sort((a, b) => a.plant.localeCompare(b.plant));
    app.innerHTML = `${big('Photo credits')}<p class="lead">Plant photos are free-licensed images from Wikimedia Commons, resized and cropped for this guide. Thank you to every photographer.</p>${allBtn}<div class="cards">${[...Object.keys(CATS), ''].map(k => { const a = list.filter(c => ((byId(c.id) || {}).category || '') === k); return a.length ? card(CATS[k] || 'More photos', `<ul class="creds">${a.map(c => `<li><b>${esc(c.plant)}</b><br><a href="${esc(c.url)}" rel="noopener">${esc(c.artist)}</a> · ${esc(c.license)}</li>`).join('')}</ul>`, { say: many(a.length, 'photo') }) : ''; }).join('')}</div>`;
  }

  /* ---------- Taps ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset; if (b.matches('a[href^="#/"]')) moved = true;
    if ('plus' in d) plus.open();
    else if (d.spin) turnTo(spin + +d.spin);
    else if (d.slide) { if (b.getAttribute('aria-disabled') !== 'true') { const u = $('ul', b.closest('.strip')); u.scrollBy({ left: d.slide * Math.max(120, u.clientWidth * .8), behavior: calm.matches ? 'auto' : 'smooth' }); } }
    else if ('sample' in d) sample();
    else if ('all' in d) { const open = b.getAttribute('aria-expanded') !== 'true'; byAll = true; if (open) $$('[data-reveal][aria-expanded=false]', app).forEach(x => fold(x, true)); foldsOf().forEach(x => { x.open = open; }); if (!open) $$('[data-reveal][aria-expanded=true]', app).forEach(x => fold(x, false)); syncAll(); tell(open ? 'Everything is open' : 'Everything is closed'); setTimeout(() => { byAll = false; }, 300); }
    else if ('reveal' in d) { const open = b.getAttribute('aria-expanded') !== 'true', list = b.previousElementSibling; fold(b, open); if (open) { const f = list.children[+d.reveal], t = f && (f.matches('a,summary') ? f : $('a,button,summary', f)); if (t) t.focus({ preventScroll: true }); pics.fill(); } else b.scrollIntoView({ block: 'center' }); }
    else if (d.feedLog) { const p = mine(d.feedLog); if (!p || !mayLog()) return; if (addLog({ d: C.today(), p: p.id, t: 'fertilizer', n: 'Fed' })) { say('Feeding logged.'); route(true); const fp = document.getElementById('feedpot'); if (fp) fp.open = true; } }
    else if (d.potOk) { const p = mine(d.potOk); if (!p || !mayLog()) return; if (addLog({ d: C.today(), p: p.id, t: 'repot', n: 'Checked the pot. The roots still have room.' })) { say('Pot check logged.'); route(true); const fp = document.getElementById('feedpot'); if (fp) fp.open = true; } }
    else if (d.potRepot) { const p = mine(d.potRepot); if (!p || !mayLog()) return; if (addLog({ d: C.today(), p: p.id, t: 'repot', n: 'Repotted' })) { say('Repotting logged.'); route(true); const fp = document.getElementById('feedpot'); if (fp) fp.open = true; } }
    else if (d.task) { const p = mine(d.id); if (!p) return; if (!mayLog()) return; if (addLog({ d: C.today(), p: p.id, t: d.task, n: 'Logged from Today' })) { say(`${C.label(d.task)} logged for ${p.name}`); route(true); const n = $('.task button,.task a') || $('h1'); n.focus({ preventScroll: true }); } }
    else if (d.del) sure('Delete this entry?', 'It is removed from this plant’s log.', 'Delete', () => { if (change(() => { logs = logs.filter(l => l.i !== d.del); })) { say('Entry deleted'); const id = $('#histcard') ? 'histcard' : 'allhist'; route(true); const h = document.getElementById(id); if (h) { h.open = true; $('summary', h).focus(); } } });
    else if (d.gone) { const p = mine(d.gone); if (p) sure(`Delete ${p.name}?`, 'Its photo and health history are removed. Its care log stays in your Log.', 'Delete plant', () => { if (change(() => { plants = plants.filter(x => x.id !== p.id); })) { pics.del(p.id).catch(() => { }); say(`${p.name} was deleted`); swap('#/today'); } }); }
    else if ('csv' in d) csvOut();
    else if ('ics' in d) download('bloomlore-reminders.ics', 'text/calendar', C.calendar(plants, logs, guideOf, metric()));
    else if ('backup' in d) backup();
    else if ('install' in d && installer) { installer.prompt(); installer.userChoice.then(() => { installer = null; document.documentElement.classList.remove('can-install'); }); }
    else if (b.id === 'up') { window.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); $('h1').focus({ preventScroll: true }); }
  });
  let byAll = false; // true while "Expand all" is working, so that it doesn't count as reading every botanist
  function fold(b, open) { [...b.previousElementSibling.children].forEach((x, i) => { x.hidden = !open && i >= +b.dataset.reveal; }); b.setAttribute('aria-expanded', open); if (!b.dataset.was) b.dataset.was = b.textContent; b.textContent = open ? 'Show fewer' : b.dataset.was; }
  app.addEventListener('toggle', e => { const d = e.target; if (!d.matches('details')) return; if (d.open) { $$('.strip ul', d).forEach(ends); if (d.dataset.who && !byAll) saw('botanists', d.dataset.who); } if (d.matches('.card')) syncAll(); }, true);
  document.addEventListener('scroll', e => { if (e.target.matches && e.target.matches('.strip ul')) ends(e.target); }, { passive: true, capture: true });
  document.addEventListener('focusin', e => { const a = e.target.closest('.strip li'); if (a && e.target.matches(':focus-visible')) a.scrollIntoView({ block: 'nearest', inline: 'start', behavior: 'instant' }); }); // the Tab key brings the whole card into view
  app.addEventListener('change', e => { const i = e.target, d = i.dataset; if (!d.step) return; if (!change(() => { const p = mine(d.id); if (p) p.done = p.done.filter(x => x !== d.step).concat(i.checked ? d.step : []); })) { i.checked = !i.checked; return; } const plan = i.closest('.card'), all = $$('[data-step]', plan), n = all.filter(x => x.checked).length; $('progress', plan).value = n; $('summary small', plan).textContent = `${n} of ${all.length} steps done`; const day = i.closest('.dayplan'), left = $$('[data-step]', day).filter(x => !x.checked).length; $('small', day).textContent = left ? left + ' to do' : 'Done'; });

  /* ---------- Which page ---------- */
  const wide = matchMedia('(min-width:760px)'), calm = matchMedia('(prefers-reduced-motion:reduce)'), ROOT = ['garden', 'plants', 'log', 'lore'];
  const PAGES = { garden: () => COMPACT ? homePage() : gardenPage(), today: gardenPage, plants: plantsPage, lore: lorePage, riddle: riddlePage, kids: kidsPage, ask: askPage, settings: settingsPage, sources: sourcesPage, install: installPage, app: installPage, credits: creditsPage, health: healthPage, log: (id, t) => mine(id) ? logFor(mine(id), t) : logPage(), add: id => plantForm(null, id), edit: id => mine(id) ? plantForm(mine(id)) : lost(), report: id => mine(id) ? reportPage(mine(id)) : lost(), mine: (id, tab) => mine(id) ? plantPage(mine(id), byId(mine(id).g), tab) : lost(), plant: (id, tab) => byId(id) ? plantPage(null, byId(id), tab) : lost() };
  const lost = () => { bar({ title: 'Plant not found', back: '#/garden' }); app.innerHTML = `${big('Plant not found')}<p>It may have been deleted, or the link is old. <a href="#/today">My garden</a> · <a href="#/plants">All plants</a></p>`; };
  const TAB = { plant: 'plants', lore: 'lore', log: 'log', plants: 'plants' };
  /* ---------- Compact: one page of folding rows ----------
     Closed, it has the same top as Classic and one row for each part. Opening a row fills the page with it, and the others become one row of small tiles below, which scrolls sideways. */
  const ROWS = [
    ['today', 'My garden', () => { const n = tasksNow().filter(t => !t.done).length; return plants.length ? `${many(plants.length, 'plant')} · ${n ? `${many(n, 'thing')} to do today` : 'done for today'}` : 'Add your first plant'; }, 'tulip', ['mine', 'add', 'edit', 'report']],
    ['plants', 'Plants', () => `${G.plants.length} plants, each with a care plan`, 'chives', ['plant']], ['health', 'Health check', () => 'Leaves looking off? Get a score and fixes', 'nasturtium', []],
    ['log', 'Log', () => 'Water, sun, soil and harvests', 'cucumber', []], ['lore', 'Lore', () => 'The people and stories behind the plants', 'lavender', []],
    ['riddle', 'Mimi vs. the Garden', () => 'Name today’s mystery plant in five clues', 'dandelion', []], ['kids', 'Kids corner', () => 'Three plant games with real pictures', 'carrot', []],
    ['ask', 'Ask BloomLore', () => 'Answers from the guide, with sources', 'passionflower', []], ['settings', 'Settings', () => 'Units, colors, backup and the walkthrough', 'spiderplant', ['sources', 'install', 'app', 'credits']]];
  const topEl = $('#top'), rowsEl = $('#rows'); let openRow = null;
  function shell(page) {
    const at = ROWS.find(x => x[0] === page || x[4].includes(page)), key = at ? at[0] : ''; if (key && key === openRow) { $(`#r-${key}>summary small`).textContent = at[2](); return; }
    const last = openRow; openRow = key; app.remove(); head.remove(); document.body.classList.toggle('one-open', !!key);
    topEl.innerHTML = key ? '<p class="name"><a href="#/garden">BloomLore</a></p>' : hero();
    const one = ([k, t, sub, pic]) => `<details class="r" id="r-${k}"${k === key ? ' open' : ''}><summary><span class="em"><img src="${BASE}scenes/${pic}.webp" alt="" width="640" height="360"></span><span class="tx"><b>${t}</b><small>${esc(sub())}</small></span></summary>${k === key ? '<div class="in"></div>' : ''}</details>`;
    rowsEl.innerHTML = key ? one(at) + strip('Other sections', ROWS.filter(x => x !== at).map(x => li1(one(x))), { quiet: 'Other sections' }) : ROWS.map(one).join('');
    if (key) $('.in', rowsEl).append(head, app); else { app.innerHTML = ''; topEl.after(head); rowsEl.after(app); }
    return last;
  }
  const homePage = () => bar({ title: 'BloomLore', doc: 'BloomLore: your garden and plant guide' });
  if (COMPACT) rowsEl.addEventListener('click', e => { const s = e.target.closest('.r>summary'); if (!s) return; e.preventDefault(); moved = true; location.hash = s.parentNode.open ? '#/garden' : '#/' + s.parentNode.id.slice(2); });
  let turn = 0, was = '', moved = false, drawn = ''; const spots = {};
  function route(stay) {
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } }), page = Object.prototype.hasOwnProperty.call(PAGES, parts[0]) ? parts[0] : 'garden', me = ++turn, key = page + '/' + (/^(mine|plant)$/.test(page) ? parts[1] : ''), hash = location.hash || '#/garden', byLink = moved; moved = false;
    if (was && stay !== true) { spots[was] = window.scrollY; $$('dialog[open]').forEach(d => d.close()); } // Back also closes a dialog
    const draw = () => {
      if (me !== turn) return; const y = window.scrollY, same = stay === true || (drawn === key && /^(mine|plant)$/.test(page)), first = !was; document.body.dataset.p = page; const root = TAB[page] || 'garden'; document.documentElement.dataset.sec = root;
      $$('a', tabs).forEach(a => { if (a.dataset.t === root) a.setAttribute('aria-current', ROOT.includes(page) && !parts[1] ? 'page' : 'true'); else a.removeAttribute('aria-current'); });
      const shut = COMPACT && shell(page); PAGES[page](parts[1], parts[2]); document.documentElement.classList.toggle('over', !!$('.scene')); tabs.style.setProperty('--i', Math.max(0, ROOT.indexOf(root))); pics.fill(); drawn = key; was = hash; if (same) window.scrollTo(0, y); else if (!(page === 'lore' && parts[1])) window.scrollTo(0, byLink || first ? 0 : spots[hash] || 0);
      if (stay !== true && !first) { const f = same ? $('.itabs [aria-current]') : COMPACT && page === 'garden' && shut ? $(`#r-${shut}>summary`) : $('h1'); if (f) f.focus({ preventScroll: true }); } under(); fitText(); paintBar(); syncAll(); turnTo(spin); slides();
    };
    const need = /^(plant|mine|health|report|ask)$/.test(page) || (/^(garden|today)$/.test(page) && ready()) ? full() : /^(lore|credits)$/.test(page) ? words() : null;
    if (!need) { draw(); return; } if ((F && L) || (need === wordsP && L)) { draw(); return; }
    const wait = setTimeout(() => { if (me === turn) { app.innerHTML = '<p class="wait">Opening…</p>'; tell('Opening'); } }, 250);
    need.then(() => { clearTimeout(wait); draw(); }, () => { clearTimeout(wait); if (me !== turn) return; bar({ title: 'BloomLore', back: page === 'garden' ? '' : '#/garden' }); app.innerHTML = `${big('This page couldn’t load')}<p>Check your connection, then try again.</p><button type="button" class="primary" id="again">Try again</button>`; $('#again').onclick = () => route(); });
  }
  const up = document.createElement('button'); up.id = 'up'; up.type = 'button'; up.className = 'round'; up.hidden = true; up.setAttribute('aria-label', 'Back to top'); up.innerHTML = ic('up'); document.body.appendChild(up);
  const under = () => { head.classList.toggle('stuck', scrollY > 4); head.classList.toggle('small', scrollY > 60); up.hidden = scrollY < innerHeight * 1.2; };
  const fitText = () => { const h = document.documentElement, s = $('.scene'); h.classList.toggle('tight', innerWidth < 22 * parseFloat(getComputedStyle(h).fontSize)); if (s) h.style.setProperty('--up', s.parentElement.getBoundingClientRect().top + scrollY + 'px'); }; // --up: how far the picture reaches up, behind the bar addEventListener('resize', () => { fitText(); slides(); }); fitText();
  if (installed()) { const g = $('.bl-get'); if (g) g.remove(); }
  addEventListener('scroll', under, { passive: true });
  // Shows changes from another tab, or a new day, but never while a form is being filled in.
  const calmPage = () => /^(garden|today|report)$/.test(document.body.dataset.p) || (document.body.dataset.p === 'mine' && !$('#ef')); let day = C.today();
  addEventListener('storage', e => { if (e.key === 'bl.plants' || e.key === 'bl.log2' || e.key === null) { read(); if (calmPage()) route(true); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && G && day !== C.today()) { day = C.today(); if (calmPage() || document.body.dataset.p === 'riddle') route(true); } });
  addEventListener('loreplus', () => { if (G && !$('form')) route(true); else $$('[data-left]').forEach(x => x.remove()); });

  /* ---------- Home Screen and offline ---------- */
  let installer = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; document.documentElement.classList.add('can-install'); });
  addEventListener('appinstalled', () => { installer = null; document.documentElement.classList.remove('can-install'); savePhotos(); });
  const savePhotos = async () => { for (const p of G.plants) { const u = `${BASE}thumbs/photo-${p.id}.webp`; try { if (!await caches.match(u)) await fetch(u); } catch (e) { return; } } }; // the installed copy keeps every small photo
  // On a first visit, pictures load before the offline helper is running. Ask for this page’s pictures once more, also those further down, in the walkthrough and in Compact, so it can keep them.
  const keepShown = async () => {
    if (!navigator.serviceWorker.controller) await new Promise(ok => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 5000); });
    const used = [...new Set([...performance.getEntriesByType('resource').map(e => e.name), ...$$('img').map(i => i.src), ...ROWS.map(x => `${BASE}scenes/${x[3]}.webp`), new URL('home-collage.webp', BASE).href])].filter(u => u.startsWith(BASE) && /\/(thumbs|photos|scenes|home-collage)[/.]/.test(u));
    for (const u of used) { try { if (!await caches.match(u)) await fetch(u); } catch (e) { return; } }
  };
  const goOffline = () => { if (!('serviceWorker' in navigator) || !window.isSecureContext) return; navigator.serviceWorker.register(new URL('../sw.js', BASE)).then(() => navigator.serviceWorker.ready).then(() => installed() ? savePhotos() : keepShown()).catch(() => { }); };

  /* ---------- Start: the first screen needs only the light list ---------- */
  const get = f => fetch(BASE + f).then(r => { if (!r.ok) throw new Error(f); return r.json(); }); let fullP, wordsP;
  function words() { return wordsP || (wordsP = Promise.all([get('lore.json'), get('credits.json').catch(() => [])]).then(([lo, c]) => { L = lo; c.forEach(x => { CRED[x.id] = x; }); const d = $('#lotd'); if (d) d.innerHTML = lotd(); }).catch(e => { wordsP = null; throw e; })); }
  function full() { return fullP || (fullP = Promise.all([get('plants.json'), words()]).then(([j]) => { F = j; }).catch(e => { fullP = null; throw e; })); }
  let begun = false; const later = () => { if (begun) return; begun = true; const go = () => { words().catch(() => { }).then(goOffline); setTimeout(() => full().catch(() => { }), 2500); }; window.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 1200); };
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const start = () => get('index.json').then(j => { G = j; read(); if (!store.get('bl.place') && store.get('bl.state')) store.set('bl.place', store.get('bl.state')); addEventListener('hashchange', () => route()); addEventListener('load', later); route(); if (document.readyState === 'complete') later(); }).catch(e => { if (G) throw e; app.innerHTML = '<h1>BloomLore couldn’t load</h1><p>Check your connection, then try again.</p><button type="button" class="primary" id="again">Try again</button>'; $('#again').onclick = start; });
  start();
})();
