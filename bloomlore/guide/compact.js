// BloomLore web plant guide. Uses the same guide.json as the iPhone and iPad app. It does not track you or set cookies;
// your garden, log, riddle guesses and buyer state are kept in your own browser only.
(function () {
  const app = document.getElementById('app'), shell = document.getElementById('shell'), head = document.getElementById('head'), mini = document.getElementById('mini');
  // Data and photos live next to this script (bloomlore/guide/), wherever the page itself is served.
  const BASE = new URL('.', document.currentScript.src).href;
  // thumbs/ holds 320 px copies of photos/ for the plant list. A new plant without one yet shows its full photo.
  document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && /\/thumbs\/[^/]+\.webp$/.test(i.src)) i.src = i.src.replace('/thumbs/', '/photos/').replace('.webp', '.jpg'); }, true);
  const APP_URL = 'https://apps.apple.com/app/id6848423836';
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

  function cta(text) {
    return `<div class="cta">${esc(text)} <b>BloomLore for iPhone and iPad is in App Review now and coming soon to the App Store.</b></div>`;
  }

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
  const LOGS = { water: ['💧', 'Watering'], sun: ['☀️', 'Direct sunlight'], rain: ['🌧️', 'Rain'], weather: ['⛅', 'Weather'], soil: ['🧪', 'Soil test'], fertilizer: ['🌿', 'Fertilizer'], pest: ['🐜', 'Pest treatment'], prune: ['✂️', 'Pruning'], harvest: ['🧺', 'Harvest'], observation: ['👁️', 'Observation'] };
  const addLog = (plant, type, note) => { logs.unshift({ d: today(), p: plant, t: type, n: note || '' }); logs = logs.slice(0, 2000); saveAll(); };
  // BloomLore Plus: the same free amounts as the iPhone app (Plus.swift). Paid through Stripe on the web (/assets/lore-plus.js).
  // Plants already in the garden are never taken away. Plant safety, care plans, the gallery and the riddle never count.
  const FREE = { garden: 12, logs: 15, checks: 3, stories: 10 };
  const plus = window.LorePlus ? window.LorePlus.app('bloomlore') : { limited: () => false, use: () => true, fits: () => true, open() { } };
  const room = id => garden.includes(id) || plus.fits(garden.length, FREE.garden, `Your free garden holds ${FREE.garden} plants, and everything in it stays. Add as many as you like with Plus.`);
  const mayLog = () => plus.use('log', FREE.logs, `That was your ${FREE.logs} free care logs for today. They come back at midnight.`);
  const mayCheck = () => plus.use('check', FREE.checks, `That was your ${FREE.checks} free health checks for today. They come back at midnight.`);
  const wateredToday = id => logs.some(l => l.p === id && l.t === 'water' && l.d === today());
  function say(msg) {
    let t = document.querySelector('.toast'); if (t) t.remove();
    t = document.createElement('p'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2400);
  }
  const fold = (title, body, open) => `<details class="fold"${open ? ' open' : ''}><summary>${title}</summary><div>${body}</div></details>`;

  // ---------- One page: every part is a dropdown row, and opening one closes the others ----------
  const PAGES = () => {
    const due = garden.filter(id => byId(id) && !wateredToday(id)).length;
    return [
      ['garden', '🪴', 'My garden', garden.length ? `${garden.length} growing · ${due ? due + ' to check today' : 'all done for today'}` : 'Start with any of ' + G.plants.length + ' plants'],
      ['plants', '🌿', 'Plants', G.plants.length + ' plants: care, harvest, history, selling'],
      ['log', '📊', 'Log', logs.length ? logs.length + ' entries in your journal' : 'Watering, sun, rain, soil and harvests'],
      ['lore', '📖', 'Lore', 'Botanists, pollination, origins, why'],
      ['today', '🌸', 'Plant and lore of the day', esc(G.plants[day % G.plants.length].common)],
      ['riddle', '🕵️‍♀️', `Mimi vs. the Garden #${day - RIDDLE0 + 1}`, 'Name the mystery plant in five clues'],
      ['health', '🩺', 'Leaves looking off?', 'A health score, likely causes and fixes'],
      ['app', '📱', 'The app', 'iPhone, iPad, Apple Watch · coming soon']];
  };
  function onePage(open) {
    const row = x => `<a class="sec${x[0] === open ? ' open' : ''}" href="#/${x[0] === open ? '' : x[0]}" aria-expanded="${x[0] === open}"><span class="em" aria-hidden="true">${x[1]}</span><span class="tx"><b>${x[2]}</b><small>${x[3]}</small></span></a>`;
    const all = PAGES(), now = all.find(x => x[0] === open);
    shell.innerHTML = now ? '' : greet() + `<div class="secs">${all.map(row).join('')}</div>`;
    head.innerHTML = now ? row(now) : ''; mini.innerHTML = now ? all.filter(x => x !== now).map(row).join('') : '';
  }
  const greet = () => {
    const h = new Date().getHours(), hi = h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening';
    return `<section class="collage"><small>${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</small><h1>${hi}, grower.</h1></section>`;
  };
  const swipe = html => `<div class="sw"><button class="nudge" data-nudge="-1" aria-label="Earlier">‹</button><div class="slide" tabindex="0">${html}</div><button class="nudge" data-nudge="1" aria-label="More">›</button></div>`;

  function home() { document.title = 'BloomLore plant guide'; app.innerHTML = ''; }
  function gardenPage() {
    document.title = 'My garden · BloomLore';
    const mine = garden.map(byId).filter(Boolean), tries = [0, 1, 2, 3].map(i => G.plants[(day * 11 + i * 17) % G.plants.length]).filter(p => !garden.includes(p.id));
    app.innerHTML = `${mine.length ? `<div class="cap">${mine.map(p => { const ok = wateredToday(p.id); return `<div class="todo ${ok ? 'done' : ''}"><button data-water="${p.id}" ${ok ? 'disabled' : ''} aria-label="${ok ? 'Watered' : 'Log watering for'} ${esc(p.common)}">${ok ? '✓' : ''}</button><a href="#/plant/${p.id}/care">${thumb(p.id, 44)}<span><b>${esc(p.common)}</b><small>${ok ? 'Watered today' : 'Check the soil, then tap the circle once you water'}</small></span></a></div>`; }).join('')}</div>` : '<p class="muted">Tap a plant to add it, or find yours in the full list.</p>'}
      <h3>Try growing</h3><div class="tries">${tries.map(p => `<button class="try" data-add="${p.id}">${thumb(p.id, 44)}<span><small>+ Add</small><b>${esc(p.common)}</b></span></button>`).join('')}</div>
      <p><a class="btn" href="#/plants">+ Add another plant</a></p>
      <p class="muted"><small>Your garden and log stay in this browser. We never see them.</small></p>`;
  }
  function todayPage() {
    document.title = 'Plant of the day · BloomLore';
    const P = G.plants[day % G.plants.length];
    app.innerHTML = `<a class="potd" href="#/plant/${P.id}"><img src="${BASE}thumbs/photo-${P.id}.webp" alt="" width="120" height="120"><span><small class="eye">Plant of the day</small><b>${esc(P.common)}</b><i>${esc(P.scientific)}</i><span class="tip">${esc(P.tip || '')}</span></span></a><div id="lotd">${loreToday()}</div>
      <a class="row" href="/butterlore/"><span class="em">🧈</span><span><b>Cook what you grow with ButterLore</b><small>From the BrunchLore family.</small></span></a>`;
  }
  function loreToday() {
    if (!L) return '';
    const o = L.origins[day % L.origins.length];
    return `<details class="fold pollen"><summary><span><small class="eye">Lore of the day</small>${esc(o.name)}</span></summary><div><p><b>From:</b> ${esc(o.parents)}</p><p class="muted">${esc([o.place, o.when].filter(Boolean).join(' · '))}</p><p>${esc(o.story)}</p><p class="muted"><small>Source: ${esc(o.source)}</small></p><a href="#/lore/origins">More in Lore</a></div></details>`;
  }

  // ---------- Plants: the gallery ----------
  let filter = '', cat = '';
  function plants() {
    document.title = 'Plant gallery · BloomLore'; names();
    app.innerHTML = `<input class="search" id="q" type="search" list="names" placeholder="Search basil, daffodil, Ocimum…" aria-label="Search plants" value="${esc(filter)}" autocomplete="off">
      <div class="chips scroll" id="cats">${['', ...Object.keys(CATS)].map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-c="${c}">${c ? CATS[c] : 'All'}</button>`).join('')}</div>
      ${swipe('')}<p class="muted" id="count" role="status"></p>`;
    const grid = app.querySelector('.slide');
    const q = document.getElementById('q'), cats = document.getElementById('cats');
    q.addEventListener('input', () => { filter = q.value; draw(); });
    cats.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; cats.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
    function draw() {
      const f = norm(filter);
      const hits = G.plants.filter(p => (!cat || p.category === cat) && (!f || [p.common, p.scientific, ...p.aliases].some(n => norm(n).includes(f))));
      grid.scrollLeft = 0; document.getElementById('count').textContent = `${hits.length} plant${hits.length === 1 ? '' : 's'}. Swipe to see more, tap one to open it, or tap + to add it to your garden.`;
      grid.innerHTML = hits.length ? hits.map(p =>
        `<div class="plant"><a href="#/plant/${p.id}">${thumb(p.id, 320)}<span class="cat">${esc(p.category)}</span><b>${esc(p.common)}</b><i>${esc(p.scientific)}</i></a>${garden.includes(p.id) ? '<span class="have" title="In your garden">✓</span>' : `<button class="addp" data-add="${p.id}" aria-label="Add ${esc(p.common)} to my garden">+</button>`}</div>`).join('')
        : `<p class="muted">“${esc(filter)}” isn’t in the free guide yet. New plants are added with every update.</p>`;
    }
  }

  // ---------- Log: the garden journal ----------
  let kind = 'water', only = '', showLog = false;
  function log() {
    document.title = 'Garden journal · BloomLore'; names();
    const wk = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10), week = logs.filter(l => l.d >= wk);
    const mine = garden.map(byId).filter(Boolean), list_ = logs.filter(l => !only || l.t === only);
    const row = l => `<div class="entry"><span>${LOGS[l.t][0]}</span><span><b>${esc((byId(l.p) || {}).common || l.p)} · ${LOGS[l.t][1]}</b>${l.n ? `<small>${esc(l.n)}</small>` : ''}</span><time>${esc(new Date(l.d + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))}</time><button data-del="${logs.indexOf(l)}" aria-label="Delete this entry">✕</button></div>`;
    app.innerHTML = `<div class="stats"><span><b>${week.length}</b>this week</span><span><b>${week.filter(l => l.t === 'water').length}</b>waterings</span><span><b>${logs.filter(l => l.t === 'harvest').length}</b>harvests</span></div>
      <form class="card" id="entry"><input id="lp" list="names" class="search" autocomplete="off" placeholder="Which plant?" aria-label="Which plant" value="${esc(mine.length ? mine[0].common : '')}" required>
        ${mine.length > 1 ? `<div class="chips scroll">${mine.map(p => `<button type="button" class="chip" data-pick="${esc(p.common)}">${esc(p.common)}</button>`).join('')}</div>` : ''}
        <div class="chips scroll kinds">${Object.entries(LOGS).map(([k, [e, l]]) => `<button type="button" class="chip ${k === kind ? 'on' : ''}" data-kind="${k}">${e} ${l}</button>`).join('')}</div>
        <input id="ln" class="search" list="notes" placeholder="Add a note, if you like" aria-label="Note"><datalist id="notes"><option value="About 32 oz at the base"><option value="Top inch of soil was dry"><option value="New leaves"><option value="First flower"><option value="First fruit"></datalist>
        <button class="primary">Save entry</button></form>
      ${logs.length ? fold(`Your entries (${logs.length})`, `<select id="only" aria-label="Show"><option value="">All types</option>${Object.entries(LOGS).map(([k, v]) => `<option value="${k}" ${k === only ? 'selected' : ''}>${v[1]}</option>`).join('')}</select>${list_.slice(0, 300).map(row).join('') || '<p class="muted">You have not logged any of these yet.</p>'}`, showLog) : ''}
      <p class="muted"><small>Your garden and log stay in this browser. We never see them.</small></p>`;
    const on = document.getElementById('only'); if (on) on.onchange = () => { only = on.value; showLog = true; log(); };
    document.getElementById('entry').onsubmit = e => {
      e.preventDefault(); const p = find(document.getElementById('lp').value);
      if (!p) { say('Pick a plant from the guide first.'); return; }
      if (!room(p.id) || !mayLog()) return;
      if (!garden.includes(p.id)) garden.push(p.id);
      addLog(p.id, kind, document.getElementById('ln').value.trim()); say(`${p.common}: ${LOGS[kind][1].toLowerCase()} saved`); showLog = true; log(); onePage('log');
    };
  }

  // ---------- Mimi vs. the Garden: same plant each day as the app ----------
  const RIDDLE0 = Math.floor(Date.UTC(2026, 11, 18) / 864e5);
  function riddle() {
    const no = day - RIDDLE0 + 1, all = [...F.plants].sort((a, b) => a.id < b.id ? -1 : 1), p = all[((no * 37) % all.length + all.length) % all.length], key = 'bl.riddle.' + no;
    names(); document.title = 'Mimi vs. the Garden · BloomLore';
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
    const put = v => { g.push(v); store.set(key, JSON.stringify(g)); riddle(); };
    if (!over) {
      document.getElementById('guess').onsubmit = e => { e.preventDefault(); const f = find(document.getElementById('gi').value); if (!f) say('That plant is not in the guide. Pick one from the list.'); else if (g.includes(f.id)) say('You already tried that one.'); else put(f.id); };
      document.getElementById('skip').onclick = () => put('-');
    }
  }

  // ---------- About the app ----------
  function about() {
    document.title = 'The BloomLore app';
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

  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.add) { if (!room(d.add)) return; if (!garden.includes(d.add)) garden.push(d.add); saveAll(); say(byId(d.add).common + ' is in your garden'); if (b.className === 'addp') b.outerHTML = '<span class="have">✓</span>'; else route(true); }
    else if (d.drop) { garden = garden.filter(x => x !== d.drop); saveAll(); say('Removed from your garden'); route(true); }
    else if (d.nudge) { const x = b.parentNode.querySelector('.slide'); x.scrollBy({ left: d.nudge * x.clientWidth * 0.85, behavior: 'smooth' }); }
    else if ('plus' in d) plus.open();
    else if (d.story) { story = d.story; route(true); }
    else if (d.water) { if (!mayLog()) return; addLog(d.water, 'water'); say('Watering logged'); route(true); }
    else if (d.kind) { kind = d.kind; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }
    else if (d.pick) document.getElementById('lp').value = d.pick;
    else if (d.del) { logs.splice(+d.del, 1); saveAll(); showLog = true; log(); }
  });

  // ---------- Plant page ----------
  const TABS = [['overview', 'Overview'], ['care', 'Care'], ['learn', 'Learn'], ['market', 'Market']];
  function plant(id, tab) {
    const p = F.plants.find(x => x.id === id);
    if (!p) { app.innerHTML = '<p>Plant not found. <a href="#/">Back to the guide</a></p>'; return; }
    tab = tab || 'overview';
    document.title = `${p.common} (${p.scientific}) · BloomLore`;
    const s = p.sections;
    app.innerHTML = `
      <p class="crumb"><a href="#/plants">&larr; All plants</a></p>
      <figure class="hero"><img src="${BASE}photos/photo-${p.id}.jpg" alt="${esc(p.common)}" width="800" height="530" fetchpriority="high">${CRED[p.id] ? `<figcaption>Photo: <a href="${esc(CRED[p.id].url)}" rel="noopener">${esc(CRED[p.id].artist.replace(/^photo by /i, ""))}</a>, ${esc(CRED[p.id].license)}</figcaption>` : ''}</figure>
      <div class="who"><h1>${esc(p.common)}</h1><p class="muted"><i>${esc(p.scientific)}</i> · ${esc(s.idr.family)}</p>
      ${garden.includes(p.id) ? `<button class="more left" data-drop="${p.id}">✓ In my garden. Remove</button>` : `<button class="primary" data-add="${p.id}">+ Add to my garden</button>`}</div>
      <div class="tabs">${TABS.map(([k, l]) => `<a class="tab ${k === tab ? 'on' : ''}" href="#/plant/${p.id}/${k}">${l}</a>`).join('')}</div>
      <div id="body"></div>
`;
    document.getElementById('body').innerHTML = ({ overview, care, learn, market })[tab](p);
    if (tab === 'market') wireMarket(p);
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
    const ps = (ids || []).map(id => G.plants.find(x => x.id === id)).filter(Boolean);
    return ps.length ? `<div class="chips">${ps.map(x => `<a class="chip" href="#/plant/${x.id}/learn">${esc(x.common)}</a>`).join('')}</div>` : '';
  };
  const eyebrow = s => `<p class="muted" style="margin:0;text-transform:uppercase;font-size:.75rem;letter-spacing:.08em">${esc(s)}</p>`;
  let story = '';
  function lore(sec) {
    if (!L) { app.innerHTML = '<p>Couldn’t load the lore. Please refresh.</p>'; return; }
    const cur = LORE.find(x => x[0] === sec) || LORE[0];
    document.title = `${cur[2]} · BloomLore`;
    const body = {
      botanists: l => l.map(b => `<div class="card" id="${b.id}">${eyebrow(b.years + ' · ' + b.place)}<h2>${esc(b.name)}</h2>
        <p><b>${esc(b.headline)}</b></p><p>${esc(b.story)}</p><p class="muted">${esc(b.legacy)}</p>${chips(b.plants)}<p class="muted"><small>Known for: ${esc(b.source)}</small></p></div>`).join(''),
      pollination: l => l.map(x => `<div class="card" id="${x.id}"><h2>${esc(x.title)}</h2>${x.paragraphs.map(t => `<p>${esc(t)}</p>`).join('')}${chips(x.plants)}</div>`).join(''),
      origins: l => l.map(o => `<div class="card" id="${o.id}">${eyebrow([o.place, o.when].filter(Boolean).join(' · '))}<h2>${esc(o.name)}</h2>
        <p><b>From:</b> ${esc(o.parents)}</p><p>${esc(o.story)}</p>${chips(o.plants)}<p class="muted"><small>Source: ${esc(o.source)}</small></p></div>`).join(''),
      why: l => l.map(w => `<div class="card" id="${w.id}"><h2>${esc(w.title)}</h2><p>${esc(w.body)}</p>${list(w.examples)}${chips(w.plants)}</div>`).join('')
    }[cur[0]];
    const all = L[cur[0]], list = plus.limited() ? all.slice(0, FREE.stories) : all, one = list.find(x => x.id === story) || list[0];
    app.innerHTML = `<div class="tabs">${LORE.map(([k, l]) => `<a class="tab ${k === cur[0] ? 'on' : ''}" href="#/lore/${k}">${l}</a>`).join('')}</div>
      <p class="muted">${esc(cur[3])}</p>
      <div class="names" role="group" aria-label="${esc(cur[2])}">${list.map(x => `<button class="chip ${x === one ? 'on' : ''}" data-story="${x.id}">${esc(x.name || x.title)}</button>`).join('')}${list.length < all.length ? `<button class="chip" data-plus>🔒 ${all.length - list.length} more with Plus</button>` : ''}</div>
      <div class="cap story">${body([one])}</div><p class="muted"><small>${esc(L.intro)}</small></p>`;
    const on = app.querySelector('.names .on'); if (on) { const n = on.parentNode; n.scrollLeft = on.offsetLeft - n.clientWidth / 2 + on.offsetWidth / 2; }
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
    document.title = 'Plant health check · BloomLore';
    app.innerHTML = `${p ? `<p class="crumb"><a href="#/plant/${p.id}">&larr; ${esc(p.common)}</a></p>` : ''}
      <p class="muted">Look at the whole plant, both sides of a few leaves, the stem at the soil, and feel the soil an inch down. Tick everything you see.</p>
      <div class="card cap" id="qs">${F.symptoms.map(s => `<label class="check"><input type="checkbox" value="${esc(s.id)}"><span>${esc(s.question)}</span></label>`).join('')}
        <label class="check"><input type="checkbox" id="pests"><span>Insects or eggs on the plant</span></label></div>
      <button class="primary" id="go">See my plant’s score</button><div id="res"></div>`;
    document.getElementById('go').onclick = () => {
      if (!mayCheck()) return;
      const picked = F.symptoms.filter(s => document.querySelector(`#qs input[value="${s.id}"]`).checked);
      const pests = document.getElementById('pests').checked;
      const score = Math.max(5, 100 - picked.reduce((a, s) => a + s.weight, 0) - (pests ? 8 : 0));
      const summary = !picked.length && !pests ? 'You did not report any problems. Keep up the current care.' : score >= 75 ? 'Minor issues. Small care changes should fix them.' : score >= 50 ? 'Stressed. Start with the fixes below.' : 'Serious problems. Act on the urgent steps today.';
      document.getElementById('res').innerHTML = `<div class="card"><div class="score">${score}<small style="font-size:1rem" class="muted"> / 100</small></div>
        <h2 style="margin-top:6px">${grade(score)}</h2><p>${summary}</p></div>
        ${picked.length ? `<div class="card"><h2>Why the leaves look this way</h2>${picked.map(s => s.causes.map(c => `
          <p><b>${esc(c.cause)}</b><span class="badge">${esc(c.likelihood)} likelihood</span><br><span class="muted">${esc(s.question)}</span><br>
          <b>Evidence:</b> ${esc(c.evidence)}<br><b>Fix:</b> ${howto(c.fix, p ? p.common : '')}</p>`).join('')).join('')}</div>` : ''}
        ${pests ? `<div class="card"><p>Identify the pest using the plant’s Care tab, then start with the natural controls.</p></div>` : ''}
        ${cta('Save checks over time and watch the score improve in the app.')}`;
      document.getElementById('res').scrollIntoView({ behavior: 'smooth' });
    };
  }

  function credits() {
    document.title = 'Photo credits · BloomLore';
    app.innerHTML = `<p><a href="#/plants">&larr; All plants</a></p><h1>Photo credits</h1>
      <p class="muted">Plant photos are free-licensed images from Wikimedia Commons, resized for this guide. Thank you to every photographer.</p>
      <div class="card credlist">${Object.values(CRED).sort((a, b) => a.plant.localeCompare(b.plant)).map(c => `<p><b>${esc(c.plant)}</b><br><a href="${esc(c.url)}" rel="noopener">${esc(c.artist)}</a> · ${esc(c.license)}</p>`).join('')}</div>`;
  }

  // ---------- Fold any card by tapping its heading (closed to start) ----------
  app.addEventListener('click', e => {
    const h = e.target.closest('.card > h2:not(.plain)');
    if (!h || e.target.closest('a')) return;
    const folded = h.parentElement.classList.toggle('folded');
    if (!folded) app.querySelectorAll('.card:not(.folded)').forEach(c => { const o = c !== h.parentElement && c.querySelector(':scope > h2:not(.plain)'); if (o) { c.classList.add('folded'); o.setAttribute('aria-expanded', 'false'); } });
    h.setAttribute('aria-expanded', String(!folded));
  });

  // Keyboard: Enter or Space folds too.
  app.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.card > h2:not(.plain)')) { e.preventDefault(); e.target.click(); }
  });

  // ---------- Router ----------
  let turn = 0;
  function route(stay) {
    const parts = location.hash.replace(/^#\/?/, '').split('/'), page = parts[0] || 'home', mine = ++turn;
    const tab = { plant: 'plants', home: '', credits: 'app' }[page] === undefined ? page : { plant: 'plants', home: '', credits: 'app' }[page];
    document.querySelectorAll('.tabbar a').forEach(a => { if (a.dataset.t === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const y = window.scrollY, draw = () => {
      if (mine !== turn) return;
      onePage(tab); document.body.dataset.p = page;
      ({ garden: gardenPage, today: todayPage, plant: () => plant(parts[1], parts[2]), health: () => health(parts[1]), riddle, credits, lore: () => lore(parts[1]), plants, log, app: about }[page] || home)();
      foldCards(page);
      app.querySelectorAll('.card > h2:not(.plain)').forEach(h => { h.tabIndex = 0; });
      app.hidden = !app.innerHTML; window.scrollTo(0, stay === true ? y : 0);
    };
    const need = /^(plant|health|riddle)$/.test(page) ? full() : /^(lore|credits|today)$/.test(page) ? words() : null;
    if (need) { if (page === 'plant' || !F) app.innerHTML = '<p class="muted">Opening&hellip;</p>'; need.then(draw, () => { app.innerHTML = '<p>Couldn’t load this page. Please refresh.</p>'; }); } else draw();
  }

  // Every section starts closed, and opening one closes the others, so the page always fits the screen.
  function foldCards(page) {
    if (!/^(plant|health)$/.test(page)) return;
    app.querySelectorAll('.card').forEach(c => { const h = c.querySelector(':scope > h2:not(.plain)'); if (h) { c.classList.add('folded'); h.setAttribute('aria-expanded', 'false'); } });
  }
  document.addEventListener('toggle', e => { const d = e.target; if (d.open && d.classList.contains('fold')) app.querySelectorAll('.fold[open]').forEach(x => { if (x !== d) x.open = false; }); }, true);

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

  // Back-to-top button: shows once you scroll down a screen.
  const top = document.createElement('button');
  top.className = 'totop'; top.type = 'button'; top.setAttribute('aria-label', 'Back to top'); top.innerHTML = '&uarr;';
  top.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  document.body.appendChild(top);
  const showTop = () => top.classList.toggle('on', window.scrollY > window.innerHeight * 0.8);
  window.addEventListener('scroll', showTop, { passive: true });
  // Speed: the first screen only needs the light list. Lore and the full plant pages (much bigger) follow once it is on screen.
  const get = f => fetch(BASE + f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
  let fullP, wordsP;
  function full() { return F ? Promise.all([words()]) : fullP || (fullP = Promise.all([get('guide.json'), words()]).then(([j]) => { F = j; }).catch(e => { fullP = null; throw e; })); }
  function words() { return wordsP || (wordsP = Promise.all([get('lore.json'), get('credits.json').catch(() => [])]).then(([lo, c]) => { L = lo; c.forEach(x => { CRED[x.id] = x; }); const d = document.getElementById('lotd'); if (d) d.innerHTML = loreToday(); }).catch(e => { wordsP = null; throw e; })); }
  const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1200));
  get('index.json').then(j => { G = j; window.addEventListener('hashchange', route); route(); window.addEventListener('load', later); if (document.readyState === 'complete') later(); })
    .catch(() => { app.innerHTML = '<p>Couldn’t load the guide. Please refresh.</p>'; });
  let begun = false;
  const later = () => { if (begun) return; begun = true; idle(() => { words().catch(() => {}); goOffline(); setTimeout(() => full().catch(() => {}), 2500); }); };
})();
