// BloomLore web plant guide. Uses the same guide.json as the iPhone and iPad app. It does not track you or set cookies;
// your garden, log, riddle guesses and buyer state are kept in your own browser only.
(function () {
  const app = document.getElementById('app'), head = document.getElementById('head'), tabs = document.getElementById('tabs');
  // Data and photos live next to this script (bloomlore/guide/), wherever the page itself is served.
  const BASE = new URL('.', document.currentScript.src).href;
  // thumbs/ holds 320 px copies of photos/ for the plant list. A new plant without one yet shows its full photo.
  document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && /\/thumbs\/[^/]+\.webp$/.test(i.src)) i.src = i.src.replace('/thumbs/', '/photos/').replace('.webp', '.jpg'); }, true);
  let G = null, F = null, CRED = {}, L = null; // G: the light plant list. F: every plant's full pages, loaded after the first screen.

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  const CATS = { herb: 'Herbs', medicinal: 'Medicinal', vegetable: 'Vegetables', fruit: 'Fruits', flower: 'Flowers', houseplant: 'Houseplants', succulent: 'Succulents' };
  const list = a => (a && a.length) ? '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '';
  const fact = (k, v) => v ? `<div class="fact"><small>${esc(k)}</small>${esc(v)}</div>` : '';
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };

  // ---------- How-to links (same keyword map as the app's HowTo.swift) ----------
  const HOWTO = [[["fish emulsion", "compost tea", "fertiliz", "feed with", "feeding", "balanced organic"], "Feed it", "how to fertilize {p} plants organically"], [["top inch", "overwater", "water less", "stop watering", "soil an inch"], "Check soil moisture", "how to check soil moisture before watering plants"], [["soil ph", "ph;"], "Test soil pH", "how to test soil pH at home"], [["chelated iron"], "Chelated iron", "how to use chelated iron on plants"], [["epsom"], "Epsom salt", "how to use epsom salt on {p} plants"], [["water deeply", "water slowly", "water at the base", "deep and even", "water mornings"], "Water deeply", "how to water {p} plants deeply at the base"], [["mulch"], "Mulch", "how to mulch {p} plants"], [["shade"], "Shade cloth", "how to give garden plants afternoon shade"], [["flush"], "Flush the pot", "how to flush potted plant soil"], [["drainage"], "Improve drainage", "how to improve soil drainage for plants"], [["mushy roots", "root rot", "repot"], "Fix root rot", "how to save a plant from root rot and repot"], [["remove spotted", "remove infected", "remove badly", "damaged leaves", "remove dead", "leaves touching the soil"], "Remove bad leaves", "how to remove diseased leaves from {p} plants"], [["airflow"], "Improve airflow", "how to prune {p} for better airflow"], [["milk", "potassium bicarbonate", "powdery mildew"], "Treat mildew", "how to treat powdery mildew naturally"], [["downy mildew"], "Downy mildew", "how to treat downy mildew"], [["blight", "leaf spot"], "Treat leaf spot", "how to treat early blight on {p}"], [["hand-pick", "flashlight"], "Hand-pick pests", "how to hand pick garden pests at night"], [["bt ", "bt;", "bt.", "bacillus"], "Bt spray", "how to use Bt spray for caterpillars"], [["spray off", "spray of water", "rinse", "knock off"], "Hose off pests", "how to spray aphids off plants with water"], [["insecticidal soap"], "Insecticidal soap", "how to use insecticidal soap on plants"], [["neem"], "Neem oil", "how to use neem oil on plants safely"], [["humidity"], "Raise humidity", "how to raise humidity for plants"], [["grow light"], "Grow light", "how to set up a grow light for {p}"], [["more direct sun", "more light", "direct sun", "full sun"], "Find more sun", "how much sun does {p} need"], [["pinch flower", "bolting"], "Pinch flowers", "how to stop {p} from bolting"], [["sow a new round", "succession"], "Succession planting", "how to do succession planting"], [["bone meal"], "Bone meal", "how to use bone meal fertilizer"], [["nights under", "frost", "cold"], "Protect from cold", "how to protect plants from cold nights"], [["weed killer", "herbicide"], "Herbicide damage", "herbicide drift damage on plants what to do"], [["stake", "cage"], "Stake or cage", "how to stake or cage {p}"], [["prune", "pruning", "sucker"], "Prune", "how to prune {p}"], [["pinch"], "Pinch back", "how to pinch back {p}"], [["plant deep"], "Plant deep", "how to plant {p} deep"], [["blossom-end rot", "blossom end rot"], "Blossom-end rot", "how to prevent blossom end rot"], [["identify the pest", "pests", "insects"], "Identify pests", "common {p} pests and how to identify them"], [["lady beetle", "ladybug"], "Attract ladybugs", "how to attract ladybugs to your garden"], [["companion", "trap crop"], "Companion plants", "companion plants for {p}"], [["compost"], "Add compost", "how to add compost to garden soil"]];
  function howtoTopics(text, plantName) {
    const t = ' ' + String(text).toLowerCase() + ' ', pn = plantName ? plantName.toLowerCase() : 'garden', out = [];
    for (const [keys, label, q] of HOWTO) {
      if (keys.some(k => t.includes(k))) { const query = q.replace('{p}', pn); if (!out.some(o => o.query === query)) out.push({ label, query }); if (out.length === 3) break; }
    }
    if (!out.length) out.push({ label: 'How to do this', query: 'how to ' + String(text).split(/[.;:]/)[0].split(' ').slice(0, 8).join(' ').toLowerCase() + ' ' + pn });
    return out;
  }
  const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
  const wh = q => 'https://www.wikihow.com/wikiHowTo?search=' + encodeURIComponent(q);
  function howto(text, plantName) {
    const ts = howtoTopics(text, plantName);
    return `<a class="howtext" href="${yt(ts[0].query)}" target="_blank" rel="noopener">${esc(text)}</a><span class="howto">${ts.map(x =>
      `<a href="${yt(x.query)}" target="_blank" rel="noopener">&#9654; ${esc(x.label)}</a><a href="${wh(x.query)}" target="_blank" rel="noopener">Steps</a>`).join('')}</span>`;
  }
  const howList = (a, plantName) => (a && a.length) ? '<ul class="howlist">' + a.map(x => `<li>${howto(x, plantName)}</li>`).join('') + '</ul>' : '';

  // ---------- Garden: the app's first tab. Plants and care entries stay in this browser. ----------
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  let garden = load('bl.garden', []), logs = load('bl.logs', []);
  const saveAll = () => { store.set('bl.garden', JSON.stringify(garden)); store.set('bl.logs', JSON.stringify(logs)); };
  const byId = id => G.plants.find(p => p.id === id);
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const thumb = (id, size) => `<img src="${BASE}thumbs/photo-${id}.webp" alt="" loading="lazy" decoding="async" width="${size}" height="${size}">`;
  const find = s => { const n = norm(s); return n && (G.plants.find(p => [p.common, ...p.aliases].some(a => norm(a) === n)) || G.plants.find(p => norm(p.common).startsWith(n)) || (n.length > 3 && G.plants.find(p => [p.common, p.scientific, ...p.aliases].some(a => norm(a).includes(n))))); };
  const names = () => { if (document.getElementById('names')) return; const d = document.createElement('datalist'); d.id = 'names'; d.innerHTML = G.plants.map(p => `<option value="${esc(p.common)}">`).join(''); document.body.appendChild(d); };
  const LOGS = { water: ['', 'Watering'], sun: ['', 'Direct sunlight'], rain: ['', 'Rain'], weather: ['', 'Weather'], soil: ['', 'Soil test'], fertilizer: ['', 'Fertilizer'], pest: ['', 'Treatment'], prune: ['', 'Pruning'], harvest: ['', 'Harvest'], observation: ['', 'Observation'] };
  const addLog = (plant, type, note) => { logs.unshift({ d: today(), p: plant, t: type, n: note || '' }); logs = logs.slice(0, 2000); saveAll(); };
  // BloomLore Plus: the same free amounts as the iPhone app (Plus.swift). Paid through Stripe on the web (/assets/lore-plus.js).
  // Plants already in the garden are never taken away. Plant safety, care plans, the gallery and the riddle never count.
  const FREE = { garden: 12, logs: 15, checks: 3, stories: 10 };
  const plus = window.LorePlus ? window.LorePlus.app('bloomlore') : { limited: () => false, use: () => true, fits: () => true, open() { } };
  const gardenFits = id => garden.includes(id) || plus.fits(garden.length, FREE.garden, `Your free garden holds ${FREE.garden} plants, and everything in it stays. Add as many as you like with Plus.`);
  const mayLog = () => plus.use('log', FREE.logs, `That was your ${FREE.logs} free care logs for today. They come back at midnight.`);
  const mayCheck = () => plus.use('check', FREE.checks, `That was your ${FREE.checks} free health checks for today. They come back at midnight.`);
  const wateredToday = id => logs.some(l => l.p === id && l.t === 'water' && l.d === today());
  function say(msg) {
    let t = document.querySelector('.toast'); if (t) t.remove();
    t = document.createElement('p'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; (sheet || document.body).appendChild(t); setTimeout(() => t.remove(), 2400);
  }
  const fold = (title, body, open) => `<details class="fold"${open ? ' open' : ''}><summary>${title}</summary><div>${body}</div></details>`;

  // ---------- Pieces shared by every screen ----------
  const wide = matchMedia('(min-width:760px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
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
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
  const eye = s => `<span class="eye">${esc(s)}</span>`;
  const when = d => new Date(d + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const FIELDS = { water: ['Amount (oz)', 'Method'], sun: ['Hours of direct sun'], rain: ['Rainfall (in)'], weather: ['High (°F)', 'Low (°F)', 'Conditions'], soil: ['pH', 'Moisture %', 'Nitrogen (ppm)', 'Phosphorus (ppm)', 'Potassium (ppm)'], fertilizer: ['Product', 'Amount'], pest: ['Product or method', 'Target pest or disease'], prune: ['What was cut'], harvest: ['Amount harvested (oz)'], observation: [] };
  const HINTS = { Method: ['At the base', 'Drip', 'Watering can', 'Hose', 'Bottom watering'], Conditions: ['Sunny', 'Partly cloudy', 'Cloudy', 'Rain', 'Windy'], Product: ['Compost', 'Compost tea', 'Fish emulsion', 'Balanced organic'], 'Product or method': ['Neem oil', 'Insecticidal soap', 'Hand picking', 'Water spray'], 'Target pest or disease': ['Aphids', 'Spider mites', 'Whiteflies', 'Slugs', 'Powdery mildew'], 'What was cut': ['Dead leaves', 'Top growth', 'Suckers', 'Spent flowers'] };

  // Sideways pages with dots, so a long list never turns into a long scroll.
  function pager(cells, per, cls) {
    const n = Math.max(1, Math.ceil(cells.length / per)); let h = '';
    for (let i = 0; i < n; i++) h += `<div class="page">${cells.slice(i * per, i * per + per).join('')}</div>`;
    return `<div class="pager ${cls || ''}"><div class="pages" tabindex="0">${h}</div>${n > 1 ? `<div class="pg"><button data-go="-1" aria-label="Previous page">${ic('left')}</button><span class="at" aria-live="polite">${dots(0, n)}</span><button data-go="1" aria-label="Next page">${ic('right')}</button></div>` : ''}</div>`;
  }
  const dots = (i, n) => n <= 9 ? Array.from({ length: n }, (_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('') : `<b>${i + 1}</b> of ${n}`;
  document.addEventListener('scroll', e => { const x = e.target; if (!x.classList || !x.classList.contains('pages')) return; const at = x.parentNode.querySelector('.at'); if (!at) return; const n = x.children.length, i = Math.round(x.scrollLeft / x.clientWidth); if (at.dataset.i !== String(i)) { at.dataset.i = i; at.innerHTML = dots(Math.min(i, n - 1), n); } }, { capture: true, passive: true });
  // How much room is left before the page would scroll past about two inches.
  const LIMIT = 170;
  const foot = document.querySelector('.legal'), short = () => window.innerHeight < 790;
  const room = () => window.innerHeight + LIMIT - (foot.offsetHeight ? foot.getBoundingClientRect().bottom + window.scrollY : document.documentElement.scrollHeight);
  const perPage = (h, rows, max) => Math.max(1, Math.min(max, rows + Math.floor(room() / h)));

  // ---------- Sheets: slide up on a phone, sit in the middle on a wide screen ----------
  let sheet = null, after = null;
  function openSheet(title, html, opt) {
    opt = opt || {};
    if (sheet) { sheet.querySelector('.stitle').textContent = title; const b = sheet.querySelector('.sbody'); b.innerHTML = html; b.scrollTop = 0; opt.wire && opt.wire(b); return; }
    const d = sheet = document.createElement('dialog'); d.className = 'sheet'; d.setAttribute('aria-label', title);
    d.innerHTML = `<div class="shead"><i class="grab"></i><b class="stitle">${esc(title)}</b><button class="done">Done</button></div><div class="sbody">${html}</div>`;
    document.body.appendChild(d); d.showModal(); document.documentElement.classList.add('held');
    try { history.pushState({ sheet: 1 }, ''); } catch (e) { }
    d.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.done')) { closeSheet(); return; } const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); closeSheet(a.getAttribute('href')); return; } act(e); });
    const h = d.querySelector('.shead'); let y0 = null, dy = 0; // drag down to close, as on the phone
    h.addEventListener('pointerdown', e => { if (e.target.closest('button') || wide.matches) return; y0 = e.clientY; h.setPointerCapture(e.pointerId); d.style.transition = 'none'; });
    h.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); d.style.transform = `translateY(${dy}px)`; });
    const up = () => { if (y0 === null) return; y0 = null; d.style.transition = ''; if (dy > 90) closeSheet(); else d.style.transform = ''; dy = 0; };
    h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    opt.wire && opt.wire(d.querySelector('.sbody'));
  }
  function closeSheet(go) { after = go || null; if (history.state && history.state.sheet) history.back(); else dropSheet(); }
  function dropSheet() {
    const d = sheet; if (!d) return; sheet = null; document.documentElement.classList.remove('held');
    d.classList.add('out'); d.style.transform = ''; setTimeout(() => { d.close(); d.remove(); }, calm.matches ? 0 : 230);
    if (after) { const g = after; after = null; if (location.hash === g) route(); else location.hash = g; }
  }
  window.addEventListener('popstate', () => { if (sheet) dropSheet(); });

  // Turns a run of cards into rows. The first card is open on the page; the others open as a sheet, or beside the list on a wide screen.
  let stack = [], picked = 0;
  function cards(html, wire) {
    const t = document.createElement('template'); t.innerHTML = html;
    stack = [...t.content.children].filter(c => c.classList.contains('card')).map(c => { const h = c.querySelector('h2'), title = h.textContent; h.remove(); const x = c.querySelector('.fact') || c.querySelector('p, li, select ~ *') || c, s = x.className === 'fact' ? [...c.querySelectorAll('.fact')].map(f => f.lastChild.textContent).join(' · ') : x.innerHTML.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, '’').replace(/&quot;/g, '"'); return { title, body: c.innerHTML, warn: c.classList.contains('warn'), say: s.replace(/\s+/g, ' ').trim().slice(0, 110), wire }; });
    picked = 0;
    return wide.matches ? `<div class="crows">${stack.map(crow).join('')}</div>` : `<section class="card lead"><h2>${esc(stack[0].title)}</h2><div class="cap">${stack[0].body}</div></section><div id="rest"></div>`;
  }
  const crow = (c, i) => `<button class="crow" data-card="${i}"${wide.matches ? ` aria-pressed="${i === 0}"` : ''}><span><b>${esc(c.title)}</b><small>${esc(c.say)}</small></span>${ic('right')}</button>`;
  function rest() { // phone: the other cards, as many on each page as the screen has room for
    const box = document.getElementById('rest'); if (!box || stack.length < 2) return;
    const cells = stack.slice(1).map((c, i) => crow(c, i + 1)); box.innerHTML = pager(cells, 2, 'rows'); const n = perPage(66, 2, 8); if (n > 2) box.innerHTML = pager(cells, n, 'rows');
  }
  const pane = () => wide.matches ? `<section class="card pane${stack[0].warn ? ' warn' : ''}"><h2>${esc(stack[0].title)}</h2><div class="cap">${stack[0].body}</div></section>` : '';
  function openCard(i, btn) {
    const c = stack[i], box = app.querySelector('.pane');
    if (!box) { openSheet(c.title, `<div class="read">${c.body}</div>`, { wire: c.wire }); return; }
    picked = i; app.querySelectorAll('.crow').forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
    box.classList.toggle('warn', !!c.warn); box.innerHTML = `<h2>${esc(c.title)}</h2><div class="cap">${c.body}</div>`; fit(); c.wire && c.wire(box);
  }
  // Gives a scrolling box the height that is left on the screen.
  function fit() {
    app.querySelectorAll('.pane .cap').forEach(b => { b.style.maxHeight = '0px'; const h = room() + b.closest('.split').clientHeight - b.closest('.pane').clientHeight; b.style.maxHeight = Math.max(200, h) + 'px'; });
    app.querySelectorAll('.lead .cap').forEach(b => { b.style.maxHeight = (short() ? 150 : 250) + 'px'; rest(); const more = room(); if (more > 0) b.style.maxHeight = b.clientHeight + more + 'px'; b.parentNode.classList.toggle('more', b.scrollHeight > b.clientHeight + 2); });
  }

  const big = (t, right) => `<header class="big"><h1>${t}</h1>${right || ''}</header>`;
  function banner(ids, over, title, sub, stats) {
    ids = [...new Set(ids)].filter(byId).slice(0, wide.matches ? 6 : 3);
    return `<section class="banner"><div class="strip">${ids.map(id => thumb(id, 220)).join('')}</div><div class="btext"><div>${eye(over)}<h2>${esc(title)}</h2><p>${esc(sub)}</p></div><div class="nums">${stats.map(([k, v]) => `<span><b>${v}</b>${k}</span>`).join('')}</div></div></section>`;
  }
  function bar(o) { // the navigation bar: a back button and small title on inner pages, large title on tabs
    head.classList.toggle('inner', !!o.back); head.dataset.t = o.title || '';
    head.querySelector('.back').hidden = !o.back; if (o.back) head.querySelector('.back').href = o.back;
    head.querySelector('.ttl').textContent = o.title || ''; head.querySelector('.acts').innerHTML = o.acts || '';
    document.title = o.doc || `${o.title} · BloomLore`;
  }

  // ---------- Garden ----------
  const mineNow = () => garden.map(byId).filter(Boolean);
  const tryThese = n => { const out = []; for (let i = 0; out.length < n && i < 60; i++) { const p = G.plants[(day * 11 + i * 17) % G.plants.length]; if (!garden.includes(p.id) && !out.includes(p)) out.push(p); } return out; };
  function mosaic(n) { const ids = [...new Set(garden.filter(byId))]; for (let s = day, i = 0; ids.length < n && i < 200; i++) { s = (s * 1103515245 + 12345) % 2147483648; const id = G.plants[Math.floor(s) % G.plants.length].id; if (!ids.includes(id)) ids.push(id); } return ids.slice(0, n); }
  const task = p => { const ok = wateredToday(p.id); return `<div class="task${ok ? ' done' : ''}"><button class="tick" data-water="${p.id}" ${ok ? 'disabled' : ''} aria-label="${ok ? 'Watered' : 'Log watering for'} ${esc(p.common)}">${ic('check')}</button><a href="#/plant/${p.id}/care"><b>${ok ? 'Watered' : 'Check'} ${esc(p.common)}</b><small>${ok ? 'Logged for today' : 'Feel the soil, then tap the circle once you water'}</small></a>${ic('right')}</div>`; };
  function sky() {
    const h = new Date().getHours(), night = h < 5 || h >= 19;
    return `<section class="sky${night ? ' night' : ''}"><svg viewBox="0 0 360 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g class="orb" transform="translate(288 50)">${night ? '<circle r="20" fill="#fff" opacity=".9"/>' : `<g class="rays">${Array.from({ length: 12 }, (_, i) => `<rect x="30" y="-3" width="18" height="6" rx="3" fill="#ffd60a" opacity=".9" transform="rotate(${i * 30})"/>`).join('')}</g><circle r="24" fill="#ffd60a"/>`}</g>${night ? Array.from({ length: 14 }, (_, i) => `<circle class="star" style="animation-delay:${-i * .4}s" cx="${(i * 73 % 100) * 3.6}" cy="${i * 37 % 60 * 1.5}" r="1.300" fill="#fff"/>`).join('') : ''}<g class="cloud" fill="#fff" opacity=".6"><circle cx="180" cy="98" r="20"/><circle cx="203" cy="88" r="26"/><circle cx="230" cy="98" r="20"/></g><g class="cloud b" fill="#fff" opacity=".5"><circle cx="260" cy="112" r="18"/><circle cx="282" cy="102" r="24"/><circle cx="308" cy="112" r="18"/></g><path d="M0 133Q162 94 360 122V170H0z" fill="#5c9e61"/><path d="M0 153Q216 126 360 146V170H0z" fill="#38784a"/>${Array.from({ length: 9 }, (_, i) => `<g class="sprout" style="animation-delay:${-i * .5}s;transform-origin:${29 + i * 38}px 149px"><path d="M${29 + i * 38} 149v-16" stroke="#265933" stroke-width="2"/><ellipse cx="${29 + i * 38}" cy="131" rx="6" ry="4" fill="#6bbf66"/>${i % 3 ? '' : `<circle cx="${29 + i * 38}" cy="125" r="4" fill="#ff5d7d"/>`}</g>`).join('')}</svg><div>${eye('Your garden’s weather')}<h3>${night ? 'Good night, garden.' : 'Sunny days ahead?'}</h3><p>The app shows your town’s live forecast here.</p></div></section>`;
  }
  const potd = () => { const p = G.plants[day % G.plants.length]; return `<a class="potd" href="#/plant/${p.id}">${thumb(p.id, 320)}<span>${eye('Plant of the day')}<b class="ser">${esc(p.common)}</b><i>${esc(p.scientific)}</i><span class="tip">Tip: ${esc(p.tip || '')}</span></span></a>`; };
  function loreToday() {
    if (!L) return `<div class="lotd">${eye('Lore of the day')}</div>`;
    const o = L.origins[day % L.origins.length], id = (o.plants || []).find(byId);
    return `<button class="lotd" data-lotd>${id ? thumb(id, 180) : ''}<span>${eye('Lore of the day')}<b class="ser">${esc(o.name)}</b><em>From: ${esc(o.parents)}</em><span class="tip">${esc(o.story)}</span></span></button>`;
  }
  const riddleCard = () => `<a class="promo" href="#/riddle"><span class="em">🕵️‍♀️</span><span><b class="ser">Mimi vs. the Garden #${day - RIDDLE0 + 1}</b><small>Today’s mystery plant. Five clues, one guess at a time.</small></span>${ic('right')}</a>`;
  const healthCard = () => `<a class="promo warm" href="#/health"><span class="em">🩺</span><span><b class="ser">Leaves looking off?</b><small>Tick what you see for a score and likely fixes.</small></span>${ic('right')}</a>`;
  const sister = () => `<a class="promo plain" href="/butterlore/"><span class="em">🧈</span><span><b class="ser">Cook what you grow</b><small>ButterLore, from the BrunchLore family.</small></span>${ic('right')}</a>`;
  function gardenPage() {
    const h = new Date().getHours(), hi = h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening', W = wide.matches;
    const mine = mineNow(), due = mine.filter(p => !wateredToday(p.id)), n = mine.length, acts = `<span class="acts"><button class="round" data-open="settings" aria-label="Settings">${ic('gear')}</button><button class="round go" data-open="add" aria-label="Add a plant">${ic('plus')}</button></span>`;
    bar({ title: 'My garden', doc: 'BloomLore plant guide' });
    const cols = W ? 7 : 4, order = [...due, ...mine.filter(p => wateredToday(p.id))], cap = W ? 4 : short() ? 1 : 2;
    const tasks = n ? `<section class="today"><h3>Today <small>${n - due.length} of ${n} done</small></h3>${order.slice(0, cap).map(task).join('')}${n > cap ? `<button class="link" data-open="tasks">Show all ${n}</button>` : ''}</section>`
      : `<section class="empty">${ic('leaf')}<b>Your garden is empty</b><p>Add a plant by name for its care plan, harvest timeline, chemistry, history and market guide. <strong>On Android or a Chromebook? Use it right here, free to start.</strong></p><button class="primary" data-open="add">Add a plant</button></section>`;
    const card = p => `<a class="pcard" href="#/plant/${p.id}">${thumb(p.id, 44)}<em class="pill${wateredToday(p.id) ? '' : ' warn'}">${wateredToday(p.id) ? 'Watered' : 'Check soil'}</em><b>${esc(p.common)}</b><i>${esc(p.scientific)}</i></a>`;
    const sug = p => `<button class="pcard sug" data-add="${p.id}">${thumb(p.id, 44)}${ic('plus')}<small>Try growing</small><b>${esc(p.common)}</b></button>`;
    const shelf = `<section class="mine"><h3>${n ? 'Plants' : 'Try growing'}</h3><div class="shelf">${mine.map(card).join('')}${tryThese(Math.max(3, (W ? 8 : 6) - n)).map(sug).join('')}</div></section>`;
    const col = `<section class="collage"><div class="mosaic">${mosaic(cols * 2).map(id => thumb(id, 160)).join('')}</div><div class="ctext">${eye(new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }))}<h2>${hi}, grower.</h2><p><span>${n ? `${n} plant${n === 1 ? '' : 's'} growing · ${due.length ? `${due.length} thing${due.length === 1 ? '' : 's'} to do today` : 'everything’s done for today'}.` : `Start your garden with any of ${G.plants.length} plants.`}</span><button class="primary" data-open="add">${ic('plus')}${W ? 'Add a plant' : 'Add'}</button></p></div></section>`;
    app.innerHTML = big('My garden', acts) + col + (W ? `<div class="two"><div>${tasks}${shelf}<div id="lotd">${loreToday()}</div></div><div>${sky()}${potd()}${riddleCard()}${healthCard()}${sister()}</div></div>`
      : tasks + shelf + pager([sky(), potd(), `<div id="lotd">${loreToday()}</div>`, `<div class="pair">${riddleCard()}${healthCard()}</div>`, `<div class="pair">${sister()}<button class="promo plain" data-open="settings"><span class="em">📱</span><span><b class="ser">BloomLore for iPhone and iPad</b><small>In review now, coming soon to the App Store.</small></span>${ic('right')}</button></div>`], 1, 'day'));
  }
  const openers = {
    tasks: () => openSheet('Today', `<div class="today">${mineNow().map(task).join('')}</div>`),
    add: () => {
      names();
      const hits = q => { const f = norm(q); return (f ? G.plants.filter(p => [p.common, p.scientific, ...p.aliases].some(x => norm(x).includes(f))) : tryThese(12)).slice(0, 24).map(p => `<button class="hit" data-${garden.includes(p.id) ? 'none' : 'add'}="${p.id}">${thumb(p.id, 40)}<span><b>${esc(p.common)}</b><i>${esc(p.scientific)}</i></span>${ic(garden.includes(p.id) ? 'check' : 'plus')}</button>`).join('') || `<p class="muted">“${esc(q)}” isn’t in the free guide yet. New plants are added with every update.</p>`; };
      openSheet('Add a plant', `<label class="find">${ic('search')}<input id="aq" type="search" list="names" placeholder="Plant name" aria-label="Plant name" autocomplete="off"></label><div class="hits" id="ah">${hits('')}</div>`, { wire: b => { const q = b.querySelector('#aq'); q.addEventListener('input', () => { b.querySelector('#ah').innerHTML = hits(q.value); }); } });
    },
    settings: () => {
      const go = (e, t, s, a) => `<${a.startsWith('data') ? 'button ' + a : `a href="${a}"`} class="set"><span class="em">${e}</span><span><b>${t}</b><small>${s}</small></span>${ic('right')}</${a.startsWith('data') ? 'button' : 'a'}>`, now = store.get('bl.palette') || 'moss';
      openSheet('Settings', `<h3>Look</h3><div class="pals">${[['moss', 'Moss & Pollen', '#EEF1EA', '#2D6446'], ['glass', 'Greenhouse Glass', '#F3F6F7', '#1F5F70'], ['night', 'Night Garden', '#0B110D', '#74C497']].map(([k, l, a, b]) => `<button data-pal="${k}" aria-pressed="${k === now}"><i style="background:${a}"><u style="background:${b}"></u></i>${l}</button>`).join('')}</div>
        <h3>BloomLore</h3><div class="group">${go('📱', 'The app', 'iPhone, iPad and Apple Watch, coming soon', '#/app')}${go('🩺', 'Plant health check', 'A score, likely causes and fixes', '#/health')}${go('🛟', 'Support', 'Help, and how to write to us', 'support/')}${go('🔒', 'Privacy', 'Your garden and log stay in this browser', 'privacy/')}${go('📷', 'Photo credits', 'Thank you to every photographer', '#/credits')}</div>
        <h3>Family</h3><div class="group">${go('🥞', 'The BrunchLore family', 'See every -Lore app on The Spread', '/')}${go('🧈', 'ButterLore', 'Cook what you grow', '/butterlore/')}</div>
        <p class="muted fine">For information and history only, not medical advice. Talk to a doctor or pharmacist before using any plant medicinally, especially if you are pregnant or take medication.</p>`);
    }
  };

  // ---------- Plants: the gallery ----------
  let filter = '', cat = '';
  function plants() {
    bar({ title: 'Plant gallery' }); names();
    app.innerHTML = `${big('Plant gallery')}<label class="find">${ic('search')}<input id="q" type="search" list="names" placeholder="Search basil, daffodil, Ocimum…" aria-label="Search plants" value="${esc(filter)}" autocomplete="off"></label>
      <div class="shelf promos">${riddleCard()}${healthCard()}</div>
      <div class="chips" id="cats">${['', ...Object.keys(CATS)].map(c => `<button class="chip" aria-pressed="${c === cat}" data-c="${c}">${c ? CATS[c] : 'All'}</button>`).join('')}</div><div id="grid"></div>`;
    const grid = document.getElementById('grid'), q = document.getElementById('q'), cats = document.getElementById('cats');
    const tile = p => `<div class="tile"><a href="#/plant/${p.id}">${thumb(p.id, 320)}<span class="cat">${esc(p.category)}</span><b>${esc(p.common)}</b><i>${esc(p.scientific)}</i></a>${garden.includes(p.id) ? `<span class="have" title="In your garden">${ic('check')}</span>` : `<button class="addp" data-add="${p.id}" aria-label="Add ${esc(p.common)} to my garden">${ic('plus')}</button>`}</div>`;
    let per = 0;
    const draw = () => {
      const f = norm(filter), hits = G.plants.filter(p => (!cat || p.category === cat) && (!f || [p.common, p.scientific, ...p.aliases].some(n => norm(n).includes(f))));
      if (!hits.length) { grid.innerHTML = `<p class="muted">“${esc(filter)}” isn’t in the free guide yet. New plants are added with every update.</p>`; return; }
      if (!per) { const cols = wide.matches ? Math.max(3, Math.floor(app.clientWidth / 176)) : 2; grid.style.setProperty('--cols', cols); grid.innerHTML = pager(G.plants.slice(0, cols * 3).map(tile), cols, 'tiles'); per = cols * perPage(grid.querySelector('.tile').offsetHeight + 12, 1, 4); }
      grid.innerHTML = pager(hits.map(tile), per, 'tiles');
    };
    q.addEventListener('input', () => { filter = q.value; draw(); });
    cats.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; cats.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
    draw();
  }

  // ---------- Log: the garden journal ----------
  let only = '';
  const entry = (l, del) => `<div class="entry"><span class="sq">${ic(l.t)}</span><span><b>${esc((byId(l.p) || {}).common || l.p)} · ${LOGS[l.t][1]}</b><time>${esc(when(l.d))}</time>${l.n ? `<small>${esc(l.n)}</small>` : ''}</span>${del ? `<button data-del="${logs.indexOf(l)}" aria-label="Delete this entry">Delete</button>` : ''}</div>`;
  function chart() {
    const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); });
    const kinds = Object.keys(LOGS).filter(k => logs.some(l => l.t === k && l.d >= days[0])), max = Math.max(1, ...days.map(d => logs.filter(l => l.d === d).length));
    if (!kinds.length) return `<div class="nochart">${ic('bars')}<p>Your activity chart fills in as you log.</p></div>`;
    return `<div class="chart" role="img" aria-label="Entries per day over the last 14 days, ${logs.filter(l => l.d >= days[0]).length} in all">${days.map(d => `<span title="${esc(when(d))}">${kinds.map(k => { const c = logs.filter(l => l.d === d && l.t === k).length; return c ? `<i class="k-${k}" style="height:${c / max * 100}%"></i>` : ''; }).join('')}</span>`).join('')}</div><p class="key">${kinds.map(k => `<span><i class="k-${k}"></i>${LOGS[k][1]}</span>`).join('')}</p>`;
  }
  function log() {
    bar({ title: 'Log' });
    const wk = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10), week = logs.filter(l => l.d >= wk), mine = mineNow(), shown = logs.filter(l => !only || l.t === only);
    const add = `<section><h3 class="ser">Add an entry</h3><div class="shelf adds">${(mine.length ? mine : tryThese(4)).map(p => `<button class="pick" data-log="${p.id}">${thumb(p.id, 36)}<b>${esc(p.common)}</b>${ic('plus')}</button>`).join('')}<button class="pick" data-log=""><b>Another plant</b>${ic('plus')}</button></div></section>`;
    const what = `<section><h3>What you can log</h3><div class="kinds">${Object.entries(LOGS).map(([k, v]) => `<button class="kind" data-only="${k}" aria-pressed="${k === only}">${ic(k)}${v[1]}</button>`).join('')}</div></section>`;
    const c14 = `<section class="card c14"><h3 class="ser">Last 14 days</h3>${chart()}</section>`;
    const all = `<section class="card all"><h3 class="ser">${only ? LOGS[only][1] : 'All entries'}${only ? '<button class="link" data-only="">Show all</button>' : ''}</h3><div class="ents">${shown.slice(0, 300).map(l => entry(l, true)).join('') || '<p class="muted">📓 There aren’t any entries yet. Tap a plant above to log watering, sun, rain, soil tests and harvests.</p>'}</div></section>`;
    app.innerHTML = big('Log') + banner([...garden, 'tomato', 'basil', 'sunflower', 'strawberry', 'lavender', 'carrot'], 'Garden journal', 'Your log', 'Every watering, sunny hour, rain, soil test and harvest, all in one place.', [['this week', week.length], ['waterings', week.filter(l => l.t === 'water').length], ['harvests', logs.filter(l => l.t === 'harvest').length]])
      + (wide.matches ? `<div class="two log2"><div>${add}${what}</div><div>${c14}</div></div>${all}` : add + what + pager(logs.length ? [all, c14] : [c14, all], 1, 'day'));
  }
  function logSheet(id) {
    names(); let kind = only || 'water'; const p0 = byId(id);
    const fields = () => FIELDS[kind].map((f, i) => `<label class="lab">${f}<input data-f="${esc(f)}" ${HINTS[f] ? `list="h${i}"` : ''} ${/[(%]|pH|Hours/.test(f) ? 'inputmode="decimal"' : ''} autocomplete="off">${HINTS[f] ? `<datalist id="h${i}">${HINTS[f].map(x => `<option value="${x}">`).join('')}</datalist>` : ''}</label>`).join('');
    openSheet(p0 ? p0.common + ' · Log' : 'Add a log entry', `<form id="entry">${p0 ? '' : '<label class="lab">Plant<input id="lp" list="names" autocomplete="off" placeholder="Which plant?" required></label>'}
      <div class="chips">${Object.entries(LOGS).map(([k, v]) => `<button type="button" class="chip" data-k="${k}" aria-pressed="${k === kind}">${ic(k)}${v[1]}</button>`).join('')}</div>
      <div class="ff"><label class="lab">Date<input type="date" id="ld" value="${today()}" max="${today()}"></label><div id="lf">${fields()}</div></div>
      <label class="lab">Notes<input id="ln" list="notes" autocomplete="off" placeholder="Anything you noticed"><datalist id="notes"><option value="Top inch of soil was dry"><option value="New leaves"><option value="First flower"><option value="First fruit"></datalist></label>
      <button class="primary wide">Add entry</button></form><div class="group ents">${id ? logs.filter(l => l.p === id).slice(0, 30).map(l => entry(l)).join('') : ''}</div><p class="muted fine">Your garden and log stay in this browser. We never see them.</p>`, { wire: b => {
      b.querySelector('.chips').onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; kind = x.dataset.k; b.querySelectorAll('[data-k]').forEach(y => y.setAttribute('aria-pressed', String(y === x))); b.querySelector('#lf').innerHTML = fields(); };
      b.querySelector('#entry').onsubmit = e => {
        e.preventDefault(); const p = p0 || find(b.querySelector('#lp').value); if (!p) { say('Pick a plant from the guide first.'); return; }
        const vals = [...b.querySelectorAll('[data-f]')].filter(x => x.value.trim()).map(x => { const u = x.dataset.f.match(/^(.*?) \((.*)\)$/); return u ? `${u[1]}: ${x.value.trim()} ${u[2]}` : `${x.dataset.f}: ${x.value.trim()}`; }), n = b.querySelector('#ln').value.trim();
        if (!gardenFits(p.id) || !mayLog()) return;
        if (!garden.includes(p.id)) garden.push(p.id);
        logs.unshift({ d: b.querySelector('#ld').value || today(), p: p.id, t: kind, n: [...vals, n].filter(Boolean).join(' · ') }); logs.sort((x, y) => x.d < y.d ? 1 : x.d > y.d ? -1 : 0); logs = logs.slice(0, 2000); saveAll();
        closeSheet(); say(`${p.common}: ${LOGS[kind][1].toLowerCase()} saved`); route(true);
      };
    } });
  }

  // ---------- Mimi vs. the Garden: same plant each day as the app ----------
  const RIDDLE0 = Math.floor(Date.UTC(2026, 11, 18) / 864e5);
  function riddle() {
    const no = day - RIDDLE0 + 1, all = [...F.plants].sort((a, b) => a.id < b.id ? -1 : 1), p = all[((no * 37) % all.length + all.length) % all.length], key = 'bl.riddle.' + no;
    names(); bar({ title: `Mimi vs. the Garden #${no}`, back: '#/plants' });
    const g = load(key, []), idr = p.sections.idr, grow = p.sections.grow, words = p.common.split(' ').length;
    const mask = t => [p.common, ...p.aliases].flatMap(x => x.split(' ')).filter(w => w.length > 3).reduce((s, w) => s.replace(new RegExp(w.replace(/[^\w]/g, '.'), 'gi'), '___'), t);
    const KIND = { herb: 'an herb', medicinal: 'a medicinal plant', vegetable: 'a vegetable', fruit: 'a fruit', flower: 'a flower', houseplant: 'a houseplant', succulent: 'a succulent' };
    const clues = [`Its family: ${idr.family}.`, `It first grew wild in ${idr.traits.nativeRange}.`, `A growing tip: “${mask(grow.maximize[0] || '')}”`, `It’s ${KIND[p.category] || 'a plant'} and its name starts with “${p.common[0]}”, ${words === 1 ? 'one word' : words + ' words'}.`, 'Here’s its picture.'];
    const won = g.includes(p.id), over = won || g.length >= 5, n = over ? 5 : g.length + 1, last = g[g.length - 1];
    app.innerHTML = `<p class="muted">Mimi is stumped. Help her name today’s plant. Every miss gives you a new clue.</p>
      <div class="tries5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < g.length ? (g[i] === p.id ? 'yes' : 'miss') : ''}"></i>`).join('')}</div>
      ${clues.slice(0, n).map((c, i) => `<div class="clue"><b>${i + 1}</b><span>${esc(c)}</span></div>`).join('')}
      ${n === 5 ? `<img class="mystery ${over ? '' : 'dim'}" src="${BASE}thumbs/photo-${p.id}.webp" alt="${over ? esc(p.common) : 'Blurred mystery plant'}">` : ''}
      ${over ? `<div class="card"><h2 class="plain">${won ? 'You got it! 🎉' : 'Mimi says: it was…'}</h2><p><a href="#/plant/${p.id}"><b>${esc(p.common)}</b></a> <i>${esc(p.scientific)}</i></p><p class="muted">A new plant tomorrow.</p></div>`
        : `<form id="guess" class="card">${last ? `<p class="miss">${last === '-' ? 'Here’s another clue.' : `Not ${esc((byId(last) || {}).common)}. Here’s another clue.`}</p>` : ''}<input id="gi" class="search" list="names" autocomplete="off" placeholder="Type a plant name" aria-label="Your guess"><div class="btns"><button class="primary">Guess</button><button type="button" class="more" id="skip">Give me a clue</button></div></form>`}`;
    app.classList.toggle('solved', over);
    const put = v => { g.push(v); store.set(key, JSON.stringify(g)); riddle(); };
    if (!over) {
      document.getElementById('guess').onsubmit = e => { e.preventDefault(); const f = find(document.getElementById('gi').value); if (!f) say('That plant is not in the guide. Pick one from the list.'); else if (g.includes(f.id)) say('You already tried that one.'); else put(f.id); };
      document.getElementById('skip').onclick = () => put('-');
    }
  }

  // ---------- About the app ----------
  function about() {
    bar({ title: 'The app', back: '#/' });
    app.innerHTML = `<p class="muted">For iPhone, iPad and Apple Watch. In review now, coming soon to the App Store.</p>
      <div class="appshots"><figure><img onerror="this.parentNode.hidden=true" src="${BASE}shots/app-home.webp" alt="BloomLore on iPhone: My garden, with today’s jobs and the Plant of the day widget" loading="lazy" width="520" height="1131"><figcaption>My garden</figcaption></figure><figure><img onerror="this.parentNode.hidden=true" src="${BASE}shots/app-plant-gallery.webp" alt="BloomLore on iPhone: the plant gallery, Mimi vs. the Garden and the Kids corner" loading="lazy" width="520" height="1131"><figcaption>Plant gallery</figcaption></figure><figure><img onerror="this.parentNode.hidden=true" src="${BASE}shots/app-care-plan.webp" alt="BloomLore on iPhone: a care plan for a lemon tree" loading="lazy" width="520" height="1131"><figcaption>Care plan</figcaption></figure><figure><img onerror="this.parentNode.hidden=true" src="${BASE}shots/app-garden-journal.webp" alt="BloomLore on iPhone: the garden journal" loading="lazy" width="520" height="1131"><figcaption>Garden journal</figcaption></figure><figure><img onerror="this.parentNode.hidden=true" src="${BASE}shots/app-plant-log.webp" alt="BloomLore on iPhone: a tomato’s watering log with a chart" loading="lazy" width="520" height="1131"><figcaption>Plant log</figcaption></figure><figure><img onerror="this.parentNode.hidden=true" src="${BASE}shots/app-lore.webp" alt="BloomLore on iPhone: Famous botanists in the Lore tab" loading="lazy" width="520" height="1131"><figcaption>Lore</figcaption></figure></div>
      ${fold('What the app adds', `<ul class="news">
        <li><b>Made for iPad</b> &ndash; a full-screen garden home with live weather art, plus the iPhone version.</li>
        <li><b>Plant gallery</b> &ndash; browse all ${G.plants.length} plants with photos and add any of them to your garden in one tap.</li>
        <li><b>Kids corner</b> &ndash; card matching, name-that-plant and fruit-or-veggie sorting games.</li>
        <li><b>Mimi vs. the Garden</b> &ndash; a daily mystery-plant riddle with five clues. Share your score.</li>
        <li><b>Home Screen widgets</b> &ndash; Plant of the day, Lore of the day and the daily riddle, in English, Spanish, French and Portuguese.</li>
        <li><b>Care plans and a garden journal</b> &ndash; a care plan for every plant in your garden, and a log of watering, sun, rain and harvests with charts.</li>
        <li><b>Garden weather</b> &ndash; outdoor plants log each day&rsquo;s sun, rain and temperature from Apple Weather on their own.</li>
        <li><b>Apple Watch app</b> &ndash; today&rsquo;s garden jobs, one-tap care logs and the plant of the day, with a watch face complication.</li>
        <li><b>Game Center</b> &ndash; 11 achievements earned in your own garden, plus Harvests and Watering streak leaderboards. Everything works signed out too.</li>
      </ul>`)}
      ${fold('Free, and BloomLore Plus', `<p><b>Free to try, with BloomLore Plus.</b> The app is free to try with a daily sample, and BloomLore Plus unlocks everything (monthly or yearly, price shown in the App Store). Free: up to 12 plants in your garden, 15 care logs, 3 photo look-ups and 3 saved health checks a day, 30 rows from each imported file, and 10 stories in each Lore section. Plant safety (toxic to pets, toxic to kids) is always free, and so are the plant reports, reminders, weather, Lore of the day, the daily riddle and the kids&rsquo; games.</p>`)}
      ${fold('Home Screen widgets', '<p>Plant of the day, Lore of the day and the daily riddle, in English, Spanish, French or Portuguese.</p><p class="muted">Touch and hold your Home Screen &rsaquo; Edit &rsaquo; Add Widget &rsaquo; BloomLore</p>')}
      <div class="card install"><h2 class="plain">Keep the guide on this device</h2><p>Install BloomLore&rsquo;s plant guide. It opens like an app and works offline.</p><button class="primary" data-install>Install BloomLore</button></div>
      <a class="row" href="/"><span class="em">🥞</span><span><b>The BrunchLore family</b><small>See every -Lore app on The Spread.</small></span></a>`;
  }


  // ---------- Plant page ----------
  const TABS = [['overview', 'Overview', 'leaf'], ['care', 'Care', 'drop'], ['log', 'Log', 'list'], ['learn', 'Learn', 'book'], ['market', 'Market', 'basket']];
  function plant(id, tab) {
    const p = F.plants.find(x => x.id === id);
    if (!p) { bar({ title: 'Plant not found', back: '#/plants' }); app.innerHTML = '<p>That plant is not in the guide. <a href="#/plants">Back to the gallery</a></p>'; return; }
    tab = TABS.some(t => t[0] === tab) ? tab : 'overview'; const s = p.sections, c = CRED[p.id], own = garden.includes(p.id), mine = logs.filter(l => l.p === id);
    bar({ title: p.common, doc: `${p.common} (${p.scientific}) · BloomLore`, back: '#/plants', acts: own ? `<button class="glass" data-log="${id}">Log</button>` : `<button class="glass" data-add="${id}">Add</button>` });
    const top = `<section class="card label"><button class="shot" data-photo="${id}" aria-label="See the photo of ${esc(p.common)}"><img src="${wide.matches ? `${BASE}photos/photo-${id}.jpg` : `${BASE}thumbs/photo-${id}.webp`}" alt="${esc(p.common)}" width="320" height="320"></button><div>${eye(s.idr.family)}<h1 class="ser">${esc(p.common)}</h1><i class="ser">${esc(p.scientific)}</i><p>${own ? `<button class="link" data-drop="${id}">✓ In my garden. Remove</button>` : `<button class="primary" data-add="${id}">${ic('plus')}Add to my garden</button>`}</p></div></section>`;
    const tabs = `<nav class="itabs" aria-label="${esc(p.common)}">${TABS.map(([k, l, i]) => `<a href="#/plant/${id}/${k}"${k === tab ? ' aria-current="page"' : ''}>${ic(i)}${l}</a>`).join('')}</nav>`;
    const html = tab === 'log' ? `<div class="card"><h2>History</h2>${mine.slice(0, 60).map(l => entry(l, true)).join('') || '<p class="muted">There aren’t any entries yet. Log watering, sunlight, rain, soil tests, treatments and harvests here.</p>'}<button class="primary" data-log="${id}">${ic('plus')}Add an entry</button></div>` : ({ overview, care, learn, market })[tab](p);
    const rows = cards(html, tab === 'market' ? b => { if (b.querySelector('#state')) wireMarket(p); } : null);
    app.innerHTML = wide.matches ? `<div class="split"><div>${top}${tabs}${rows}</div>${pane()}</div>` : top + tabs + rows;
    app.dataset.credit = c ? `Photo: <a href="${esc(c.url)}" rel="noopener">${esc(c.artist.replace(/^photo by /i, ''))}</a>, ${esc(c.license)}` : '';
    fit();
  }

  function overview(p) {
    const i = p.sections.idr, t = i.traits || {}, g = p.sections.grow;
    return `<div class="card"><h2>Facts</h2><div class="facts">
        ${fact('Lifecycle', t.lifecycle)}${fact('Native range', t.nativeRange)}${fact('Hardiness', t.hardinessZones)}
        ${fact('Mature height', t.matureHeight)}${fact('Mature spread', t.matureSpread)}${fact('Growth rate', t.growthRate)}</div>
        ${i.otherNames?.length ? `<p><b>Also called:</b> ${esc(i.otherNames.join(', '))}</p>` : ''}</div>
      <div class="card"><h2>At a glance</h2><div class="facts">
        ${fact('Water', g.water.frequency)}${fact('Light', g.light.hours)}${fact('Soil pH', g.soil.ph)}
        ${fact('First harvest', g.harvest.firstDay ? 'About day ' + g.harvest.firstDay : '')}${fact('Harvest window', g.harvest.window)}</div></div>
      <div class="card"><h2>History</h2><p>${esc(p.sections.hist.overview)}</p><a href="#/plant/${p.id}/learn">Chemistry, medicine and history &rarr;</a></div>
      <div class="card"><h2>How healthy is yours?</h2><p>Tick what you see on the leaves, stems and soil to get a score and likely causes.</p><a href="#/health/${p.id}">Start the health check &rarr;</a></div>`;
  }

  function care(p) {
    const g = p.sections.grow, w = g.water, pr = g.projection || {};
    const end = Math.max(...(g.timeline || []).map(x => x.endDay), 1);
    return `<div class="card"><h2>Water</h2><div class="facts">${fact('Amount', w.amount)}${fact('How often', w.frequency)}</div>
        <p>${esc(w.method)}</p><p class="muted"><b>Too much:</b> ${esc(w.signsOver)}<br><b>Too little:</b> ${esc(w.signsUnder)}</p></div>
      <div class="card"><h2>Light, soil &amp; temperature</h2><div class="facts">
        ${fact('Direct sun', g.light.hours)}${fact('Light type', g.light.type)}${fact('Soil pH', g.soil.ph)}${fact('Soil', g.soil.texture)}
        ${fact('Ideal temp', g.temperature.ideal)}${fact('Min / max', g.temperature.min + ' / ' + g.temperature.max)}</div>
        <p><b>Feeding:</b> ${esc(g.fertilizer)}</p></div>
      <div class="card"><h2>Maximize growth</h2>${howList(g.maximize, p.common)}<p><b>Pruning:</b> ${esc(g.pruning)}</p>
        <div class="facts">${fact('Max height', pr.maxHeight ? pr.maxHeight + ' in' : '')}${fact('Max spread', pr.maxSpread ? pr.maxSpread + ' in' : '')}${fact('Days to maturity', pr.daysToMaturity)}</div></div>
      <div class="card"><h2>Season timeline</h2>${(g.timeline || []).map(x => `
        <b>${esc(x.stage)}</b> <span class="muted">day ${x.startDay}&ndash;${x.endDay}</span>
        <div class="bar"><span style="left:${x.startDay / end * 100}%;width:${Math.max(2, (x.endDay - x.startDay) / end * 100)}%"></span></div>
        <p class="muted" style="margin-top:-4px">${esc(x.todo)}</p>`).join('')}</div>
      <div class="card"><h2>Harvest</h2><div class="facts">${fact('Ready when', g.harvest.signs)}${fact('How', g.harvest.method)}${fact('How often', g.harvest.frequency)}${fact('Expected yield', g.harvest.yield)}</div></div>
      <div class="card"><h2>Companion planting</h2>
        ${g.companions.good.length ? '<h3>Good neighbors</h3><ul>' + g.companions.good.map(c => `<li><b>${esc(c.plant)}</b>: ${esc(c.why)}</li>`).join('') + '</ul>' : ''}
        ${g.companions.avoid.length ? '<h3>Keep apart</h3><ul>' + g.companions.avoid.map(c => `<li><b>${esc(c.plant)}</b>: ${esc(c.why)}</li>`).join('') + '</ul>' : ''}</div>
      <div class="card"><h2>Pests &amp; natural control</h2>${(g.pests || []).map(x => `
        <h3>${esc(x.pest)}</h3><p class="muted">${esc(x.signs)}</p>
        <p><b>Natural controls:</b></p>${howList(x.natural, p.common)}
        ${x.companions?.length ? `<p><b>Repellent plants:</b> ${esc(x.companions.join('; '))}</p>` : ''}
        ${x.conventional?.length ? `<p class="muted"><b>Conventional:</b> ${esc(x.conventional.join('; '))}</p>` : ''}`).join('')}</div>`;
  }

  function learn(p) {
    const c = p.sections.chem, h = p.sections.hist, sf = c.safety || {};
    return `<div class="card"><h2>Chemistry</h2>${(c.compounds || []).map(x => `
        <p><b>${esc(x.name)}</b> <span class="muted">· ${esc(x.class)} · ${esc(x.part)}</span><br>${esc(x.activity)}</p>`).join('')}</div>
      <div class="card"><h2>Medicinal properties</h2>
        <p class="muted">Evidence: <b>traditional</b> = recorded in historic or folk practice · <b>preclinical</b> = lab or animal studies · <b>clinical</b> = human trials</p>
        ${(c.medicinal || []).map(m => `<p><b>${esc(m.use)}</b><span class="badge ${esc(m.evidence)}">${esc(m.evidence)}</span><br>
          <span class="muted">${esc(m.system)} · ${esc(m.part)}</span><br><b>Preparation:</b> ${esc(m.prep)}<br>${esc(m.notes)}</p>`).join('')}</div>
      <div class="card warn"><h2>Safety</h2><div class="facts">${fact('Cautions', sf.contraindications)}${fact('Drug interactions', sf.interactions)}${fact('Toxicity', sf.toxicity)}${fact('Pregnancy', sf.pregnancy)}</div>
        <p class="muted">For information and history only, not medical advice.</p></div>
      <div class="card"><h2>History</h2><p>${esc(h.overview)}</p>${(h.entries || []).map(e => `
        <h3>${esc(e.people)}</h3><p class="muted">${esc(e.region)} · ${esc(e.era)}</p><p>${esc(e.use)}${e.prep ? `<br><b>Preparation:</b> ${esc(e.prep)}` : ''}${e.culture ? `<br><b>Cultural role:</b> ${esc(e.culture)}` : ''}<br><span class="muted">Source: ${esc(e.source)}</span></p>`).join('')}
        ${(h.timeline || []).length ? '<h3>Timeline</h3><ul>' + h.timeline.map(t => `<li><b>${esc(t.year)}</b> ${esc(t.event)}</li>`).join('') + '</ul>' : ''}</div>
      ${plantLore(p)}
      <div class="card"><h2>Sources to consult</h2>${list((c.sources || []).map(s => s.title + ' · ' + s.publisher))}</div>`;
  }

  // ---------- Lore ----------
  const LORE = [['botanists', 'Botanists', 'Famous botanists', 'The people who named, studied and bred the plants we grow.'],
    ['pollination', 'Pollination', 'Cross-pollination', 'How flowers make seeds, and how crosses make new plants.'],
    ['origins', 'Origins', 'Where our food came from', 'Ancient foods and the wild plants they came from, like the lemon and the lime.'],
    ['why', 'Why', 'Why people changed plants', 'Survival, culture, faith, medicine, money and law.']];
  const chips = ids => {
    const ps = (ids || []).map(byId).filter(Boolean);
    return ps.length ? `<div class="pchips">${ps.map(x => `<a href="#/plant/${x.id}/learn">${thumb(x.id, 24)}${esc(x.common)}</a>`).join('')}</div>` : '';
  };
  function lore(sec) {
    if (!L) { bar({ title: 'Lore' }); app.innerHTML = '<p>Couldn’t load the lore. Please refresh.</p>'; return; }
    const cur = LORE.find(x => x[0] === sec) || LORE[0], all = L[cur[0]], items = plus.limited() ? all.slice(0, FREE.stories) : all;
    bar({ title: 'Lore', doc: `${cur[2]} · BloomLore` });
    const extra = { botanists: ['chamomile', 'sage', 'pea', 'corn', 'orchid', 'basil'], why: ['tulip', 'rose', 'corn'] }[cur[0]] || [];
    const seg = `<nav class="seg" aria-label="Lore" style="--n:4;--i:${LORE.indexOf(cur)}">${LORE.map(([k, l]) => `<a href="#/lore/${k}"${k === cur[0] ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
    const body = {
      botanists: b => `${eye(b.years + ' · ' + b.place)}<p class="hl">${esc(b.headline)}</p><p>${esc(b.story)}</p><p class="muted">${esc(b.legacy)}</p>${chips(b.plants)}<p class="muted fine">Known for: ${esc(b.source)}</p>`,
      pollination: x => x.paragraphs.map(t => `<p>${esc(t)}</p>`).join('') + chips(x.plants),
      origins: o => `${eye([o.place, o.when].filter(Boolean).join(' · '))}<p><b>From:</b> ${esc(o.parents)}</p><p>${esc(o.story)}</p>${chips(o.plants)}<p class="muted fine">Source: ${esc(o.source)}</p>`,
      why: w => `<p>${esc(w.body)}</p>${list(w.examples)}${chips(w.plants)}`
    }[cur[0]];
    stack = items.map(x => ({ title: x.name || x.title, body: body(x), say: x.headline || (x.parents ? 'From: ' + x.parents : (x.body || x.paragraphs[0]).slice(0, 110)) }));
    const face = n => big('Lore') + seg + banner(items.flatMap(x => x.plants || []).concat(extra), 'Plant lore', cur[2], cur[3], [[cur[0] === 'botanists' ? 'people' : 'stories', all.length]]) + (items.length < all.length ? `<button class="link" data-plus>${all.length - items.length} more with BloomLore Plus</button>` : '') + `<div class="split lorelist">${pager(stack.map(crow), n, 'rows')}${pane()}</div>`;
    app.innerHTML = face(2); const n = perPage(66, 2, wide.matches ? 9 : 8); app.innerHTML = face(n); fit();
  }
  function plantLore(p) {
    if (!L) return '';
    const has = x => (x.plants || []).includes(p.id);
    const o = L.origins.filter(has), b = L.botanists.filter(has), more = [...L.pollination.filter(has).map(x => ['pollination', x]), ...L.why.filter(has).map(x => ['why', x])];
    if (!o.length && !b.length && !more.length) return '';
    return `<div class="card"><h2>Lore</h2>
      ${o.map(x => `<h3>Where it came from</h3><p><b>From:</b> ${esc(x.parents)} · ${esc(x.place)}</p><p>${esc(x.story)}</p>`).join('')}
      ${b.map(x => `<p><a href="#/lore/botanists"><b>${esc(x.name)}</b></a> (${esc(x.years)})<br><span class="muted">${esc(x.headline)}</span></p>`).join('')}
      ${more.length ? `<p class="muted">Also in Plant lore: ${more.map(([s, x]) => `<a href="#/lore/${s}">${esc(x.title)}</a>`).join(', ')}</p>` : ''}</div>`;
  }

  function market(p) {
    const m = p.sections.market, d = m.demand || {};
    const st = store.get('bl.state') || '';
    return `<div class="card"><h2>Harvest</h2><div class="facts">${fact('Best time', m.harvest.bestTime)}${fact('Tools', m.harvest.tools)}</div>
        <p><b>Method:</b> ${esc(m.harvest.method)}</p><p><b>After harvest:</b> ${esc(m.harvest.post)}</p></div>
      <div class="card"><h2>Preserve</h2>${(m.preserve || []).map(x => `<p><b>${esc(x.method)}</b> <span class="muted">· ${esc(x.shelfLife)}</span><br>${esc(x.steps)}<br><span class="muted">Best for: ${esc(x.bestFor)}</span></p>`).join('')}</div>
      <div class="card"><h2>Package for sale</h2>${(m.package || []).map(x => `<p><b>${esc(x.format)}</b><br>Materials: ${esc(x.materials)}<br>Label: ${esc(x.label)}<br><span class="muted">Shelf life: ${esc(x.shelfLife)}</span></p>`).join('')}</div>
      <div class="card"><h2>Pricing</h2><div class="facts">${fact('Retail', m.pricing.retail)}${fact('Wholesale', m.pricing.wholesale)}${fact('Farmers market', m.pricing.farmersMarket)}</div><p class="muted">${esc(m.pricing.note)}</p></div>
      <div class="card"><h2>Who buys this</h2>${(d.cuisines || []).map(c => `<p><b>${esc(c.cuisine)}</b>: ${esc(c.dishes)}<br><span class="muted">${esc(c.why)}</span></p>`).join('')}
        <p><b>Other buyers:</b> ${esc((d.buyers || []).join(', '))}</p></div>
      <div class="card"><h2>Find buyers near you</h2><p>Pick your state for live map searches in its biggest cities.</p>
        <select id="state"><option value="">Choose a state</option>${Object.keys(F.stateCities).sort().map(k => `<option ${k === st ? 'selected' : ''}>${k}</option>`).join('')}</select>
        <div id="leads"></div></div>
      <div class="card"><h2>Selling rules</h2><p>${esc(m.regulations.summary)}</p><p>${esc(m.regulations.cottage)}</p>
        ${(m.regulations.links || []).map(l => `<a href="${esc(l.url)}" rel="noopener">${esc(l.name)}</a>`).join('<br>')}</div>`;
  }
  function wireMarket(p) {
    const sel = document.getElementById('state'), out = document.getElementById('leads');
    const draw = () => {
      const st = sel.value; store.set('bl.state', st);
      if (!st) { out.innerHTML = ''; return; }
      const cs = p.sections.market.demand.cuisines || [];
      out.innerHTML = F.stateCities[st].map(city => `<h3>${esc(city)}</h3>` + cs.map(c => {
        const q = c.search ? `${c.search} in ${city}` : `${/restaurants$/i.test(c.cuisine) ? c.cuisine : c.cuisine + ' restaurants'} in ${city}`;
        return `<a href="https://maps.apple.com/?q=${encodeURIComponent(q)}" rel="noopener">${esc(q)}</a>`;
      }).join('<br>') + `<br><a href="https://maps.apple.com/?q=${encodeURIComponent('farmers market in ' + city)}" rel="noopener">Farmers markets in ${esc(city)}</a>`).join('');
    };
    sel.addEventListener('change', draw); draw();
  }

  // ---------- Health check (same rubric as the app) ----------
  function grade(s) { return s >= 90 ? 'Thriving' : s >= 75 ? 'Healthy' : s >= 60 ? 'Fair' : s >= 40 ? 'Stressed' : 'Critical'; }
  function health(id) {
    const p = id && F.plants.find(x => x.id === id);
    bar({ title: 'Health check', back: p ? '#/plant/' + p.id : '#/' });
    app.innerHTML = `      <p class="muted">Look at the whole plant, both sides of a few leaves, the stem at the soil, and feel the soil an inch down. Tick everything you see.</p>
      <div class="card cap" id="qs">${F.symptoms.map(s => `<label class="check"><input type="checkbox" value="${esc(s.id)}"><span>${esc(s.question)}</span></label>`).join('')}
        <label class="check"><input type="checkbox" id="pests"><span>Insects or eggs on the plant</span></label></div>
      <button class="primary wide" id="go">See my plant’s score</button>`;
    document.getElementById('go').onclick = () => {
      if (!mayCheck()) return;
      const picked = F.symptoms.filter(s => document.querySelector(`#qs input[value="${s.id}"]`).checked);
      const pests = document.getElementById('pests').checked;
      const score = Math.max(5, 100 - picked.reduce((a, s) => a + s.weight, 0) - (pests ? 8 : 0));
      const summary = !picked.length && !pests ? 'You did not report any problems. Keep up the current care.' : score >= 75 ? 'Minor issues. Small care changes should fix them.' : score >= 50 ? 'Stressed. Start with the fixes below.' : 'Serious problems. Act on the urgent steps today.';
      openSheet(p ? p.common + ' · Health' : 'Your plant’s score', `<div class="scored"><svg viewBox="0 0 80 80" class="ring" style="--s:${score}" aria-hidden="true"><circle cx="40" cy="40" r="34"/><circle class="v" cx="40" cy="40" r="34" pathLength="100"/></svg><b>${score}</b><div><em class="pill${score >= 75 ? '' : ' warn'}">${grade(score)}</em><p>${summary}</p></div></div>
        ${picked.length ? `<div class="card"><h2>Why the leaves look this way</h2>${picked.map(s => s.causes.map(c => `
          <p><b>${esc(c.cause)}</b><span class="badge">${esc(c.likelihood)} likelihood</span><br><span class="muted">${esc(s.question)}</span><br>
          <b>Evidence:</b> ${esc(c.evidence)}<br><b>Fix:</b> ${howto(c.fix, p ? p.common : '')}</p>`).join('')).join('')}</div>` : ''}
        ${pests ? `<div class="card"><p>Identify the pest using the plant’s Care tab, then start with the natural controls.</p></div>` : ''}`);
    };
  }

  function credits() {
    bar({ title: 'Photo credits', back: '#/' });
    app.innerHTML = `<p class="muted">Plant photos are free-licensed images from Wikimedia Commons, resized for this guide. Thank you to every photographer.</p>
      ${pager(Object.values(CRED).sort((a, b) => a.plant.localeCompare(b.plant)).map(c => `<p class="credit"><b>${esc(c.plant)}</b><br><a href="${esc(c.url)}" rel="noopener">${esc(c.artist)}</a> · ${esc(c.license)}</p>`), wide.matches ? 24 : short() ? 5 : 8, 'creds')}`;
  }

  // ---------- Taps ----------
  function act(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.open) openers[d.open]();
    else if (d.add) { if (!gardenFits(d.add)) return; if (!garden.includes(d.add)) garden.push(d.add); saveAll(); say(byId(d.add).common + ' is in your garden'); if (b.className === 'addp') b.outerHTML = `<span class="have">${ic('check')}</span>`; else if (sheet) { closeSheet(); setTimeout(() => route(true), 60); } else route(true); }
    else if (d.drop) { garden = garden.filter(x => x !== d.drop); saveAll(); say('Removed from your garden'); route(true); }
    else if (d.water) { if (!mayLog()) return; addLog(d.water, 'water', 'Logged from Today'); say('Watering logged'); if (sheet) b.closest('.task').outerHTML = task(byId(d.water)); route(true); }
    else if (d.go) { const x = b.closest('.pager').querySelector('.pages'); x.scrollBy({ left: d.go * x.clientWidth, behavior: calm.matches ? 'auto' : 'smooth' }); }
    else if (d.card) openCard(+d.card, b);
    else if ('log' in d) logSheet(d.log);
    else if ('only' in d) { only = d.only === only ? '' : d.only; route(true); }
    else if ('plus' in d) plus.open();
    else if (d.del) { logs.splice(+d.del, 1); saveAll(); say('Entry deleted'); route(true); }
    else if ('lotd' in d && L) { const o = L.origins[day % L.origins.length]; openSheet('Lore of the day', `<div class="read"><h2 class="ser">${esc(o.name)}</h2><p><b>From:</b> ${esc(o.parents)}</p><p class="muted">${esc([o.place, o.when].filter(Boolean).join(' · '))}</p><p>${esc(o.story)}</p>${chips(o.plants)}<p class="muted fine">Source: ${esc(o.source)}</p><p><a href="#/lore/origins">More in Lore</a></p></div>`); }
    else if (d.photo) openSheet(byId(d.photo).common, `<img class="full" src="${BASE}photos/photo-${d.photo}.jpg" alt="${esc(byId(d.photo).common)}"><p class="muted fine">${app.dataset.credit}</p>`);
    else if (d.pal) { store.set('bl.palette', d.pal); document.documentElement.dataset.pal = d.pal; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }
  }
  app.addEventListener('click', act); head.addEventListener('click', act);

  // ---------- Router ----------
  let turn = 0, was = null;
  const ROOT = { garden: 0, plants: 1, log: 2, lore: 3 }, HOME = { plant: 'plants', riddle: 'plants', credits: 'garden', app: 'garden', health: 'plants' };
  function route(stay) {
    const parts = location.hash.replace(/^#\/?/, '').split('/'), name = parts[0], page = name in ROOT || name in HOME ? name : 'garden', mine = ++turn, tab = HOME[page] || page, deep = page in HOME ? 1 : 0, key = page + (page === 'plant' ? parts[1] : '');
    if (sheet && stay !== true) dropSheet();
    const swap = () => {
      document.body.dataset.p = page; app.classList.remove('solved'); tabs.style.setProperty('--i', ROOT[tab]);
      tabs.querySelectorAll('a').forEach(a => { if (a.dataset.t === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      const y = window.scrollY, px = stay === true ? [...app.querySelectorAll('.pages,.shelf')].map(x => x.scrollLeft) : [];
      ({ garden: gardenPage, plants, log, lore: () => lore(parts[1]), plant: () => plant(parts[1], parts[2]), health: () => health(parts[1]), riddle, credits, app: about })[page]();
      if (stay === true) app.querySelectorAll('.pages,.shelf').forEach((x, i) => { x.scrollLeft = px[i] || 0; });
      window.scrollTo(0, stay === true || (was && was.key === key) ? y : 0); under(); was = { key, deep, tab };
    };
    const draw = () => {
      if (mine !== turn) return;
      const move = !was || stay === true || was.key === key ? '' : deep > was.deep ? 'push' : deep < was.deep ? 'pop' : 'tab';
      if (!move || calm.matches || !document.startViewTransition) { swap(); return; }
      document.documentElement.dataset.nav = move; document.startViewTransition(swap);
    };
    const need = /^(plant|health|riddle)$/.test(page) ? full() : /^(lore|credits)$/.test(page) ? words() : null;
    if (need) need.then(draw, () => { bar({ title: 'BloomLore', back: '#/' }); app.innerHTML = '<p>Couldn’t load this page. Please refresh.</p>'; }); else draw();
  }
  const under = () => { head.classList.toggle('stuck', window.scrollY > 4); head.classList.toggle('small', window.scrollY > 52); };
  window.addEventListener('scroll', under, { passive: true });
  wide.addEventListener('change', () => { if (G) route(true); });

  // ---------- Install and offline (Chromebooks, Android, computers) ----------
  let installer = null;
  const installed = () => matchMedia('(display-mode: standalone)').matches;
  const savePhotos = async () => { // the installed app keeps every small photo, a few at a time, so the whole guide works offline
    const list = [...G.plants.map(p => `${BASE}thumbs/photo-${p.id}.webp`), ...[...document.querySelectorAll('.appshots img')].map(i => i.src)];
    for (const u of list) { try { if (!await caches.match(u)) await fetch(u); } catch (e) { return; } }
  };
  window.addEventListener('beforeinstallprompt', (e) => { installer = e; document.documentElement.classList.add('can-install'); });
  window.addEventListener('appinstalled', () => { installer = null; document.documentElement.classList.remove('can-install'); savePhotos(); });
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-install]') || !installer) return; installer.prompt(); installer.userChoice.then(() => { installer = null; document.documentElement.classList.remove('can-install'); }); });
  const goOffline = () => {
    if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
    navigator.serviceWorker.register(BASE.replace(/guide\/$/, '') + 'sw.js').then(() => navigator.serviceWorker.ready).then(() => { if (installed()) savePhotos(); }).catch(() => {});
  };

  // Speed: the first screen only needs the light list. Lore and the full plant pages (much bigger) follow once it is on screen.
  const get = f => fetch(BASE + f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
  let fullP, wordsP;
  function full() { return F ? Promise.all([words()]) : fullP || (fullP = Promise.all([get('guide.json'), words()]).then(([j]) => { F = j; }).catch(e => { fullP = null; throw e; })); }
  function words() { return wordsP || (wordsP = Promise.all([get('lore.json'), get('credits.json').catch(() => [])]).then(([lo, c]) => { L = lo; c.forEach(x => { CRED[x.id] = x; }); const d = document.getElementById('lotd'); if (d) d.innerHTML = loreToday(); }).catch(e => { wordsP = null; throw e; })); }
  const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1200));
  get('index.json').then(j => { G = j; window.addEventListener('hashchange', () => route()); route(); window.addEventListener('load', later); if (document.readyState === 'complete') later(); })
    .catch(() => { app.innerHTML = '<p>Couldn’t load the guide. Please refresh.</p>'; });
  let begun = false;
  const later = () => { if (begun) return; begun = true; idle(() => { words().catch(() => {}); goOffline(); setTimeout(() => full().catch(() => {}), 2500); }); };
})();
