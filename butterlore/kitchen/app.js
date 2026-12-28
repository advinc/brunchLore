/* ButterLore web kitchen, laid out like the iPhone and iPad app: Home, Cook, Pantry, Dine and Learn.
   Everything a person saves lives in this browser (localStorage and IndexedDB) and is never sent anywhere.
   This file holds the shared pieces plus Home, Cook, recipes and Pantry. pages.js holds the rest. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem('butterlore.' + k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem('butterlore.' + k, JSON.stringify(v)); } catch (e) { toast('This browser is out of space, so that was not saved.'); } };
  const norm = (s) => String(s).trim().toLowerCase();
  const enc = encodeURIComponent;
  // Titles read like the app's (TitleCase.swift): "Chef showdown" shows as "Chef Showdown". A sentence ending in a period stays as it is.
  const SMALL = new Set('a an and as at but by for from in of on or over per the to vs with e de la di al au aux alla con y min'.split(' '));
  const lone = (w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  const titled = (t) => {
    if (/\.\s*$/.test(t)) return t;
    const words = t.split(' '), real = words.map((w, i) => (lone(w) ? i : -1)).filter((i) => i >= 0);
    real.forEach((i) => {
      const bare = lone(words[i]); if (bare !== bare.toLowerCase()) return;
      if (SMALL.has(bare) && i !== real[0] && i !== real[real.length - 1] && !words[i - 1].endsWith(':')) return;
      words[i] = words[i].replace(/^([^\p{L}\p{N}]*)(\p{L})/u, (m, a, b) => a + b.toUpperCase());
    });
    return words.join(' ');
  };
  const TITLES = 'h1,h2,h3,.rc b,.gt b,.today b,.banner b,.hol b,.sec b,a.rowcard[href^="#recipe"] b';
  const titles = (el) => {
    if (el.nodeType !== 1) return;
    (el.matches(TITLES) ? [el] : []).concat(Array.from(el.querySelectorAll(TITLES))).forEach((x) => {
      if (x.closest('.msg')) return;
      const w = document.createTreeWalker(x, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, t = titled(n.data); if (t !== n.data) n.data = t; }
    });
  };
  const glide = () => (matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth');
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);

  /* ---------- colors, from the app's Theme.swift ---------- */
  const C = { butter: '#ffc93c', butterDeep: '#e08a00', tomato: '#e5533d', herb: '#3fa34d', berry: '#d6336c', plum: '#7b4bc4', sky: '#2f9bd8', tangerine: '#ff8a1e', teal: '#14a098', ink: '#2b1d0e' };
  const RAINBOW = [C.tomato, C.tangerine, C.butterDeep, C.herb, C.teal, C.sky, C.plum, C.berry];
  const CUISINES = {
    Italian: ['tomato', '🇮🇹'], French: ['plum', '🇫🇷'], Mexican: ['herb', '🇲🇽'], Chinese: ['berry', '🇨🇳'], Japanese: ['sky', '🇯🇵'], Korean: ['berry', '🇰🇷'], Thai: ['tangerine', '🇹🇭'],
    Vietnamese: ['herb', '🇻🇳'], Filipino: ['sky', '🇵🇭'], Indian: ['tangerine', '🇮🇳'], 'Middle Eastern': ['tangerine', '🫓'], Persian: ['teal', '🇮🇷'], Turkish: ['tomato', '🇹🇷'], Greek: ['sky', '🇬🇷'],
    Spanish: ['butterDeep', '🇪🇸'], Portuguese: ['herb', '🇵🇹'], British: ['plum', '🇬🇧'], German: ['ink', '🇩🇪'], Hungarian: ['tomato', '🇭🇺'], 'North African': ['butterDeep', '🇲🇦'], Ethiopian: ['herb', '🇪🇹'],
    'West African': ['tangerine', '🇳🇬'], American: ['sky', '🇺🇸'], Southern: ['butterDeep', '🍗'], Cuban: ['herb', '🇨🇺'], 'Puerto Rican': ['sky', '🇵🇷'], Jamaican: ['herb', '🇯🇲'], Brazilian: ['herb', '🇧🇷'],
    Peruvian: ['tomato', '🇵🇪'], Argentine: ['sky', '🇦🇷'], Venezuelan: ['butterDeep', '🇻🇪']
  };
  const look = (name) => {
    const c = CUISINES[name];
    if (c) return { color: C[c[0]], emoji: c[1] };
    return { color: RAINBOW[Array.from(name).reduce((n, ch) => n + ch.codePointAt(0), 0) % RAINBOW.length], emoji: '🍽️' };
  };
  const GUIDE_COLOR = { 'Dining out': C.berry, 'Food safety': C.tomato, Kitchen: C.tangerine, History: C.plum, 'At home': C.teal, Careers: C.sky, DIY: C.herb };

  const acts0 = {};

  /* ---------- the app's content ---------- */
  const D = { recipes: [], guides: [], history: [], sites: [], ingredients: [], swaps: { groups: [], recipes: {} }, pictures: {}, credits: {}, tables: {} };
  // The first screen needs only content/core.json. The long text (steps, chapters, sources) follows in more.json.
  let full = false; const NEEDS = ['recipe', 'guide', 'history', 'sites', 'ingredients', 'ingredient', 'credits'];
  const HEAT = /\b(bake|baking|boil|simmer|fry|fried|roast|saut|grill|cook|heat|oven|skillet|pan\b|microwave|toast|broil|steam|sear|melt|poach|blanch|braise|smok|griddle|stove|warm|caramel|char|scald|brew|steep|hot\b)/i;
  const COLD = (r) => (r.cold === undefined ? !r.steps.some((s) => HEAT.test(s.text)) : r.cold);
  // Recipes that only the website has. They sit in their own fold in Cook and in search.
  const WEB_ONLY = { aglio: ['🍝', 'Main', 2], omelette: ['🍳', 'Brunch', 1], quesadilla: ['🫓', 'Snack', 2], blackbean: ['🍲', 'Soup', 4], croque: ['🥪', 'Main', 2], peanutnoodles: ['🍜', 'Main', 2], gallopinto: ['🍚', 'Brunch', 4], panzanella: ['🥗', 'Side', 4], potatoleek: ['🍲', 'Soup', 4], bananabread: ['🍞', 'Dessert', 8], gingerale: ['🫚', 'Drink', 6], fridgepickles: ['🥒', 'Side', 8], steak: ['🥩', 'Main', 2] };
  const TIMES = [['noCook', 'Stove off', '🥗', COLD], ['ten', '10 min', '⚡️', (r) => r.minutes <= 10], ['thirty', '30 min', '⏱️', (r) => r.minutes <= 30], ['hour', '1 hr', '🍲', (r) => r.minutes <= 60], ['long', '1 hr+', '🫕', (r) => r.minutes > 60]];
  const timeOf = (id) => TIMES.find((t) => t[0] === id) || TIMES[2];

  let kitchen = [], bar = [], extras = [];
  const byId = (id) => D.recipes.find((r) => r.id === id) || extras.find((r) => r.id === id);
  const cuisines = () => Array.from(new Set(kitchen.map((r) => r.cuisine))).sort();
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  // Same day count as the app and its widget, so "Today's recipe" is the same dish everywhere.
  const dayNumber = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) + 719163; };
  const dateKey = (d) => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  const pick = (list, offset) => list[(dayNumber() + (offset || 0)) % list.length];
  const rotate = (list) => { if (!list.length) return []; const k = dayNumber() % list.length; return list.slice(k).concat(list.slice(0, k)); };
  const todaysRecipe = () => pick(kitchen.filter((r) => r.course === 'Main'));
  const recipeLook = (r) => ({ color: look(r.cuisine).color, emoji: r.emoji || look(r.cuisine).emoji });
  const mins = (m) => (m >= 120 ? 'About ' + Math.round(m / 60) + ' hours' : m + ' min');

  /* ---------- saved on this device ---------- */
  const S = {
    pantry: load('pantry', null), info: load('pantryInfo', {}), shop: load('shop', []), mine: load('mine', []), saved: load('saved', []),
    ratings: load('ratings', []), battles: load('battles', []), folds: {}, set: load('settings', {}), plan: load('holidayDone', []), servings: {}
  };
  // ButterLore Plus: the same free amounts as the iPhone app (Plus.swift). Paid through Stripe on the web (/assets/lore-plus.js).
  // What someone already saved is never taken away. Food safety and allergy questions never count.
  const FREE = { chef: 20, showdowns: 2, saved: 20, mine: 5, clips: 6 };
  const plus = window.LorePlus ? window.LorePlus.app('butterlore') : { limited: () => false, left: () => Infinity, use: () => true, fits: () => true, open() {} };
  const setting = (k, d) => (S.set[k] === undefined ? d : S.set[k]);
  const setSetting = (k, v) => { S.set[k] = v; save('settings', S.set); };

  /* ---------- small building blocks ---------- */
  /* Own photos: a picture the person picks for a recipe, shrunk to 1200 px and kept in this browser (IndexedDB) only. */
  const OWN = {};
  const ownDB = () => new Promise((res, rej) => { const q = indexedDB.open('butterlore-photos', 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const ownTx = (mode, fn) => ownDB().then((db) => new Promise((res, rej) => { const t = db.transaction('p', mode), st = t.objectStore('p'), r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }));
  const ownLoad = () => { try { return ownDB().then((db) => new Promise((res) => { const st = db.transaction('p').objectStore('p'), c = st.openCursor(); c.onsuccess = () => { const k = c.result; if (k) { OWN[k.key] = URL.createObjectURL(k.value); k.continue(); } else res(); }; c.onerror = () => res(); })).catch(() => {}); } catch (e) { return Promise.resolve(); } };
  const ownSave = (id, file) => new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob((b) => { if (!b) return rej(); ownTx('readwrite', (st) => st.put(b, id)).then(() => { if (OWN[id]) URL.revokeObjectURL(OWN[id]); OWN[id] = URL.createObjectURL(b); res(); }, rej); }, 'image/jpeg', 0.85); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(); }; img.src = u; });
  const ownDrop = (id) => ownTx('readwrite', (st) => st.delete(id)).then(() => { if (OWN[id]) URL.revokeObjectURL(OWN[id]); delete OWN[id]; });
  const pic = (key) => (key.startsWith('recipe:') && OWN[key.slice(7)] ? 'own:' + key.slice(7) : D.pictures[key]);
  const picSrc = (p, big) => (p.startsWith('own:') ? OWN[p.slice(4)] : 'img/' + (big ? '' : 's/') + p);
  const photo = (key, big) => { const p = pic(key); return p ? `<img class="photo" src="${picSrc(p, big)}" alt="" ${big ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>` : ''; };
  const pill = (text, cls, color) => `<span class="pill ${cls || ''}"${color ? ` style="--c:${color}"` : ''}>${esc(text)}</span>`;
  const out = (url, html, cls) => `<a href="${esc(url)}" target="_blank" rel="noopener"${cls ? ` class="${cls}"` : ''}>${html}</a>`;
  const credit = (key) => {
    if (key.startsWith('recipe:') && OWN[key.slice(7)]) return '';
    const p = D.credits[key]; if (!p || (!p.a && !p.s)) return '';
    const t = 'Photo: ' + esc(p.a || p.t) + (p.l ? ' · ' + esc(p.l) : '');
    return `<p class="credit">${p.s ? out(p.s, t) : t}</p>`;
  };
  const sources = (list) => (list && list.length ? `<div class="src">${list.map((s) => `Source: ${s.url ? out(s.url, esc(s.title)) : esc(s.title)}${s.publisher ? ', ' + esc(s.publisher) : ''}`).join('<br>')}</div>` : '');
  const isOpen = (key, d) => (S.folds[key] === undefined ? !!d : S.folds[key]);
  // A white card that folds, like FoldCard in the app. Pass key to keep it open when the page redraws.
  const card = (title, emoji, color, body, open, key) => `<details class="card" style="--c:${color}"${key ? ` data-fold="${esc(key)}"` : ''}${(key ? isOpen(key, open) : open) ? ' open' : ''}><summary><span class="em" aria-hidden="true">${emoji}</span><h2 class="k">${esc(title)}</h2><span class="chev" aria-hidden="true">⌄</span></summary><div>${body}</div></details>`;
  // A folding heading for a whole section, like FoldHeader in the app.
  const fold = (title, count, key, body, open, color) => `<details class="fold" data-fold="${esc(key)}"${isOpen(key, open) ? ' open' : ''}${color ? ` style="--c:${color}"` : ''}><summary><h2>${esc(title)}</h2>${count == null ? '' : `<span class="n">${count}</span>`}<span class="chev" aria-hidden="true">⌄</span></summary><div>${body}</div></details>`;
  const recipeCard = (r) => {
    const l = recipeLook(r), key = 'recipe:' + r.id, has = pic(key), flag = pic('flag:' + r.cuisine);
    return `<a class="rc gloss${has ? ' shade' : ''}" href="#recipe/${esc(r.id)}" style="--c:${l.color}">${photo(key)}${flag ? `<img class="flag" src="img/s/${flag}" alt="${esc(r.cuisine)}" loading="lazy">` : ''}${has ? '' : `<span class="big" aria-hidden="true">${l.emoji}</span>`}<b>${esc(r.title)}</b>${pill('🕐 ' + mins(r.minutes))}</a>`;
  };
  const tile = (title, emoji, color, href, o) => {
    o = o || {};
    return `<a class="gt gloss${o.photo ? ' shade' : ''}${o.wide ? ' wide' : ''}" href="${esc(href)}"${o.ext ? ' target="_blank" rel="noopener"' : ''} style="--c:${color}">${o.photo ? photo(o.photo) : `<span class="art" aria-hidden="true">${emoji}</span><span class="big" aria-hidden="true">${emoji}</span>`}${o.n ? `<span class="pill n">📖 ${o.n}</span>` : ''}<b>${esc(title)}</b>${o.note ? `<small>${esc(o.note)}</small>` : ''}</a>`;
  };
  const guideTile = (g) => tile(g.title, g.emoji || '📖', GUIDE_COLOR[g.group] || C.butterDeep, '#guide/' + g.id, { photo: pic('guide:' + g.id) ? 'guide:' + g.id : '', n: g.n });
  // Cards of one topic swipe sideways in one row, so a card never sits alone on a second line. The arrows are for a mouse.
  const nudge = (d) => `<button class="nudge" data-act="nudge" data-v="${d}" aria-label="${d < 0 ? 'Earlier' : 'More'}">${d < 0 ? '‹' : '›'}</button>`;
  const slide = (list, label) => `<div class="sw">${list.length > 4 ? nudge(-1) : ''}<div class="slide" tabindex="0"${label ? ` role="group" aria-label="${esc(label)}"` : ''}>${list.join('')}</div>${list.length > 4 ? nudge(1) : ''}</div>`;
  const grid = (list) => slide(list);
  const shelf = (title, emoji, list, seeAll) => `<section><div class="shelfhead"><span class="em" aria-hidden="true">${emoji}</span><h2>${esc(title)}</h2>${seeAll ? `<a href="${seeAll}">See all ›<span class="sr"> ${esc(title)}</span></a>` : ''}</div>${slide(list)}</section>`;
  const banner = (href, emoji, title, note, colors, mark) => `<a class="banner gloss live" href="${href}" style="--a:${colors[0]};--b:${colors[1]};--d:${colors[2] || colors[1]};--e:${colors[0]};--s:${colors[0]}"><span class="em" aria-hidden="true">${emoji}</span><span><b>${esc(title)}</b><small>${esc(note)}</small></span><span aria-hidden="true">${mark || '›'}</span></a>`;
  const bar_ = (left, right) => `<div class="bar"><div>${left || ''}</div><div>${right || ''}</div></div>`;
  const back = (label) => `<button class="round" data-act="back" aria-label="${label || 'Back'}">‹</button>`;
  const page = (title, body, right) => bar_(back(), right) + `<h1 class="title">${title}</h1><div class="stack">${body}</div>`;
  const bloom = () => `<a class="banner gloss live" href="/bloomlore/" style="--a:${C.herb};--b:${C.teal};--d:#2f8a3d;--e:${C.herb};--s:${C.herb}"><span class="em" aria-hidden="true">🌱</span><span><b>Grow your own with BloomLore</b><small>Our gardening app</small></span><span aria-hidden="true">›</span></a>`;
  const foot = () => '<p class="anyw">On Android or a Chromebook? Use it right here in your browser, free to start.</p><nav class="foot" aria-label="More from ButterLore"><a href="#walkthrough">👋 Take the Walkthrough</a><a href="/butterlore/recipes/">📖 Recipes by Cuisine</a><a href="/butterlore/guides/">📚 Guides to Read</a><a href="support/">🙋 Help</a><a href="privacy/">🔒 Private: it all stays on this device</a><a href="#credits">📷 Credits</a><a href="/bloomlore/">🌱 BloomLore</a><a href="/">🥞 BrunchLore™</a></nav>';

  let toastTimer;
  function toast(msg) {
    const old = $('.toast'); if (old) old.remove();
    const p = document.createElement('p'); p.className = 'toast'; p.setAttribute('role', 'status'); p.textContent = msg;
    const open = $('dialog[open]'); (open || document.body).appendChild(p);
    clearTimeout(toastTimer); toastTimer = setTimeout(() => p.remove(), 2600);
  }
  function copy(text, msg) {
    const old = () => { const a = document.createElement('textarea'); a.value = text; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); toast(msg); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast(msg), old); else old();
  }
  function share(text, msg) { if (navigator.share) navigator.share({ text }).catch(() => {}); else copy(text, msg); }
  function sheet(title, html) {
    $('#sheetIn').innerHTML = `<div class="top"><h2>${title}</h2><button class="round" data-act="close" aria-label="Close">✕</button></div>${html}`;
    foldBar($('#sheetIn'));
    const d = $('#sheet'); if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  const closeSheet = () => { const d = $('#sheet'); if (d.open) d.close(); };

  /* ---------- voice typing and suggestions ---------- */
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  // Put mic() beside any text box, inside the same .line, .find or .askbar.
  const mic = () => (Speech ? '<button type="button" class="ib mic" data-act="mic" aria-label="Speak instead of typing">🎙️</button>' : '');
  let listening = null;
  function listen(el) {
    const box = el.closest('.line,.find,.askbar').querySelector('input,textarea');
    const r = listening = new Speech(), before = box.value.trim();
    r.lang = navigator.language || 'en-US'; r.interimResults = true;
    r.onresult = (e) => { box.value = (before ? before + ' ' : '') + Array.from(e.results).map((x) => x[0].transcript).join('').trim(); box.dispatchEvent(new Event('input', { bubbles: true })); };
    r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('Allow the microphone in your browser settings to use voice.'); else if (e.error === 'no-speech') toast("I didn't catch that. Tap the mic and try again."); };
    r.onend = () => { listening = null; el.classList.remove('on'); box.focus(); };
    el.classList.add('on'); r.start();
  }
  acts0.mic = (el) => {
    if (listening) { listening.stop(); return; }
    if (setting('voice', false)) { listen(el); return; }
    // Voice is opt-in: say how it works once, before the browser asks for the microphone.
    const d = document.createElement('dialog');
    d.innerHTML = '<div class="in"><h2>Talk instead of typing?</h2><p>Your browser turns your speech into text. Some browsers send the sound to their own service, such as Google or Apple, to do that. ButterLore only gets the words and keeps them on this device.</p><p class="pills"><button class="btn" value="yes">Turn on voice</button><button class="btn soft" value="">Not now</button></p></div>';
    document.body.appendChild(d); d.addEventListener('close', () => d.remove());
    d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; d.close(); if (b.value) { setSetting('voice', true); listen(el); } });
    d.showModal();
  };
  function lists() {
    const foods = new Set(); D.recipes.forEach((r) => r.ingredients.forEach((i) => foods.add(foodTitle(i.match || i.name)))); Object.values(window.BL_GROUPS).forEach((g) => g.forEach((x) => foods.add(foodTitle(x))));
    const dl = (id, list) => { const e = document.createElement('datalist'); e.id = id; e.innerHTML = list.map((x) => `<option value="${esc(x)}">`).join(''); document.body.appendChild(e); };
    dl('foods', Array.from(foods).sort()); dl('dishes', kitchen.concat(extras).map((r) => r.title).concat(cuisines()));
  }

  /* ---------- timers that keep running on any page ---------- */
  let timers = [], ticking = null;
  function addTimer(minutes, label) { timers.push({ end: Date.now() + minutes * 6e4, label: label || minutes + ' min' }); tick(); if (!ticking) ticking = setInterval(tick, 500); toast('Timer set for ' + minutes + ' min'); }
  const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return (s >= 3600 ? Math.floor(s / 3600) + ':' + ('0' + Math.floor(s % 3600 / 60)).slice(-2) : Math.floor(s / 60)) + ':' + ('0' + s % 60).slice(-2); };
  function tick() {
    const now = Date.now();
    const html = timers.map((t, i) => `<button data-act="stoptimer" data-i="${i}" class="${t.end <= now ? 'due' : ''}" aria-label="Stop timer">⏱ ${t.end <= now ? 'Check it!' : clock(t.end - now)} ✕</button>`).join('');
    $('#timers').innerHTML = html;
    const m = $('#cookTimers'); if (m) m.innerHTML = html;
    timers.forEach((t) => { if (!t.rang && t.end <= now) { t.rang = true; ring(); } });
    if (!timers.length) { clearInterval(ticking); ticking = null; }
  }
  function ring() {
    try { if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) {}
    try {
      const a = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.35, 0.7].forEach((at) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.value = 0.25; o.connect(g); g.connect(a.destination); o.start(a.currentTime + at); o.stop(a.currentTime + at + 0.22); });
    } catch (e) {}
  }

  /* ---------- amounts and aisles ---------- */
  function amount(v) {
    if (v == null) return '';
    let whole = Math.floor(v); const f = v - whole;
    const near = [[0, ''], [0.125, '1/8'], [0.25, '1/4'], [1 / 3, '1/3'], [0.5, '1/2'], [2 / 3, '2/3'], [0.75, '3/4'], [1, '']].reduce((a, b) => (Math.abs(b[0] - f) < Math.abs(a[0] - f) ? b : a));
    if (near[0] === 1) whole++;
    if (!whole && !near[1]) return v > 0 ? String(+v.toPrecision(2)) : '0';
    return [whole || '', near[1]].filter(Boolean).join(' ');
  }
  const line = (i, base, servings) => [amount(i.amount == null ? null : i.amount * servings / base), i.unit, i.name].filter(Boolean).join(' ');
  const aisle = (n) => { n = norm(n); const a = D.tables.aisles.find((x) => x[1].some((w) => n.includes(w))); return a ? a[0] : 'Other'; };

  /* ---------- pantry ---------- */
  const STAPLES = ['salt', 'pepper', 'black pepper', 'water', 'oil', 'olive oil', 'neutral oil'];
  const matchKey = (i) => norm(i.match || i.name);
  const longest = (list, name) => list.filter((x) => name.includes(x[0])).sort((a, b) => b[0].length - a[0].length)[0];
  const foodEmoji = (name, place) => { const hit = longest(D.tables.look, norm(name)); return hit ? hit[1] : { Fridge: '🧊', Freezer: '❄️' }[place] || '🥫'; };
  const foodTitle = (t) => String(t).trim().split(/\s+/).map((w, i) => (i && /^(of|and|or|with|in|a|the|de|la)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())).join(' ');
  function pun(name, not) {
    const hit = longest(Object.entries(D.tables.puns), norm(name)); let list = hit ? hit[1] : D.tables.pun;
    if (list.length > 1) list = list.filter((p) => p !== not);
    return list[Math.floor(Math.random() * list.length)];
  }
  const PLACE = { Fridge: ['🧊', C.sky], Freezer: ['❄️', C.teal], Pantry: ['🥫', C.tangerine] };
  function guessPlace(name) {
    const G = window.BL_GROUPS;
    if (/^frozen|ice cream/.test(name)) return 'Freezer';
    if (/onion|garlic|potato|banana/.test(name) && !/green onion/.test(name)) return 'Pantry';
    if (G.Fridge.includes(name) || G['Meat and fish'].includes(name) || G.Produce.includes(name)) return 'Fridge';
    return /^(Dairy|Meat|Produce)/.test(aisle(name)) && !/oil|powder|canned|dried|ground|peanut butter/.test(name) ? 'Fridge' : 'Pantry';
  }
  const info = (n) => S.info[n] || { loc: guessPlace(n) };
  const daysLeft = (n) => { const e = info(n).exp; if (!e) return null; const p = e.split('-'); return Math.round((new Date(+p[0], p[1] - 1, +p[2]) - today()) / 864e5); };
  const savePantry = () => { save('pantry', S.pantry); save('pantryInfo', S.info); };
  function seedPantry() {
    // The same starter foods as a new install of the app. Skipped when a list already exists.
    if (S.pantry) return;
    S.pantry = ['butter', 'olive oil', 'rice', 'thyme', 'garlic'];
    S.info = { butter: { loc: 'Fridge', pun: 'Butter believe it!' }, 'olive oil': { loc: 'Pantry', pun: 'Olive you so much' }, rice: { loc: 'Pantry', pun: 'Rice to meet you' }, thyme: { loc: 'Pantry', pun: 'Thyme on my hands' }, garlic: { loc: 'Pantry', pun: 'Garlic you later' } };
    savePantry();
  }
  const haveIt = (i) => { const k = matchKey(i); return STAPLES.includes(k) || S.pantry.some((p) => p.includes(k) || k.includes(p)); };
  function matches(max) {
    return kitchen.concat(extras).map((r) => { const missing = r.ingredients.filter((i) => !haveIt(i)); return { r, missing, got: r.ingredients.length - missing.length }; })
      .filter((m) => m.got && m.missing.length <= max && m.r.ingredients.some((i) => haveIt(i) && !STAPLES.includes(matchKey(i))))
      .sort((a, b) => b.got / b.r.ingredients.length - a.got / a.r.ingredients.length);
  }
  function addShop(name, detail) {
    name = name.trim(); if (!name) return;
    const old = S.shop.find((x) => norm(x.n) === norm(name) && !x.d);
    if (old) { if (detail && !(old.detail || '').includes(detail)) old.detail = [old.detail, detail].filter(Boolean).join(' + '); }
    else S.shop.push({ n: name, d: false, detail: detail || '', aisle: aisle(name) });
    save('shop', S.shop);
  }
  function shopRecipe(r, servings, onlyMissing) {
    const list = r.ingredients.filter((i) => (onlyMissing ? !haveIt(i) : !STAPLES.includes(matchKey(i))));
    list.forEach((i) => { const q = [amount(i.amount == null ? null : i.amount * servings / r.servings), i.unit].filter(Boolean).join(' '); addShop(i.name, (q ? q + ' ' : '') + 'for ' + r.title); });
    return list.length;
  }

  /* ---------- pages ---------- */
  const routes = {};   // name -> function(argument) returning HTML
  const after = {};    // name -> function(argument) run once the page is drawn
  const acts = acts0;     // data-act -> function(element, event)
  let tab = 'home', route = 'home', arg = '', state = { cook: { course: 'Main', cuisine: '', time: '', q: '' } };
  const TABS = { home: 'home', picks: 'home', meal: 'home', chef: 'home', fly: 'home', holiday: 'home', showdown: 'home', me: 'home', cook: 'cook', pantry: 'pantry', list: 'pantry', stores: 'pantry', ideas: 'pantry', dine: 'dine', ratings: 'dine', dineguides: 'dine', learn: 'learn', history: 'learn', sites: 'learn', ingredients: 'learn' };
  // Links that were shared before the redesign keep working.
  const OLD = { kitchen: 'me', speak: 'report', lore: 'learn', shop: 'stores' };
  const scrolls = {}; let clicked = false, current = '';

  /* ---------- one page ----------
     Everything lives on one page as dropdown rows. The address says which row is open: #cook opens Cook in place.
     Opening one closes the others. Only long reads (a recipe, a guide) take over the page. */
  const SECTIONS = () => {
    const h = K.holidayNow && K.holidayNow(), buy = S.shop.filter((x) => !x.d).length;
    return [
      ['picks', '✨', 'What should I make?', "Today's picks, quick meals, date night", C.tangerine, ['picks', 'meal']],
      ['chef', '<img src="/butterlore/kitchen/img/chef-butter-face.webp" alt="" style="width:1.4em;height:1.55em;object-fit:contain;vertical-align:middle">', 'Ask Chef de Lore', 'Grumpy, but he won’t guess: heat, minutes, doneness', C.plum, ['chef', 'fly']],
      ['cook', '🍳', 'Cook', kitchen.length + ' recipes from ' + cuisines().length + ' cuisines', C.tomato, ['cook']],
      ['pantry', '🧺', 'Pantry', S.pantry.length + ' in stock · ' + buy + ' to buy · stores', C.herb, ['pantry', 'list', 'stores', 'ideas']],
      ['dine', '🍽️', 'Dine', 'Places, tips, dress codes, ratings', C.berry, ['dine', 'ratings', 'dineguides']],
      ['learn', '📚', 'Learn', D.guides.length + ' guides · ' + D.history.length + ' moments in history', C.sky, ['learn']],
      h ? ['holiday/' + h[0], h[1], h[2], 'The menu, the shopping and the game plan', C.herb, ['holiday']] : null,
      ['showdown', '🏆', 'Chef showdown', 'Mystery basket, a timer, friends score', C.tomato, ['showdown']],
      ['me', '👤', 'My kitchen', 'Videos, my recipes, settings, help', C.butterDeep, ['me']]
    ].filter(Boolean);
  };
  const SHELL = ['home', 'picks', 'meal', 'chef', 'fly', 'cook', 'pantry', 'list', 'stores', 'ideas', 'dine', 'ratings', 'dineguides', 'learn', 'holiday', 'showdown', 'me'];
  const PUNS = ['Homie close.', 'Homie while I’m warm.', 'Homie tight and donut let go.', 'Homie like you knead me.', 'To have and to homie.'];
  const homiePun = () => PUNS[Math.floor(Date.now() / 864e5) % PUNS.length];
  let LORE = [];
  const loreFor = (id) => LORE.find((l) => l.recipes.includes(id));
  const loreTease = (id) => LORE.filter((l) => l.recipes.includes(id)).map((l) => `<a class="lore-t" href="/butterlore/breads/#${l.id}"><span>${esc(l.label || 'Loaf Lore')}</span>${esc(l.tease)} ›</a>`).join(' ');
  const naanCard = () => `<a class="naan gloss shade" href="#recipe/naan-your-bread">${photo('recipe:naan-your-bread', true)}<span class="sp-k">Chef’s Special</span><b class="sp-t">Na’an Your Bread</b><span class="nn">Goes with the Made at Homie donuts. Naan is the Persian word for bread. Pan is bread in Spanish, and in Japanese it came from the Portuguese pão. Different roots, same loaf, and this one is a soft loaf from the oven, made without butter or dairy.</span><span class="nn chef">Chef de Lore: “Let it cool before you slice it. I mean it.”</span></a>`;
  /* Classic: the app's own screens. Compact (compact.html): the same look, with every part as a dropdown row. */
  const COMPACT = document.documentElement.classList.contains('co');
  const ME = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a3.600 3.600 0 1 1 0 7.200A3.600 3.600 0 0 1 12 6zm0 13.600a7.600 7.600 0 0 1-6-2.900c.600-1.700 3.300-2.500 6-2.500s5.400.800 6 2.500a7.600 7.600 0 0 1-6 2.900z"/></svg>';
  const TOP = { cook: 'Cook', pantry: 'Pantry', list: 'Pantry', stores: 'Pantry', ideas: 'Pantry', dine: 'Dine', ratings: 'Dine', dineguides: 'Dine', learn: 'Learn' };
  /* Pieces of Home that Classic and Compact share */
  const topBar = () => `<header class="ttl"><h1 class="title">ButterLore</h1><a class="round" href="#me" aria-label="My kitchen: videos, my recipes, settings and help">${ME}</a></header>`;
  const holidays = () => { const hol = K.holidays ? K.holidays() : []; return hol.length ? `<div class="hols${hol.length > 1 ? ' two' : ''}" tabindex="0">${hol.map((h) => `<a class="hol gloss live${h.pic ? ' pic' : ''}" href="#holiday/${h.id}" style="--a:${h.colors[0]};--b:${h.colors[1]};--d:${h.colors[2]};--e:${h.colors[0]}">${h.pic ? photo(h.pic, true).replace('fetchpriority="high"', '') : ''}<span class="row">${h.pic ? '' : `<span class="em" aria-hidden="true">${h.emoji}</span>`}<b>${esc(h.title)}</b><span aria-hidden="true">›</span></span><span class="count" data-count="${h.id}">${K.countHTML(h.id)}</span><small>${esc(h.label)}</small>${h.dish ? `<span class="dish">${esc(h.dish)}</span>` : ''}</a>`).join('')}</div>` : ''; };
  const specials = () => `<section class="specials" aria-label="Chef’s Specials by Chef de Lore"><div class="slide" tabindex="0"><a class="hello gloss sp" href="#fly/Made%20at%20Homie"><b>${hello()}</b><span class="sp-k">Chef’s Special by Chef de Lore</span><span class="sp-t">Made at Homie</span><span class="sp-p">${homiePun()}</span></a>${naanCard().replace('Chef’s Special<', 'Chef’s Special by Chef de Lore<')}</div><p class="swipehint" aria-hidden="true">Swipe for the next special ›</p></section>`;
  const spreadRow = () => `<section class="spread-home" aria-label="The Spread: the BrunchLore family of apps"><h2>The Spread</h2><div class="sw">${nudge(-1)}<ul class="slide spread-list" role="list" id="spreadHome"><li><a href="https://brunchlore.com/"><span class="ic" aria-hidden="true">🥞</span><b>BrunchLore</b></a></li></ul>${nudge(1)}</div></section>`;
  function classicHome() {
    const r = todaysRecipe(), count = (n, w, c, to, e) => `<a class="stat squish" href="#${to}" style="--c:${c}"><span class="em" aria-hidden="true">${e}</span><b>${n}</b><small>${w} ›</small></a>`;
    const moods = pickList().map((x) => `<li><a href="#picks" data-act="moodgo" data-v="${x[0]}"><span aria-hidden="true">${x[1]}</span> ${esc(x[2])}</a></li>`).join('') + `<li><a href="#time/noCook"><span aria-hidden="true">🥗</span> Without cooking</a></li>`;
    return `${topBar()}
      <div class="glam">
      ${holidays()}
      <div class="counts">${count(kitchen.length, 'recipes', C.tomato, 'cook', '🍴')}${count(cuisines().length, 'cuisines', C.herb, 'cuisines', '🌍')}${count(D.guides.length, 'guides', C.plum, 'learn', '📖')}${count(D.history.length, 'moments', C.sky, 'history', '⏳')}</div>
      ${banner('#chef', '<img src="/butterlore/kitchen/img/chef-butter-face.webp" alt="" style="width:1.4em;height:1.55em;object-fit:contain;vertical-align:middle">', 'Ask Chef de Lore', 'Grumpy, but he won’t guess: heat, minutes, doneness', [C.butterDeep, C.tangerine, C.tomato], '✨')}
      ${specials()}
      ${banner('#showdown', '🏆', 'Chef Showdown', 'Mystery basket, a timer, friends score', [C.tangerine, C.tomato, C.butterDeep], '🏁')}
      <a class="today gloss shade" href="#recipe/${r.id}" style="--c:${recipeLook(r).color}">${photo('recipe:' + r.id, true)}${pill("✨ Today's recipe")}<b>${esc(r.title)}</b>${r.summary ? `<p>${esc(r.summary)}</p>` : ''}<span class="pills">${pill('🕐 ' + mins(r.minutes))}${pill('🌎 ' + r.cuisine)}</span></a>
      <details class="mood gloss"><summary>What are you in the mood for?</summary><form class="moodsearch" role="search"><label for="moodq" class="sr">Search recipes</label><input id="moodq" type="search" placeholder="Search recipes, like naan or soup" autocomplete="off"><button type="submit">Search</button></form><ul>${moods}</ul></details>
      ${spreadRow()}
      </div>${foot()}`;
  }
  function classicPage(now) {
    if (!now) return classicHome();
    const t = TOP[route];
    return `<header class="ttl${t ? '' : ' in'}">${t ? '' : back()}<h1 class="title">${esc(t || now[2])}</h1></header><section class="panel" aria-label="${esc(now[2])}">${routes[route](arg)}</section>`;
  }
  const ROWPIC = { cook: 'recipe:paella', pantry: 'guide:preserve', dine: 'guide:ordering', learn: 'history:The first known bread', showdown: 'guide:equipment', me: "history:Julia Child's kitchen goes to the Smithsonian" };
  const rowPic = (x) => { const h = x[5][0] === 'holiday' && K.holidays && K.holidays()[0]; return (x[0] === 'chef' ? '' : photo(x[0] === 'picks' ? 'recipe:' + todaysRecipe().id : h ? h.pic || '' : ROWPIC[x[0]])) || x[1]; };
  function onePage() {
    const all = SECTIONS(), now = all.find((x) => x[5].includes(route));
    if (!COMPACT) return classicPage(now);
    const row = (x) => `<a class="sec${x === now ? ' open' : ''}" href="#${x === now ? 'home' : x[0]}" aria-expanded="${x === now}" style="--c:${x[4]}"><span class="em" aria-hidden="true">${rowPic(x)}</span><span class="tx"><b>${esc(x[2])}</b><small>${esc(x[3])}</small></span><span class="chev" aria-hidden="true">⌄</span></a>`;
    // The holiday has its own button on top, and My Kitchen is the round button beside the title, as in Classic.
    if (!now) return `${topBar()}<div class="glam">${holidays()}${specials()}<div class="secs">${all.filter((x) => x[0] !== 'me' && x[5][0] !== 'holiday').map(row).join('')}</div>${spreadRow()}</div>${foot()}`;
    return `<h1 class="sr">${esc(now[2])}</h1><div class="secs one">${row(now)}</div><section class="panel" aria-label="${esc(now[2])}">${routes[route](arg)}</section><nav class="secs mini" aria-label="Everything else">${all.filter((x) => x !== now).map(row).join('')}</nav>`;
  }
  acts.nudge = (el) => { const s = el.parentNode.querySelector('.slide'); s.scrollBy({ left: +el.dataset.v * s.clientWidth * 0.85, behavior: glide() }); };

  function draw(keep) {
    const y = window.scrollY, m = $('#main');
    m.className = SHELL.includes(route) ? 'home' : '';
    const wait = !full && NEEDS.includes(route);
    m.innerHTML = wait ? page('One moment…', '<p class="muted">Bringing it from the kitchen.</p>') : SHELL.includes(route) ? onePage() : routes[route](arg);
    document.querySelectorAll('#tabs a').forEach((a) => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (after[route] && !wait) after[route](arg);
    foldBar(m);
    const title = $(SHELL.includes(route) && COMPACT ? '#main .sec.open b' : '#main h1'); document.title = (title && route !== 'home' ? titled(title.textContent.trim()) + ' · ' : '') + 'ButterLore';
    tickCountdowns();
    if (route === 'home') loadSpread();
    if (keep) window.scrollTo(0, y);
  }
  function go() {
    if (current) scrolls[current] = scrolls[current] === undefined ? window.scrollY : scrolls[current];
    let h = decodeURIComponent((location.hash || '#home').slice(1)), i = h.indexOf('/');
    route = i < 0 ? h : h.slice(0, i); arg = i < 0 ? '' : h.slice(i + 1);
    if (OLD[route]) route = OLD[route];
    if (!routes[route]) { route = 'home'; arg = ''; }
    if (K.leave) { K.leave(); K.leave = null; }
    if (TABS[route]) tab = TABS[route];
    closeSheet(); draw();
    const y = clicked || SHELL.includes(route) ? 0 : scrolls[location.hash] || 0;
    current = location.hash || '#home'; delete scrolls[current];
    window.scrollTo(0, y);
    if (clicked) $('#main').focus({ preventScroll: true });
    clicked = false;
  }

  /* Home */
  const hour = () => new Date().getHours();
  const hello = () => { const h = hour(); return h >= 5 && h < 12 ? 'Good morning, chef' : h >= 12 && h < 17 ? 'Good afternoon, chef' : h >= 17 && h < 22 ? 'Good evening, chef' : 'Late-night snack, chef?'; };
  const meal = () => { const h = hour(); return h >= 5 && h < 11 ? 0 : h >= 11 && h < 15 ? 1 : h >= 15 && h < 22 ? 2 : 3; };
  const MOOD = ['☕️🥞🍳', '🥗🌮🍜', '🍝🍷🔥', '🍿🍪🌙'];
  const MEALS = [['☕️ Breakfast ideas', (r) => r.course === 'Brunch' && r.minutes <= 40], ['🥗 Lunch in a hurry', (r) => /Main|Soup|Snack/.test(r.course) && r.minutes <= 25], ['🍝 Dinner tonight', (r) => r.course === 'Main'], ['🍿 Late-night snacks', (r) => /Snack|Dessert|Brunch/.test(r.course) && r.minutes <= 20]];
  const useSoon = (days) => S.pantry.filter((n) => { const d = daysLeft(n); return d != null && d < days; });
  const useItUp = () => { const soon = useSoon(5); return soon.length ? matches(4).filter((m) => m.r.ingredients.some((i) => soon.some((s) => s.includes(matchKey(i))))).slice(0, 10).map((m) => m.r) : []; };
  const timed = (t) => kitchen.filter((r) => t[3](r) && (r.course !== 'Drink' || t[0] === 'noCook'));
  const DATE = ['seared-scallops', 'steak-frites', 'shrimp-scampi', 'risotto-mushroom', 'cacio-e-pepe', 'coq-au-vin-blanc', 'miso-salmon', 'paella', 'penne-vodka', 'caprese-salad', 'bruschetta', 'gratin-dauphinois', 'haricots-verts', 'french-onion-soup', 'molten-chocolate-cakes', 'choc-strawberries', 'tiramisu', 'panna-cotta', 'mochi', 'lemon-olive-oil-cake', 'mango-sticky-rice', 'flan'];
  const dateNight = () => DATE.map(byId).filter((r) => r && !r.alcohol);
  const spotlight = () => pick(cuisines().filter((c) => kitchen.filter((r) => r.cuisine === c).length >= 4), 3);
  const barOn = () => setting('showBar', true) && setting('age21', false);
  const moment = () => D.history.filter((e) => e.date === dateKey(new Date()))[0] || pick(D.history, 1);
  const momentIsNew = () => { const e = moment(); return !!e.date && e.date === dateKey(new Date()) && e.date > setting('historySeen', ''); };

  // What should I make? One shelf at a time; the chips switch it.
  function pickList() {
    const c = spotlight(), t = timeOf(setting('homeTime', 'thirty')), m = MEALS[meal()], soon = useItUp();
    const have = matches(3).map((x) => x.r).filter((r) => !r.id.startsWith('web-') && m[1](r)).slice(0, 4);
    return [
      ['now', m[0].split(' ')[0], m[0].split(' ').slice(1).join(' '), C.tangerine, have.concat(rotate(kitchen.filter((r) => m[1](r) && !have.includes(r))).slice(0, 10))],
      soon.length ? ['useup', '⏰', 'Use it up', C.tomato, soon] : null,
      ['quick', '⏱️', 'By time', C.tangerine, rotate(timed(t)).slice(0, 14)],
      ['tonight', look(c).emoji, 'Tonight: ' + c, C.herb, kitchen.filter((r) => r.cuisine === c)],
      ['sweet', '🍰', 'Something sweet', C.berry, rotate(kitchen.filter((r) => r.course === 'Dessert'))],
      ['date', '💕', 'Date night', C.berry, dateNight()],
      barOn() ? ['bar', '🍸', 'Bar', C.teal, rotate(bar)] : null
    ].filter(Boolean);
  }
  routes.home = () => '';
  routes.picks = routes.meal = () => {
    const r = todaysRecipe(), l = recipeLook(r), all = pickList(), cur = all.find((x) => x[0] === setting('pick', 'now')) || all[0], t = setting('homeTime', 'thirty');
    return `<div class="stack tight"><a class="today gloss shade" href="#recipe/${r.id}" style="--c:${l.color}">${photo('recipe:' + r.id, true)}${pill("✨ Today's recipe")}<b>${esc(r.title)}</b><span class="pills">${pill('🕐 ' + mins(r.minutes))}${pill('🌎 ' + r.cuisine)}</span></a>
      <div class="chips swipe" role="group" aria-label="What are you in the mood for?">${all.map((x) => `<button class="chip" data-act="pick" data-v="${x[0]}" aria-pressed="${x === cur}" style="--c:${x[3]}"><span aria-hidden="true">${x[1]}</span>${esc(x[2])}</button>`).join('')}</div>
      ${cur[0] === 'quick' ? `<div class="times" role="group" aria-label="How much time you have">${TIMES.map((x) => `<button class="chip" data-act="hometime" data-v="${x[0]}" aria-pressed="${x[0] === t}">${x[1]}</button>`).join('')}</div>` : ''}
      ${grid(cur[4].map(recipeCard))}${cur[0] === 'date' ? `<a class="chip" style="--c:${C.berry}" href="#date">💗 Plan the whole night</a>` : ''}</div>`;
  };
  acts.pick = (el) => { setSetting('pick', el.dataset.v); draw(true); };
  acts.moodgo = (el) => { setSetting('pick', el.dataset.v); };
  document.addEventListener('submit', (e) => { const f = e.target.closest && e.target.closest('form.moodsearch'); if (!f) return; e.preventDefault(); state.cook.q = f.querySelector('input').value.trim(); location.hash = '#cook'; });
  let SPREAD = null;
  // One row to swipe. Every app with a page opens its own page; an app without one stays out until it has one.
  const fillSpread = () => {
    const box = $('#spreadHome'); if (!box || !SPREAD) return;
    // BrunchLore comes first and opens its own page; the list has its App Store address.
    const first = SPREAD.filter((x) => x.id === 'brunchlore-iphone').map((x) => ({ ...x, name: 'BrunchLore', emoji: '🥞', url: 'https://brunchlore.com/' }));
    box.innerHTML = first.concat(SPREAD.filter((x) => x.kind === 'lore' && x.id !== 'butterlore' && x.url)).map((x) => `<li><a href="${esc(x.url)}" style="--c:${esc(x.color || '#888')}"><span class="ic" aria-hidden="true">${esc(x.emoji || '')}${x.icon ? `<img src="${esc(x.icon.replace('https://brunchlore.com', ''))}" alt="" width="56" height="56" loading="lazy">` : ''}</span><b>${esc(x.name)}</b><small>${esc(x.blurb || '')}</small><small class="st">${x.status === 'live' ? 'Out now' : 'App coming soon'}</small></a></li>`).join('');
    box.parentNode.querySelectorAll('.nudge').forEach((b) => { b.style.visibility = box.scrollWidth > box.clientWidth + 4 ? '' : 'hidden'; });
    box.querySelectorAll('img').forEach((i) => i.addEventListener('error', () => i.remove())); // without a connection the emoji stays
  };
  const loadSpread = () => { if (SPREAD) return fillSpread(); fetch('/spread.json').then((r) => r.json()).then((d) => { SPREAD = d.items || []; fillSpread(); }).catch(() => {}); };
  acts.hometime = (el) => { setSetting('homeTime', el.dataset.v); draw(true); };

  const listPage = (title, list) => page(title, `<p class="small">${plural(list.length, 'recipe')}</p>` + grid(list.map(recipeCard)));
  routes.time = (id) => { const t = timeOf(id); return listPage(`${t[2]} ${t[0] === 'noCook' ? 'Leave the stove off' : t[1]}`, timed(t)); };
  routes.meal = () => {
    const m = MEALS[meal()], have = matches(3).map((x) => x.r).filter((r) => !r.id.startsWith('web-') && m[1](r)), rest = rotate(kitchen.filter((r) => m[1](r) && !have.slice(0, 4).includes(r)));
    return page(m[0], (have.length ? shelf('Close to what you have', '🧺', have.slice(0, 4).map(recipeCard), '#ideas') : '') + shelf("Today's picks", '✨', rest.slice(0, 8).map(recipeCard)) + `<a class="btn wide" style="--c:${C.plum}" href="#chef">👩‍🍳 Already cooking? Ask the chef</a>`);
  };
  routes.sweet = () => listPage('🍰 Something sweet', kitchen.filter((r) => r.course === 'Dessert'));
  routes.cuisine = (c) => listPage(look(c).emoji + ' ' + esc(c), kitchen.filter((r) => r.cuisine === c).sort((a, b) => a.title.localeCompare(b.title)));
  routes.cuisines = () => page('Cuisines', slide(cuisines().map((c) => { const f = pic('flag:' + c); return `<a class="stat" href="#cuisine/${enc(c)}" style="--c:${look(c).color}">${f ? `<img src="img/s/${f}" alt="" width="62" height="62" loading="lazy" style="border-radius:50%;object-fit:cover;margin:4px auto">` : `<span class="em" style="font-size:2.75rem">${look(c).emoji}</span>`}<b style="font-size:.9375rem;color:var(--ink)">${esc(c)}</b><small>${plural(kitchen.filter((r) => r.cuisine === c).length, 'recipe')}</small></a>`; }), 'Cuisines'));

  /* Cook */
  const COURSES = [['Main', '🍝', 'Mains', C.tomato], ['Side', '🥗', 'Sides', C.herb], ['Soup', '🍲', 'Soups', C.tangerine], ['Brunch', '🥞', 'Brunch', C.butterDeep], ['Snack', '🥟', 'Snacks', C.teal], ['Dessert', '🍰', 'Desserts', C.berry], ['Drink', '🥤', 'Drinks', C.sky], ['bar', '🍸', 'Bar 21+', C.plum]];
  function cookResults() {
    const c = state.cook, co = COURSES.find((x) => x[0] === c.course), t = c.time ? timeOf(c.time) : null;
    if (c.q) {
      const words = norm(c.q).split(/\s+/);
      const list = kitchen.concat(extras, barOn() ? bar : []).filter((r) => { const hay = (r.title + ' ' + r.cuisine + ' ' + r.course + ' ' + (r.diets || []).join(' ') + ' ' + r.ingredients.map((i) => i.name).join(' ')).toLowerCase(); return words.every((w) => hay.includes(w)); });
      return `<div class="head" style="--c:${C.butterDeep}"><h2>Results</h2><span class="n">${list.length}</span></div>` + (list.length ? pageOf(list) : '<div class="empty"><span class="em" aria-hidden="true">🔍</span><b>Nothing by that name yet.</b><p class="muted">Try one ingredient, like "lemon" or "beans".</p></div>');
    }
    if (c.course === 'bar') return barPage();
    const list = kitchen.filter((r) => r.course === c.course && (!c.cuisine || r.cuisine === c.cuisine) && (!t || t[3](r)));
    return `<div class="head" style="--c:${co[3]}"><h2>${co[2]}</h2><span class="n">${list.length}</span><label class="pill t">${t ? t[2] + ' ' + t[1] : '⏱️ Any time'} ▾<select data-change="cooktime" aria-label="Time you have"><option value="">Any time</option>${TIMES.map((x) => `<option value="${x[0]}"${x[0] === c.time ? ' selected' : ''}>${x[1]}</option>`).join('')}</select></label></div>` +
      (list.length ? pageOf(list) : '<div class="empty"><span class="em" aria-hidden="true">🍽️</span><b>Nothing fits that mix yet.</b><p class="muted">Try another cuisine or more time.</p></div>');
  }
  const pageOf = (list) => grid(list.map(recipeCard));
  function barPage() {
    if (!setting('age21', false)) return `<div class="empty"><span class="em" aria-hidden="true">🍸</span><h2>Are you 21 or older?</h2><p class="muted">This tab has recipes with alcohol.</p><button class="btn wide" style="--c:${C.plum};max-width:340px" data-act="age21">Yes, I'm 21+</button><p><button class="chip" style="--c:${C.plum}" data-act="hidebar">Not yet, hide this tab</button></p></div>`;
    const sec = (t, course, open) => { const l = bar.filter((r) => r.course === course); return fold(t, l.length, 'bar:' + course, grid(l.map(recipeCard)), open, C.plum); };
    return sec('🍹 Cocktails', 'Cocktail') + sec('🍷 Cooking with spirits', 'Cooking with spirits') + sec('🍯 Liqueur glazes', 'Liqueur glaze') + fold('Good to know', D.guides.filter((g) => g.group === 'Bar').length, 'bar:guides', grid(D.guides.filter((g) => g.group === 'Bar').map(guideTile)), false, C.plum);
  }
  routes.cook = (a) => {
    const c = state.cook; if (a === 'bar') { c.course = 'bar'; c.q = ''; }
    if (c.course === 'bar' && !setting('showBar', true)) c.course = 'Main';
    const saved = S.saved.map(byId).filter(Boolean), cl = c.cuisine ? look(c.cuisine) : { emoji: '🌎', color: C.butterDeep };
    return '' + `<div class="stack tight">
      <label class="find"><span aria-hidden="true">🔍</span><span class="sr">Search every recipe</span><input type="search" id="cookq" placeholder="Search every recipe" value="${esc(c.q)}" autocomplete="off" enterkeyhint="search" list="dishes">${mic()}</label>
      <div class="courses" role="group" aria-label="Course">${COURSES.filter((x) => x[0] !== 'bar' || setting('showBar', true)).map((x) => `<button class="course" data-act="course" data-v="${x[0]}" aria-pressed="${!c.q && c.course === x[0]}" style="--c:${x[3]}"><span class="em" aria-hidden="true">${x[1]}</span>${x[2]}</button>`).join('')}</div>
      <label class="pick" style="--c:${cl.color}"><span class="em" aria-hidden="true">${cl.emoji}</span><span><small>Cuisine</small><b>${esc(c.cuisine || 'Every cuisine')}</b></span><span aria-hidden="true">▾</span><select data-change="cuisine" aria-label="Cuisine"><option value="">Every cuisine</option>${cuisines().map((x) => `<option${x === c.cuisine ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
      <div id="results" class="stack tight">${cookResults()}</div>
      ${fold('Saved 💛', saved.length, 'cook:saved', saved.length ? grid(saved.map(recipeCard)) : '<p class="muted">Tap the heart on any recipe and it lands here.</p>', false)}
      ${fold('My recipes ✍️', S.mine.length, 'cook:mine', K.myRecipes(), false, C.berry)}
      ${fold('Web kitchen extras 🧈', extras.length, 'cook:extras', grid(extras.map(recipeCard)), false, C.teal)}</div>`;
  };
  after.cook = () => { $('#cookq').addEventListener('input', (e) => { state.cook.q = e.target.value; $('#results').innerHTML = cookResults(); foldBar($('#main')); document.querySelectorAll('.course').forEach((b) => b.setAttribute('aria-pressed', !state.cook.q && b.dataset.v === state.cook.course)); }); };
  acts.course = (el) => { Object.assign(state.cook, { course: el.dataset.v, q: '' }); draw(true); };
  acts.age21 = () => { setSetting('age21', true); draw(true); };
  acts.hidebar = () => { setSetting('showBar', false); state.cook.course = 'Main'; draw(true); toast('Hidden. You can turn it back on in settings.'); };

  /* One recipe */
  const infoFor = (i) => { const n = norm(i.name); return D.ingredients.find((x) => x.match.some((m) => n.includes(m))); };
  function swapsFor(r, i) {
    const k = matchKey(i), n = norm(i.name), own = (D.swaps.recipes[r.id] || {})[k]; if (own) return own;
    // The same rules as the app (Substitutions.swift): a swap that only works in cooking is not offered for baking, and the other way around.
    const keys = r.ingredients.map(matchKey), yeast = keys.includes('yeast'), baking = r.course === 'Dessert' || (keys.includes('flour') && (yeast || keys.some((x) => x.startsWith('baking'))));
    const fits = (g) => !(g.baking && !baking) && !(g.cooking && baking) && !(g.noYeast && yeast) && (!g.nameHas || new RegExp(g.nameHas, 'i').test(i.name)) && !(g.nameNot && new RegExp(g.nameNot, 'i').test(i.name));
    const list = [], w = (t, m) => new RegExp('\\b' + m.replace(/[^\p{L}\p{N} ]/gu, '\\$&') + '\\b', 'u').test(t);
    if (/peanut butter|butter lettuce|coconut cream|cream of|cream cheese/.test(n) && !D.swaps.groups.some((g) => g.match.includes(k))) return list;
    const exact = D.swaps.groups.filter((g) => g.match.includes(k)), any = (exact.length ? exact : D.swaps.groups.filter((g) => g.match.some((m) => w(k, m)))).filter(fits);
    any.slice(0, 1).forEach((g) => g.options.forEach((o) => { if (!list.some((x) => x.name === o.name)) list.push(o); }));
    return list;
  }
  routes.recipe = (id) => {
    const r = byId(id); if (!r) return page('Recipe', '<p>That recipe is not here. <a href="#cook">See every recipe</a>.</p>');
    if (r.alcohol && !setting('age21', false)) { state.cook.course = 'bar'; return page('Bar 21+', barPage()); }
    const l = recipeLook(r), key = 'recipe:' + r.id, sv = S.servings[r.id] || r.servings, saved = S.saved.includes(r.id), missing = r.ingredients.filter((i) => !haveIt(i)).length;
    const ing = `<div class="serv" style="--c:${l.color}">Servings<span><button class="step-btn" data-act="serv" data-v="-1" aria-label="Fewer servings">−</button>${sv}<button class="step-btn" data-act="serv" data-v="1" aria-label="More servings">+</button></span></div>` +
      r.ingredients.map((i, n) => { const has = haveIt(i), sw = swapsFor(r, i).length, inf = infoFor(i); return `<div class="ing"><span class="o${has ? ' on' : ''}">${has ? '✓<span class="sr">in your pantry</span>' : ''}</span><span class="nm">${esc(line(i, r.servings, sv))}</span>${inf ? `<a class="ib" href="#ingredient/${inf.id}" aria-label="About ${esc(inf.name)}">i</a>` : ''}${sw ? `<button class="ib" data-act="swap" data-n="${n}" aria-label="Swap ${esc(i.name)}">⇄</button>` : ''}</div>`; }).join('') +
      `<div class="pills" style="margin-top:14px"><button class="btn" style="--c:${C.herb}" data-act="shoprecipe" data-v="missing"${missing ? '' : ' disabled'}>🛒 ${missing ? 'Add ' + missing + ' missing to my list' : 'You have everything'}</button><button class="btn soft" style="--c:${C.herb}" data-act="shoprecipe" data-v="all">Add it all</button></div>`;
    const mainC = l.color;
    return `<header class="hero gloss${pic(key) ? ' shade' : ' solid'}" style="--c:${mainC}">${photo(key, true)}<div class="bar"><div>${back()}</div><div><button class="round" data-act="share" aria-label="Share">⇪</button><button class="round" data-act="heart" aria-pressed="${saved}" aria-label="Save this recipe">${saved ? '💛' : '♡'}</button></div></div>${pic(key) ? '' : `<span class="em" aria-hidden="true">${l.emoji}</span>`}<h1>${esc(r.title)}</h1><span class="pills">${pill('🕐 ' + mins(r.minutes))}${pill(look(r.cuisine).emoji + ' ' + r.cuisine)}${(r.diets || []).slice(0, 2).map((d) => pill('🌿 ' + d)).join('')}</span></header>${credit(key)}<p class="ownph"><label class="chip">📷 ${OWN[r.id] ? 'Change my photo' : 'Use my photo'}<input type="file" accept="image/*" data-change="ownphoto" hidden></label>${OWN[r.id] ? '<button class="chip" data-act="ownreset">↩ Back to the original photo</button><small>Your photo stays in this browser on this device.</small>' : ''}</p>
      <div class="stack tight recipe">${r.summary ? `<p>${esc(r.summary)}</p>` : ''}${r.joke ? `<p><em>Chef de Lore: “${esc(r.joke)}”</em></p>` : ''}${loreTease(r.id)}
      <div class="cookbar"><button class="btn wide" style="--c:${mainC}" data-act="cookmode">🔥 Let's cook, step by step</button></div>
      ${card('Ingredients', '🧺', C.herb, ing)}
      ${card('Steps', '👩‍🍳', C.tomato, `<ol class="steps" style="--c:${C.tomato}">${r.steps.map((s, i) => `<li><span class="num" aria-hidden="true">${i + 1}</span><div>${esc(s.text)}${s.timerMinutes ? `<br><button class="chip" style="--c:${C.tangerine};margin-top:6px" data-act="timer" data-v="${s.timerMinutes}">⏱ ${s.timerMinutes} min</button>` : ''}</div></li>`).join('')}</ol>`)}
      ${r.tips && r.tips.length ? card('Chef tips', '💡', C.butterDeep, r.tips.map((t) => `<p><b>${esc(t.style)}</b><br>${esc(t.tip)}</p>`).join('')) : ''}
      ${r.zeroProof ? card('Zero-proof swap', '🥤', C.teal, `<p>${esc(r.zeroProof)}</p>`) : ''}
      ${r.equipment && r.equipment.length ? card('Equipment', '🍳', C.sky, `<ul class="dots">${r.equipment.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>`) : ''}
      ${r.history ? card('The story', '📜', C.plum, `<p>${esc(r.history)}</p>`) : ''}
      ${r.sources && r.sources.length ? card('Sources', '🔎', C.berry, sources(r.sources)) : ''}
</div>`;
  };
  acts.serv = (el) => { const r = byId(arg); S.servings[r.id] = Math.min(24, Math.max(1, (S.servings[r.id] || r.servings) + +el.dataset.v)); keepFolds(() => draw(true)); };
  acts.heart = () => { const i = S.saved.indexOf(arg); if (i < 0 && !plus.fits(S.saved.length, FREE.saved, `You can keep ${FREE.saved} saved recipes free, and they all stay. Save as many as you like with Plus.`)) return; if (i < 0) S.saved.unshift(arg); else S.saved.splice(i, 1); save('saved', S.saved); keepFolds(() => draw(true)); toast(i < 0 ? 'Saved. Find it in Cook.' : 'Removed from Saved.'); };
  acts.ownreset = () => { ownDrop(arg).then(() => draw(true)); };
  acts.share = () => { const r = byId(arg); share(r.title + ' · ButterLore\nhttps://brunchlore.com/butterlore/kitchen/#recipe/' + r.id, 'Link copied.'); };
  acts.shoprecipe = (el) => { const r = byId(arg), n = shopRecipe(r, S.servings[r.id] || r.servings, el.dataset.v === 'missing'); toast('Added ' + plural(n, 'item') + ' to your shopping list'); };
  acts.timer = (el) => addTimer(+el.dataset.v, arg && byId(arg) ? byId(arg).title : '');
  acts.stoptimer = (el) => { timers.splice(+el.dataset.i, 1); tick(); };
  // Redraw a page without losing which cards were open.
  function keepFolds(fn) { const was = Array.from(document.querySelectorAll('#main details')).map((d) => d.open); fn(); document.querySelectorAll('#main details').forEach((d, i) => { if (was[i] !== undefined) d.open = was[i]; }); }
  acts.swap = (el) => {
    const r = byId(arg), i = r.ingredients[+el.dataset.n];
    sheet('Swap ' + esc(i.name.split(',')[0]), `<p class="small">Same dish, a different ingredient. The iPhone app rewrites the steps for you too.</p><div class="rows">${swapsFor(r, i).map((o) => `<div class="rowcard" style="--c:${C.herb}"><span class="fi" aria-hidden="true">${o.emoji}</span><span class="mid"><b>${esc(foodSentence(o.name))}</b><small>${esc(o.why)}</small>${(o.adds || []).length ? `<small>Add ${esc(o.adds.map((a) => [amount(a.amount), a.unit, a.name].filter(Boolean).join(' ') + (a.why ? ' ' + a.why : '')).join('; '))}.</small>` : ''}${o.temp ? `<i>Cook to ${o.temp}°F</i>` : ''}</span>${o.closest ? pill('Closest', 's', C.herb) : ''}${o.allergen ? pill('Has ' + o.allergen, 't', C.tomato) : ''}</div>`).join('')}</div>`);
  };
  const foodSentence = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  /* Step-by-step cook mode */
  let cooking = null, wake = null;
  function drawCook() {
    const r = cooking.r, i = cooking.i, last = i === r.steps.length - 1, s = r.steps[i], l = recipeLook(r);
    $('#cookMode').innerHTML = `<div class="cook" style="--c:${l.color}"><div class="bar"><div>${pill(`Step ${i + 1} of ${r.steps.length}`, 's', l.color)}</div><div><button class="round" data-act="ingsheet" aria-label="Ingredients">🧺</button><button class="round" data-act="endcook" aria-label="Close">✕</button></div></div><h2>${esc(r.title)}</h2><p class="txt" aria-live="polite">${esc(s.text)}</p>${s.timerMinutes ? `<p><button class="btn soft" style="--c:${C.tangerine}" data-act="timer" data-v="${s.timerMinutes}">⏱ Start ${s.timerMinutes} min</button></p>` : ''}<div class="timers" id="cookTimers" style="position:static;transform:none;margin:0 auto 14px"></div><div class="nav"><button class="btn soft" style="--c:${l.color}" data-act="cookstep" data-v="-1"${i ? '' : ' disabled'}>‹ Back</button>${last ? '<button class="btn" style="--c:' + C.herb + '" data-act="endcook" data-done="1">Done! 🎉</button>' : `<button class="btn" style="--c:${l.color}" data-act="cookstep" data-v="1">Next ›</button>`}</div></div>`;
    tick();
  }
  acts.cookmode = () => {
    cooking = { r: byId(arg), i: 0 }; $('#cookMode').showModal(); drawCook();
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { wake = w; }, () => {}); } catch (e) {}
  };
  acts.cookstep = (el) => { cooking.i += +el.dataset.v; drawCook(); };
  acts.endcook = (el) => { $('#cookMode').close(); if (el.dataset.done) toast('Nice work, chef. Enjoy it hot.'); };
  acts.ingsheet = () => { const r = cooking.r; sheet('Ingredients', `<ul class="dots">${r.ingredients.map((i) => `<li>${esc(line(i, r.servings, S.servings[r.id] || r.servings))}</li>`).join('')}</ul>`); };

  /* Pantry */
  const PMODES = [['pantry', '🧺', 'Pantry'], ['list', '📝', 'List'], ['stores', '🛒', 'Stores'], ['ideas', '✨', 'Ideas']];
  const pantryBar = (right) => `<div class="bar keep"><nav class="modes four" aria-label="Pantry">${PMODES.map((m) => `<a class="course" style="--c:${C.herb}" href="#${m[0]}"${route === m[0] ? ' aria-current="page"' : ''}>${m[1]} ${m[2]}</a>`).join('')}</nav>${right || ''}</div>`;
  function pantryRow(n) {
    const i = info(n), d = daysLeft(n), color = PLACE[i.loc][1];
    return `<button class="rowcard squish" data-act="editfood" data-v="${esc(n)}" style="--c:${color}"><span class="fi" aria-hidden="true">${foodEmoji(n, i.loc)}</span><span class="mid"><b>${esc(foodTitle(n))}</b>${i.qty ? `<small>${esc(foodSentence(i.qty))}</small>` : ''}${i.pun ? `<i>${esc(i.pun)}</i>` : ''}</span>${d == null ? '<span class="go" aria-hidden="true">›</span>' : `<span class="days" style="--d:${d < 0 ? '#a52e1b' : d < 3 ? '#c2412c' : d < 7 ? '#b86200' : '#2f8a3d'}">${d < 0 ? '!' : d}<em>${d < 0 ? 'past' : d === 1 ? 'day' : 'days'}</em></span>`}</button>`;
  }
  const PODCASTS = [['The Splendid Table', 'Recipes and stories', '🍽️', C.tomato, 'the-splendid-table-conversations-recipes-for-curious/id86997870'], ['Gastropod', 'Food science and history', '🔬', C.teal, 'gastropod/id918896288'], ['Milk Street Radio', 'Christopher Kimball', '🥛', C.sky, 'christopher-kimballs-milk-street-radio/id1158889592'], ['The Sporkful', 'For eaters, not foodies', '🥄', C.tangerine, 'the-sporkful/id350709629'], ['Good Food', 'KCRW', '🥕', C.herb, 'good-food/id73331041'], ['Proof', "America's Test Kitchen", '🧪', C.plum, 'proof/id1438546054']];
  routes.pantry = () => {
    const list = S.pantry.slice().sort((a, b) => { const x = daysLeft(a), y = daysLeft(b); return (x == null ? 1e6 : x) - (y == null ? 1e6 : y) || a.localeCompare(b); });
    const stat = (n, w, e, c, act) => `<button class="stat squish" ${act} style="--c:${c}"><span class="em" aria-hidden="true">${e}</span><b>${n}</b><small>${w}</small></button>`;
    const group = (p) => {
      const here = list.filter((n) => info(n).loc === p); if (!here.length) return '';
      const key = 'pantry:' + p, open = isOpen(key, false), col = PLACE[p][1];
      return `<section style="--c:${col}"><button class="shelfhead" style="width:100%;margin:0 0 6px;min-height:44px" data-act="shelf" data-v="${p}" aria-expanded="${open}"><h2 style="flex:none">${PLACE[p][0]} ${p}</h2><span class="n" style="font:900 1.125rem var(--round);color:color-mix(in srgb,var(--c) 45%,var(--ivory))">${here.length}</span>${open ? '' : `<span class="peek" aria-hidden="true">${Array.from(new Set(here.map((n) => foodEmoji(n, p)))).slice(0, 5).map((e) => `<span>${e}</span>`).join('')}</span>`}<span class="chev${open ? ' up' : ''}" aria-hidden="true">⌄</span></button>${open ? `<div class="rows two cap">${here.map(pantryRow).join('')}</div>` : ''}</section>`;
    };
    return pantryBar(`<button class="round fill" data-act="addfood" aria-label="Add food">+</button>`) + `<div class="stack tight">
      <div class="counts" style="grid-template-columns:repeat(3,1fr)">${stat(list.length, 'in stock', '🧺', C.herb, 'data-act="addfood"')}${stat(useSoon(3).length, 'use soon', '⏰', C.tomato, 'data-act="to" data-v="ideas"')}${stat(S.shop.filter((x) => !x.d).length, 'to buy', '📝', C.tangerine, 'data-act="to" data-v="list"')}</div>
      ${list.length ? Object.keys(PLACE).map(group).join('') : `<div class="empty"><span class="em" aria-hidden="true">🧺</span><h2>Empty pantry</h2><p class="muted">Add food and see what you can cook with it.</p><button class="btn" data-act="addfood">Add food</button></div>`}
      ${list.length ? banner('#ideas', '✨', 'Cook from what you have', 'Recipes that use your pantry', [C.berry, C.tangerine, C.plum]) : ''}
      ${fold('🎧 Listen while you cook', PODCASTS.length, 'pantry:podcasts', slide(PODCASTS.map((p) => tile(p[0], p[2], p[3], 'https://podcasts.apple.com/us/podcast/' + p[4], { ext: 1, note: p[1] }))), false, C.plum)}
      <p>${out('https://www.foodsafety.gov/keep-food-safe/foodkeeper-app', 'ⓘ How long does food keep?')}</p></div>`;
  };
  acts.shelf = (el) => { const k = 'pantry:' + el.dataset.v, was = isOpen(k, false); Object.keys(PLACE).forEach((p) => { S.folds['pantry:' + p] = false; }); S.folds[k] = !was; draw(true); };
  acts.to = (el) => { clicked = true; location.hash = el.dataset.v; };
  function foodSheet(name) {
    const editing = name != null, i = editing ? info(name) : { loc: 'Pantry' };
    const quick = editing ? '' : `<h3 style="margin:18px 0 8px">Tap to add a few at once</h3><div class="stack tight">${Object.entries(window.BL_GROUPS).map(([g, l], n) => card(g, ['🧊', '🥩', '🥕', '🥫', '🧂'][n] || '🍴', RAINBOW[n * 2 % 8], `<div class="chips">${l.map((x) => `<button class="chip" style="--c:${C.herb}" data-act="quickfood" data-v="${esc(x)}" aria-pressed="${S.pantry.includes(x)}">${foodEmoji(x)} ${esc(x)}</button>`).join('')}</div>`)).join('')}</div>`;
    sheet(editing ? 'Edit food' : 'Add food', `<form data-form="food" data-old="${editing ? esc(name) : ''}">
      <label class="field" for="foodname">Food</label><div class="line"><input id="foodname" name="name" required maxlength="60" autocomplete="off" list="foods" placeholder="Milk, basil, chicken thighs" value="${editing ? esc(foodTitle(name)) : ''}">${mic()}</div>
      <label class="field">Amount (optional)<input name="qty" maxlength="40" autocomplete="off" placeholder="1 carton" value="${esc(i.qty || '')}"></label>
      <label class="field">Kept in<select name="loc">${Object.keys(PLACE).map((p) => `<option${p === i.loc ? ' selected' : ''}>${p}</option>`).join('')}</select></label>
      <label class="field">Use by (optional)<input name="exp" type="date" value="${esc(i.exp || '')}"></label>
      <label class="field" for="foodpun">A fun note</label><div class="line"><input id="foodpun" name="pun" maxlength="60" autocomplete="off" value="${esc(i.pun || '')}"><button type="button" class="ib" style="--c:${C.tangerine};width:46px;height:46px;font-size:1.375rem" data-act="dice" aria-label="Another pun">🎲</button></div>
      <p style="margin-top:18px"><button class="btn wide" style="--c:${C.herb}">Save</button></p>${editing ? `<p class="pills"><button type="button" class="btn soft" style="--c:${C.tangerine}" data-act="usedup" data-v="${esc(name)}" data-buy="1">Used up, add to my list</button><button type="button" class="btn soft" style="--c:${C.tomato}" data-act="usedup" data-v="${esc(name)}">Remove</button></p>` : ''}</form>${quick}`);
    const f = $('#sheet form'); let touched = editing, lastKey;
    f.elements.name.addEventListener('input', () => {
      const n = norm(f.elements.name.value); if (!editing && n) f.elements.loc.value = guessPlace(n);
      if (touched) return; const hit = longest(Object.entries(D.tables.puns), n), k = hit ? hit[0] : '';
      if (!n) f.elements.pun.value = ''; else if (k !== lastKey || !f.elements.pun.value) f.elements.pun.value = pun(n); lastKey = k;
    });
    f.elements.loc.addEventListener('change', () => { touched = touched || false; });
    f.elements.pun.addEventListener('input', () => { touched = true; });
  }
  acts.addfood = () => foodSheet(null);
  acts.editfood = (el) => foodSheet(el.dataset.v);
  acts.dice = (el) => { const f = el.closest('form').elements; f.pun.value = pun(f.name.value, f.pun.value); };
  acts.quickfood = (el) => {
    const n = el.dataset.v, i = S.pantry.indexOf(n);
    if (i < 0) { S.pantry.push(n); S.info[n] = { loc: guessPlace(n), pun: pun(n) }; } else { S.pantry.splice(i, 1); delete S.info[n]; }
    el.setAttribute('aria-pressed', i < 0); savePantry(); draw(true);
  };
  acts.usedup = (el) => { const n = el.dataset.v; S.pantry = S.pantry.filter((x) => x !== n); delete S.info[n]; savePantry(); if (el.dataset.buy) addShop(n); closeSheet(); draw(true); toast(el.dataset.buy ? 'On your shopping list' : 'Removed'); };
  const forms = {
    food(f) {
      const n = norm(f.elements.name.value), old = f.dataset.old; if (!n) return;
      if (old) { S.pantry = S.pantry.filter((x) => x !== old); delete S.info[old]; }
      if (!S.pantry.includes(n)) S.pantry.push(n);
      S.info[n] = { loc: f.elements.loc.value, qty: f.elements.qty.value.trim(), exp: f.elements.exp.value, pun: f.elements.pun.value.trim() };
      savePantry(); closeSheet(); draw(true); toast(foodTitle(n) + ' is in your ' + f.elements.loc.value.toLowerCase());
    },
    shop(f) { addShop(f.elements.name.value); f.reset(); draw(true); $('#main form input').focus({ preventScroll: true }); }
  };

  /* Shopping list */
  const shopRows = (list) => `<div class="rows two">${list.map((x) => { const i = S.shop.indexOf(x); return `<button class="rowcard squish${x.d ? ' done' : ''}" data-act="tick" data-i="${i}" aria-pressed="${!!x.d}" style="--c:${C.tangerine}"><span class="tick${x.d ? ' on' : ''}" aria-hidden="true">${x.d ? '✓' : ''}</span><span class="fi" aria-hidden="true">${foodEmoji(x.n)}</span><span class="mid"><b>${esc(foodSentence(x.n))}</b>${x.detail ? `<small>${esc(x.detail)}</small>` : ''}</span></button>`; }).join('')}</div>`;
  routes.list = () => {
    const todo = S.shop.filter((x) => !x.d), done = S.shop.filter((x) => x.d), order = D.tables.aisles.map((a) => a[0]).concat('Other');
    const E = { Produce: '🥕', 'Dairy and eggs': '🥛', 'Meat and fish': '🍗', Bakery: '🥖', Pantry: '🥫', Frozen: '❄️', Other: '🧺' };
    return pantryBar(`<button class="round" data-act="sharelist" aria-label="Share my list"${todo.length ? '' : ' disabled'}>⇪</button>`) + `<div class="stack tight">
      <form class="line" data-form="shop"><input name="name" required maxlength="80" aria-label="Add an item" placeholder="Add an item" autocomplete="off" list="foods">${mic()}<button class="btn" style="--c:${C.tangerine}">Add</button></form>
      ${order.filter((a) => todo.some((x) => (x.aisle || aisle(x.n)) === a)).map((a, i) => { const l = todo.filter((x) => (x.aisle || aisle(x.n)) === a); return l.length ? fold(E[a] + ' ' + a, l.length, 'list:' + a, shopRows(l), !i && l.length < 6, C.tangerine) : ''; }).join('')}
      ${S.shop.length ? '' : '<div class="empty"><span class="em" aria-hidden="true">📝</span><h2>Your list is empty</h2><p class="muted">Add something above, or tap 🛒 on any recipe.</p></div>'}
      ${done.length ? fold('In the cart', done.length, 'list:done', shopRows(done) + `<p class="pills" style="margin-top:12px"><button class="btn" style="--c:${C.herb}" data-act="stock">🧺 Move to my pantry</button><button class="btn soft" style="--c:${C.tomato}" data-act="cleardone">Clear</button></p>`, false, C.herb) : ''}
      ${banner('#stores', '🛒', 'Find a store', 'Markets near you and online orders', [C.sky, C.teal, C.herb])}</div>`;
  };
  acts.tick = (el) => { const x = S.shop[+el.dataset.i]; x.d = !x.d; save('shop', S.shop); draw(true); };
  acts.cleardone = () => { S.shop = S.shop.filter((x) => !x.d); save('shop', S.shop); draw(true); };
  acts.stock = () => { let c = 0; S.shop.filter((x) => x.d).forEach((x) => { const n = norm(x.n.split(',')[0]); if (!S.pantry.includes(n)) { S.pantry.push(n); S.info[n] = { loc: guessPlace(n), pun: pun(n) }; } c++; }); savePantry(); acts.cleardone(); toast('Moved ' + plural(c, 'item') + ' to your pantry'); };
  acts.sharelist = () => share('Shopping list\n' + S.shop.filter((x) => !x.d).map((x) => '- ' + x.n + (x.detail ? ' (' + x.detail + ')' : '')).join('\n'), 'List copied.');

  /* Ideas */
  routes.ideas = () => {
    const all = matches(3), ready = all.filter((m) => !m.missing.length), near = all.filter((m) => m.missing.length);
    const row = (m) => { const l = recipeLook(m.r), p = pic('recipe:' + m.r.id); return `<a class="rowcard" href="#recipe/${m.r.id}" style="--c:${l.color}"><span class="fi" aria-hidden="true" style="overflow:hidden">${p ? `<img src="${picSrc(p)}" alt="" loading="lazy" style="width:48px;height:48px;object-fit:cover">` : l.emoji}</span><span class="mid"><b>${esc(m.r.title)}</b><small>${mins(m.r.minutes)} · ${m.missing.length ? 'Missing ' + esc(m.missing.map((i) => i.name.split(',')[0]).join(', ')) : 'You have everything'}</small></span><span class="go" aria-hidden="true">›</span></a>`; };
    const soon = useItUp();
    return pantryBar('') + `<div class="stack">
      ${soon.length ? shelf('Use it up', '⏰', soon.map(recipeCard)) : ''}
      ${ready.length ? fold('✅ Ready now', ready.length, 'ideas:ready', `<div class="rows two">${ready.slice(0, 20).map(row).join('')}</div>`, false, C.herb) : ''}
      ${near.length ? fold('🛒 Almost there', Math.min(20, near.length), 'ideas:near', `<div class="rows two">${near.slice(0, 20).map(row).join('')}</div>`, false, C.tangerine) : ''}
      ${all.length ? '' : `<div class="empty"><span class="em" aria-hidden="true">✨</span><h2>Nothing close yet</h2><p class="muted">Add a few more foods and ideas show up here.</p><button class="btn" data-act="addfood">Add food</button></div>`}
      ${card('Want more ideas?', '💬', C.plum, '<p>Copy a ready-made question with your pantry list and paste it into any AI assistant you already use. ButterLore does not send your list anywhere.</p><button class="btn" style="--c:' + C.plum + '" data-act="aiprompt">Copy the question</button>')}</div>`;
  };
  acts.aiprompt = () => copy('I have these ingredients at home: salt, pepper, oil, ' + S.pantry.join(', ') + '. Suggest three recipes I can make mostly from these, from different cuisines. For each, list any extra ingredients I would need, the steps, and safe internal cooking temperatures for any meat.', 'Copied. Paste it into your AI assistant.');

  /* ---------- one listener for the whole page ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a) { clicked = true; scrolls[current] = window.scrollY; if (a.getAttribute('href') === location.hash) { e.preventDefault(); window.scrollTo({ top: 0, behavior: glide() }); clicked = false; delete scrolls[current]; } }
    const el = e.target.closest('[data-act]'); if (el && !el.disabled && acts[el.dataset.act]) acts[el.dataset.act](el, e);
  });
  acts.back = () => { if (history.length > 1 && Object.keys(scrolls).length) history.back(); else { clicked = true; location.hash = tab === 'home' ? '#home' : '#' + tab; } };
  acts.close = closeSheet;
  $('#sheet').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeSheet(); });
  $('#cookMode').addEventListener('close', () => { $('#cookMode').innerHTML = ''; cooking = null; if (wake) { wake.release().catch(() => {}); wake = null; } });
  document.addEventListener('submit', (e) => { const f = e.target; if (f.dataset.form && forms[f.dataset.form]) { e.preventDefault(); forms[f.dataset.form](f); } });
  const changes = { cuisine: (v) => { Object.assign(state.cook, { cuisine: v, q: '' }); draw(true); }, cooktime: (v) => { state.cook.time = v; draw(true); } };
  changes.ownphoto = (v, el) => { const f = el.files && el.files[0], id = arg; if (!f) return; ownSave(id, f).then(() => draw(true), () => toast('That picture could not be used. Try another one.')); };
  document.addEventListener('change', (e) => { const k = e.target.dataset.change; if (k && changes[k]) changes[k](e.target.type === 'checkbox' ? e.target.checked : e.target.value, e.target); });
  // One button over every page with folding lists: it opens them all, or closes them all.
  const FOLDS = 'details,[data-act=shelf]', isUp = (x) => (x.matches('details') ? x.open : x.getAttribute('aria-expanded') === 'true');
  function foldLabel(root) { const b = root.querySelector('[data-act=folds]'); if (b) b.textContent = Array.from(root.querySelectorAll(FOLDS)).every(isUp) ? 'Collapse All' : 'Expand All'; }
  function foldBar(root) {
    const old = root.querySelector('.folds'), l = root.querySelectorAll(FOLDS); if (old) old.remove();
    if (l.length > 1) { const p = document.createElement('p'); p.className = 'folds'; p.innerHTML = '<button type="button" class="chip" data-act="folds"></button>'; (l[0].matches('details') ? l[0] : l[0].parentNode).before(p); foldLabel(root); }
  }
  let together = '';
  acts.folds = (el) => {
    const root = el.closest('#sheetIn') || $('#main'), up = !Array.from(root.querySelectorAll(FOLDS)).every(isUp), places = Array.from(root.querySelectorAll('[data-act=shelf]'));
    together = up ? location.hash || '#home' : '';
    places.forEach((x) => { S.folds['pantry:' + x.dataset.v] = up; }); if (places.length) keepFolds(() => draw(true));
    root.querySelectorAll('details').forEach((d) => { d.open = up; if (d.dataset.fold) S.folds[d.dataset.fold] = up; });
    foldLabel(root); const b = root.querySelector('[data-act=folds]'); if (b) b.focus({ preventScroll: true });
  };
  // Opening a fold closes the others beside it (unless all were opened together), so the page stays short. 'toggle' does not bubble, so listen on the way down.
  document.addEventListener('toggle', (e) => {
    const d = e.target; if (!d.matches) return;
    if (d.matches('#sheetIn details')) foldLabel($('#sheetIn'));
    if (!d.matches('#main details')) return;
    foldLabel($('#main'));
    if (d.dataset.fold) S.folds[d.dataset.fold] = d.open;
    if (d.open && together !== (location.hash || '#home')) Array.from(d.parentNode.children).forEach((x) => { if (x !== d && x.matches('details[open]')) x.open = false; });
  }, true);
  window.addEventListener('scroll', () => { $('#totop').hidden = window.scrollY < 900; }, { passive: true });
  $('#totop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: glide() }));
  window.addEventListener('hashchange', go);

  let counting = null;
  function tickCountdowns() {
    const els = document.querySelectorAll('[data-count]'); clearInterval(counting);
    if (els.length) { const f = () => els.forEach((el) => { el.innerHTML = K.countHTML(el.dataset.count); }); f(); counting = setInterval(f, 1000); }
  }

  const K = window.BLKitchen = {
    plus, FREE,
    $, esc, load, save, norm, enc, plural, apple, C, RAINBOW, D, S, setting, setSetting, look, pic, photo, pill, out, credit, sources, card, fold, recipeCard, tile, guideTile, grid, slide, shelf, banner, bar_, back, page, bloom, foot, mic,
    toast, copy, share, sheet, closeSheet, addTimer, clock, ring, routes, after, acts, forms, changes, draw, keepFolds, byId, dateKey, dayNumber, foodEmoji, foodTitle, matches, haveIt, swapsFor, addShop, shopRecipe, dateNight, recipeLook, mins, rotate, timed, timeOf, pantryBar, state,
    kitchen: () => kitchen, extras: () => extras, STAPLES, matchKey, amount,
    holidayNow: null, countHTML: () => '', myRecipes: () => '', leave: null
  };

  let base = [];
  // The app's timeline plus the daily moments that have unlocked so far.
  function today_(feed) {
    const day = dateKey(new Date()), seen = {};
    return base.concat(feed.items.filter((e) => e.date <= day)).filter((e) => !seen[e.title] && (seen[e.title] = 1)).sort((a, b) => (a.year || 0) - (b.year || 0) || a.title.localeCompare(b.title));
  }
  // Keeps the kitchen working without a connection. The small photos follow later, on Wi-Fi and when data saving is off.
  function offline() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then((reg) => {
      const net = navigator.connection || {}; if (net.saveData || net.type === 'cellular' || /2g|3g/.test(net.effectiveType || '')) return;
      const photos = Array.from(new Set(Object.values(D.pictures))).map((p) => 'img/s/' + p);
      setTimeout(() => reg.active.postMessage({ photos }), 4000);
    }).catch(() => {});
  }
  async function start() {
    const get = (u, o) => fetch(u, o).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
    try {
      Object.assign(D, await get('content/core.json?v=7'));
      base = D.history; D.history = today_({ items: [] });
      kitchen = D.recipes.filter((r) => !r.alcohol); bar = D.recipes.filter((r) => r.alcohol);
      extras = window.BL_RECIPES.filter((r) => WEB_ONLY[r.id]).map((r) => {
        const w = WEB_ONLY[r.id];
        return { id: 'web-' + r.id, title: r.name, cuisine: r.from, course: w[1], emoji: w[0], minutes: r.mins, servings: w[2], summary: '', diets: [], ingredients: r.needs.map((n) => ({ name: n, match: n })).concat((r.extras || []).map((n) => ({ name: n + ' (optional)', match: n }))), steps: r.steps.map((t) => ({ text: t, timerMinutes: window.BLFly.minutesIn(t)[0] })), sources: (r.source ? [{ title: r.source[0], url: r.source[1] }] : []).concat(r.card ? [{ title: 'The story behind it, a BrunchLore card', url: r.card }] : []) };
      });
      seedPantry();
      if (K.dress) K.dress();
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      await Promise.race([Promise.all([ownLoad(), get('content/lore.json?v=7').then((l) => { LORE = l; }).catch(() => {})]), new Promise((ok) => setTimeout(ok, 400))]);
      go();
      // Let the first screen finish before fetching the long text, unless this page needs it now.
      if (!NEEDS.includes(route)) await new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 1200 }) : setTimeout(ok, 300)));
      const [more, daily] = await Promise.all([get('content/more.json?v=12'), get('/butterlore/history.json').catch(() => ({ items: [] }))]);
      D.recipes.forEach((r) => Object.assign(r, more.recipes[r.id])); D.guides.forEach((g) => Object.assign(g, more.guides[g.id]));
      base.forEach((h) => { h.sources = more.history[h.title]; });
      const had = D.history.length; D.history = today_(daily);
      D.credits = more.credits; D.sites = more.sites; D.ingredients = more.ingredients; D.swaps = more.swaps;
      full = true; lists(); if (NEEDS.includes(route) || ((route === 'home' || route === 'learn') && had !== D.history.length)) draw(true);
    } catch (e) {
      console.error(e);
      if (current && !NEEDS.includes(route)) return;
      $('#main').innerHTML = '<h1 class="title">ButterLore</h1><p>The kitchen could not load. Check your connection, then <a href="">try again</a>.</p>';
    }
    offline();
  }
  // Every page, sheet and step is drawn into these, so the titles are set before anything shows.
  const drawn = new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(titles)));
  ['#main', '#sheetIn', '#cookMode'].forEach((s) => { const el = $(s); titles(el); drawn.observe(el, { childList: true, subtree: true }); });
  document.addEventListener('DOMContentLoaded', start);
})();
