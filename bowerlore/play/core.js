// BowerLore in the browser: what every room shares, and the family's own records.
// A room is a function that draws into a box. Boxes are <div data-room="passport"> on the page, or sheets opened by #grade and so on.
// Everything a family writes is kept in this browser (localStorage "bowerlore.family"), in the same shape as the app's own file. It is not sent anywhere.
(() => {
  const BASE = new URL('..', document.currentScript.src).href, V = '?v=3';
  const FILES = { tools: 'toolbox clock timer compass sundial ruler protractor calculator', wonders: 'wonders', weather: 'outside week', rooms: 'home passport children grade objective states practice yardlore page species table recipe lorebook said jokes yours', more: 'ask sources safety install welcome' };
  const fileOf = {}; for (const f in FILES) FILES[f].split(' ').forEach(r => fileOf[r] = f);
  const rooms = {}, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---- small helpers ---- */
  function h(sel, props, ...kids) {
    const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
    if (props && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
    for (const k in props || {}) {
      const v = props[k]; if (v == null || (v === false && !k.startsWith('aria-'))) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k in e && !k.includes('-') && k !== 'list') e[k] = v; else e.setAttribute(k, String(v));
    }
    if (tag === 'button' && !(props && props.type)) e.type = 'button';
    e.append(...kids.flat(9).filter(x => x != null && x !== false).map(x => x.nodeType ? x : String(x))); return e;
  }
  const ICONS = { check: 'm5 12.500 4.500 4.500L19 7.500', out: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7', list: 'M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1', star: 'm12 3 2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17.200l-5.600 3.100 1.200-6.300L3 9.600l6.300-.8z', note: 'M4 5h16v11H9l-5 4z', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' };
  const icon = (k, cls = '') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'bi ' + cls); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${ICONS[k]}"/>`; return s; };
  const read = (k, d) => { try { const v = localStorage.getItem('bowerlore.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem('bowerlore.' + k, JSON.stringify(v)); return true; } catch (e) { toast('This browser is not keeping what you write. Check that it is not in a private window and has space left.'); return false; } };
  const id = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
  const dayKey = d => { d = d ? new Date(d) : new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const short = d => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const text = (s, max = 600) => String(s || '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max), line = (s, max = 120) => text(String(s || '').replace(/\n/g, ' '), max);
  const start = new Date(new Date().getFullYear(), 0, 1), dayOfYear = Math.max(0, Math.round((new Date(dayKey() + 'T12:00') - start) / 864e5 - .5));
  const era = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const rotate = (list, n) => n >= list.length ? list : Array.from({ length: n }, (_, i) => list[((era * n) % list.length + i) % list.length]);

  /* ---- the family's records ---- */
  const blank = () => ({ stamps: {}, evidence: {}, journal: [], species: [], dinners: Array(7).fill(''), recipes: [], lore: [], week: { outdoors: '', story: '', sport: '' }, selectedGrade: 'k', moreGrades: [], wishes: [], children: [], activeChildID: null, outsidePlace: null, highGuesses: {}, homeState: '', threeRule: false });
  let data = Object.assign(blank(), read('family', null) || bringOver()), own = null;
  // The earlier page kept a few boxes under other names. Bring them along once.
  function bringOver() {
    const d = {}, old = k => { const v = read(k, null); return typeof v === 'string' ? v : ''; }, when = s => { const t = Date.parse(s); return new Date(isNaN(t) ? Date.now() : t).toISOString(); };
    d.dinners = 'monday tuesday wednesday thursday friday saturday sunday'.split(' ').map(x => old('dinner.' + x)); d.week = { outdoors: old('outdoors'), story: old('story'), sport: old('sport') };
    const l = k => { const v = read(k, []); return Array.isArray(v) ? v : []; };
    d.lore = l('lore').map(x => ({ id: id(), date: when(x.day), kind: x.kind || 'Noticed', text: x.text || '', lines: [] }));
    d.journal = l('yard').map(x => { const e = { id: id(), date: when(x.day), weather: '', sky: '', plant: '', animal: '' }; String(x.text || '').split(/(?:^|\. )(?=(?:Weather|Sky|Plant|Animal): )/).forEach(p => { const m = /^(Weather|Sky|Plant|Animal): ([\s\S]*)$/.exec(p); if (m) e[m[1].toLowerCase()] = m[2]; }); return e; });
    return d;
  }
  let soon = 0;
  const keep = () => { if (own) return; clearTimeout(soon); soon = setTimeout(flush, 250); };
  let asked = false; const flush = () => { clearTimeout(soon); soon = 0; if (own) return; write('family', data); if (!asked) { asked = true; persist(); } };
  addEventListener('pagehide', () => { if (soon) flush(); });
  addEventListener('storage', e => { if (e.key === 'bowerlore.family' && e.newValue && !own) { try { data = Object.assign(blank(), JSON.parse(e.newValue)); redraw(); } catch (x) {} } });
  const changed = () => { keep(); redraw(); };

  /* ---- passports: one for the family, or one for each child ---- */
  const child = () => data.children.find(c => c.id === data.activeChildID) || data.children[0];
  const owner = () => child() ? child().id : 'family', key = (g, code) => `${owner()}|${g}|${code}`;
  const current = () => child() ? child().gradeID : data.selectedGrade;
  const currents = () => data.children.length ? [...new Set(data.children.map(c => c.gradeID))] : [data.selectedGrade, ...data.moreGrades.filter(g => g !== data.selectedGrade)];
  const evidence = (g, code) => data.evidence[key(g, code)] || [], sightings = (g, code) => new Set(evidence(g, code).map(e => dayKey(e.date))).size;
  const grade = g => B.c.grades.find(x => x.id === g), count = g => grade(g).codes.filter(c => data.stamps[key(g, c)]).length;
  function addEvidence(g, code, words) {
    const k = key(g, code), notes = data.evidence[k] || []; if (notes.length >= 30) return toast('Thirty notes is the most for one objective.');
    data.evidence[k] = [...notes, { id: id(), date: new Date().toISOString(), text: line(words, 200) }];
    if (data.threeRule && !data.stamps[k] && sightings(g, code) >= 3) data.stamps[k] = new Date().toISOString();
  }
  function tapObjective(g, code) {
    const k = key(g, code); if (data.stamps[k]) delete data.stamps[k]; else if (!data.threeRule) data.stamps[k] = new Date().toISOString();
    else { if (!evidence(g, code).some(e => dayKey(e.date) === dayKey())) addEvidence(g, code, ''); if (!data.stamps[k] && sightings(g, code) >= 3) data.stamps[k] = new Date().toISOString(); }
    changed();
  }
  function addChild(name, g) {
    const n = line(name, 30); if (!n || data.children.length >= 20) return;
    const c = { id: id(), name: n, gradeID: g || 'k' };
    if (!data.children.length) for (const box of [data.stamps, data.evidence]) for (const k of Object.keys(box)) if (k.startsWith('family|')) { box[c.id + k.slice(6)] = box[k]; delete box[k]; }
    data.children.push(c); data.activeChildID = c.id; changed();
  }
  function removeChild(c) {
    const was = JSON.stringify(data); for (const box of [data.stamps, data.evidence]) for (const k of Object.keys(box)) if (k.startsWith(c.id + '|')) delete box[k];
    data.children = data.children.filter(x => x !== c); if (data.activeChildID === c.id) data.activeChildID = data.children[0] ? data.children[0].id : null; changed(); toast(`${c.name}’s passport is removed.`, () => { data = JSON.parse(was); changed(); });
  }
  function remove(list, item, what) { const i = data[list].indexOf(item); if (i < 0) return; data[list].splice(i, 1); changed(); toast(what + ' removed.', () => { data[list].splice(i, 0, item); changed(); }); }

  /* ---- free amounts: the app's own daily numbers (Model/Limits.swift). Like the app, they only count once BowerLore Plus is on sale. ---- */
  const FREE = { loreEntry: [5, 'lore entries'], dialogueLine: [5, 'lines of dialogue'], wish: [3, 'wishes'], journalPage: [2, 'journal pages'], species: [5, 'new living things'], recipe: [2, 'recipe cards'], practiceTest: [3, 'new practice tests'], dadJoke: [10, 'more dad jokes'] };
  const shop = () => { const P = window.LorePlus; return P && P.apps.bowerlore ? (B._shop = B._shop || P.app('bowerlore')) : null; };
  const plus = () => { const s = shop(); return !s || !s.limited(); };
  const left = f => { const s = shop(); return s ? s.left(f, FREE[f][0]) : Infinity; };
  const use = f => { const s = shop(); return !s || s.use(f, FREE[f][0], `That’s all of today’s free ${FREE[f][1]}. Come back tomorrow for more. Everything you saved stays right where it is.`); };
  const may = f => { if (left(f) > 0) return true; use(f); return false; };
  const footer = f => plus() ? null : h('p.fine', `Free today: ${left(f)} of ${FREE[f][0]} ${FREE[f][1]} left. More tomorrow, or a grown-up can turn on BowerLore Plus for as many as you like.`);
  const openPlus = why => { const s = shop(); if (s) s.open(why); };
  addEventListener('loreplus', () => redraw());

  /* ---- messages, sharing and printing ---- */
  const top = () => [...document.querySelectorAll('dialog[open]')].pop() || document.body;
  // Says a change out loud to a screen reader. The box is there before the words are, so they are heard.
  function tell(words) { const at = top(); let t = at.querySelector(':scope > .bw-say'); if (!t) { t = h('div.bw-say', { role: 'status' }); at.append(t); } t.textContent = ''; setTimeout(() => { t.textContent = words; }, 80); }
  // A message stays longer when it has an Undo, and for as long as a finger, the pointer or the keyboard is on it.
  function toast(words, undo) {
    document.querySelectorAll('.bw-toast').forEach(t => t.remove()); let timer = 0;
    const t = h('div.bw-toast', words, undo && h('button', { onclick: () => { t.remove(); undo(); } }, 'Undo')), wait = () => { clearTimeout(timer); timer = setTimeout(() => t.remove(), undo ? 15000 : 8000); }, hold = () => clearTimeout(timer);
    t.addEventListener('pointerenter', hold); t.addEventListener('focusin', hold); t.addEventListener('pointerleave', wait); t.addEventListener('focusout', wait); top().append(t); wait(); tell(words + (undo ? ' You can undo it.' : ''));
  }
  function print(node) {
    let p = document.getElementById('bw-print'); if (!p) { p = h('div', { id: 'bw-print' }); document.body.append(p); } p.replaceChildren(node); window.print(); addEventListener('afterprint', () => p.remove(), { once: true }); setTimeout(() => p.remove(), 6e4);
  }
  function saveFile(name, words, type = 'text/plain') { const a = h('a', { href: URL.createObjectURL(new Blob([words], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
  // Share, copy, save or print a piece of text. get() is called only when a button is pressed.
  function shareRow(name, get, o = {}) {
    return h('div.row', navigator.share && h('button.pill', { onclick: async () => { const t = await get(); navigator.share({ title: name, text: t }).catch(() => {}); } }, icon('out'), 'Share'),
      h('button.pill', { onclick: async () => { const t = await get(); try { await navigator.clipboard.writeText(t); toast('Copied.'); } catch (e) { toast('This browser did not allow copying. Save it as a file instead.'); } } }, 'Copy'),
      h('button.pill', { onclick: async () => saveFile(name.replace(/[^\w ]+/g, '').replace(/ /g, '-') + (o.csv ? '.csv' : '.txt'), await get(), o.csv ? 'text/csv' : 'text/plain') }, 'Save as a file'),
      !o.csv && h('button.pill', { onclick: async () => print(h('pre', await get())) }, 'Print'));
  }

  /* ---- drawing rooms ---- */
  const live = new Map(), scripts = {}; let words = null;   // box -> { name, off }
  const content = () => words || (words = fetch(BASE + 'play/data/start.json' + V).then(r => { if (!r.ok) throw 0; return r.json(); }).then(c => B.c = c).catch(e => { words = null; throw e; }));
  const files = {}, json = p => files[p] || (files[p] = fetch(BASE + p + V).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { delete files[p]; throw e; }));
  const script = f => scripts[f] || (scripts[f] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + `play/${f}.js` + V; s.onload = ok; s.onerror = () => { delete scripts[f]; no(); }; document.head.append(s); }));
  const focusable = box => [...box.querySelectorAll('a[href],button:not(:disabled):not(.lvb),input,select,textarea,summary')];
  async function mount(box, name) {
    unmount(box); box.classList.add('bw'); const me = { name, off: [], turn: 0 }; live.set(box, me);
    const wait = setTimeout(() => { if (!box.childNodes.length) box.append(h('p.soft', 'Opening…')); }, 300);
    try { await Promise.all([content(), script(fileOf[name])]); } catch (e) { if (live.get(box) === me) box.replaceChildren(h('p', 'This part could not load. Check the internet and try again.'), h('button.btn', { onclick: () => mount(box, name) }, 'Try again')); return; } finally { clearTimeout(wait); }
    if (live.get(box) === me) await paint(box, me);
  }
  async function paint(box, me) {
    me.off.forEach(f => f()); me.off = []; const turn = ++me.turn, act = document.activeElement, at = box.contains(act) ? focusable(box).indexOf(act) : -1, open = [...box.querySelectorAll('details[data-k]')].map(d => [d.dataset.k, d.open]);
    const near = box.closest('.sbody,.in'), y = near ? near.scrollTop : 0;
    const ctx = { off: f => me.off.push(f), redraw: () => live.get(box) === me && paint(box, me), alive: () => live.get(box) === me && me.turn === turn, title: t => { const s = document.querySelector('.sheet .stitle'); if (s && box.closest('.sheet')) s.textContent = t; } };
    let out; try { out = await rooms[me.name](ctx, box); } catch (e) { console.error(e); out = [h('p', 'This part could not load. Check the internet and try again.'), h('button.btn', { onclick: ctx.redraw }, 'Try again')]; }
    if (live.get(box) !== me || me.turn !== turn) return;
    box.replaceChildren(...[out].flat(9).filter(x => x != null && x !== false));
    for (const [k, o] of open) { const d = box.querySelector(`details[data-k="${CSS.escape(k)}"]`); if (d) d.open = o; }
    if (at >= 0) { const f = focusable(box)[at]; if (f) f.focus({ preventScroll: true }); } if (near) near.scrollTop = y;
    if (me.after) me.after(); if (window.LoreApp) box.querySelectorAll('.deck').forEach(LoreApp.dots);
  }
  function unmount(box) { const me = live.get(box); if (!me) return; live.delete(box); me.off.forEach(f => f()); }
  const redraw = () => { for (const [box, me] of live) if (!box.isConnected) unmount(box); else if (rooms[me.name]) paint(box, me); };
  // Tabs and dropdowns draw their room the first time they show; sheets draw on opening and let go on closing.
  const wake = el => { const box = el.matches('[data-room]') ? el : el.querySelector('[data-room]'); if (box && !live.has(box)) mount(box, box.dataset.room); };
  document.addEventListener('shown', e => { closeSheet(); if (e.target.dataset.room) mount(e.target, e.target.dataset.room); });
  const closeSheet = () => { for (const box of live.keys()) if (box.matches('.pop')) { unmount(box); box.replaceChildren(); } };
  document.addEventListener('close', e => { if (e.target.classList && e.target.classList.contains('sheet')) { closeSheet(); redraw(); } }, true);
  document.addEventListener('toggle', e => {
    const d = e.target; if (!d.matches) return;
    if (d.matches('.r')) { if (d.open) d.querySelectorAll('[data-room]').forEach(wake); }
    else if (d.open && d.dataset.k && d.dataset.one) d.closest('.bw').querySelectorAll(`details[data-one="${d.dataset.one}"][open]`).forEach(x => { if (x !== d) x.open = false; });
  }, true);
  // Works offline after the first visit.
  if ('serviceWorker' in navigator && isSecureContext) addEventListener('load', () => navigator.serviceWorker.register(BASE + 'sw.js').catch(() => {}));
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.r[open] [data-room]').forEach(wake);
    const tabs = document.querySelectorAll('.scr'); if (!tabs.length) return;
    const see = () => tabs.forEach(s => { if (s.classList.contains('on')) s.querySelectorAll('[data-room]').forEach(wake); });
    see(); tabs.forEach(s => new MutationObserver(see).observe(s, { attributes: true, attributeFilter: ['class'] }));
  });
  /* ---- the device's own settings ---- */
  // Very large text, a zoomed page or a tiny screen: the page has room for few letters in a line, so rows turn into columns (html.tight in comfort.css).
  const root = document.documentElement, fit = () => root.classList.toggle('tight', innerWidth / parseFloat(getComputedStyle(root).fontSize) < 19.5);
  fit(); addEventListener('resize', fit); document.addEventListener('visibilitychange', fit);
  // What a family writes should not be cleared away when the device runs low on space.
  const persist = () => { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); };

  /* ---- on the Home Screen ---- */
  const installed = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true, apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); let prompt = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; redraw(); }); addEventListener('appinstalled', () => { prompt = null; persist(); redraw(); });
  const install = async () => { if (!prompt) return; const p = prompt; prompt = null; p.prompt(); try { await p.userChoice; } catch (e) {} };
  // With very large words the tab bar scrolls sideways: keep the open page's tab in sight.
  const showTab = () => setTimeout(() => { const bar = document.querySelector('.tight .tabbar, .tight .tabs'), a = bar && bar.querySelector('[aria-current]'); if (a) bar.scrollLeft = a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2; }, 60);
  addEventListener('hashchange', showTab); addEventListener('load', showTab);
  // The very first visit opens the welcome, once. A link to one page goes straight to that page, and nothing opens where the browser cannot remember that it did.
  addEventListener('load', () => { if (location.hash || read('welcomed', 0) || localStorage.getItem('bowerlore.family')) return; try { localStorage.setItem('bowerlore.welcomed', '1'); } catch (e) { return; } go('welcome'); });

  /* ---- the last web link that was opened, only until the page closes, so a broken one can be reported in one tap ---- */
  let lastLink = '';
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="http"]'); if (a && !/(^|\.)(brunchlore|apple|stripe)\.com$/.test(a.hostname) && a.origin !== location.origin) { lastLink = a.href; setTimeout(() => document.querySelectorAll('a.broken').forEach(x => { x.href = fixPage(); }), 0); } }, true);
  const fixPage = () => 'https://brunchlore.com/fix/' + (lastLink ? '#' + encodeURIComponent(lastLink) : '');
  const brokenRow = () => h('a.lk.broken', { href: fixPage() }, 'Tell us about a broken link');
  document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('[data-broken]').forEach(x => x.append(brokenRow())));

  const go = hash => { const a = h('a', { href: '#' + hash, hidden: true }); document.body.append(a); a.click(); a.remove(); };
  const back = () => { const s = document.querySelector('.sheet[open]'); if (!s) return; const p = s.querySelector('.prev'); (p.hidden ? s.querySelector('.ok') : p).click(); };

  /* ---- pieces the rooms are made of ---- */
  const card = (c, label, ...kids) => h('section.v', { style: `--c:var(--b-${c})` }, label && h('h2.eye', label), kids);
  // A long list shows its newest rows, and folds the rest away.
  const recent = (k, list, older, row, box, show = 8) => [box(list.slice(0, show).map(row)), list.length > show ? fold(k, older, `${list.length - show} more`, box(list.slice(show).map(row))) : null];
  const seg = (label, list, now, on) => h('div.seg', { role: 'group', 'aria-label': label }, list.map(([k, t]) => h('button', { 'aria-pressed': k === now, onclick: () => on(k) }, t)));
  const fold = (k, title, sub, kids, o = {}) => h('details.fd', { 'data-k': k, 'data-one': o.one || null, open: !!o.open, ontoggle: o.on || null, style: o.c ? `--c:var(--b-${o.c})` : null }, h('summary', h('span', title, sub != null && h('small', sub))), h('div', kids));
  const field = (label, props, el = 'input') => { const f = h(el, props); return h('label.lab', label, f); };
  const tick = (label, on, set) => h('label.tick', h('input', { type: 'checkbox', checked: on, onchange: e => set(e.target.checked) }), h('span', label));
  const link = (url, title, note) => h('a.ln', { href: url, target: '_blank', rel: 'noopener' }, h('b', title), note && h('small', note));
  const x = (what, go) => h('button.x', { 'aria-label': 'Remove ' + what, title: 'Remove', onclick: go }, '×');
  const select = (label, list, now, on, o = {}) => { const s = h("select", { onchange: e => on(e.target.value), "aria-label": o.bare ? label : null }, list.map(([k, t]) => h("option", { value: k, selected: k === now }, t))); return o.bare ? s : h("label.lab", label, s); };
  const later = (() => { let d = {}; try { d = JSON.parse(sessionStorage.getItem('bowerlore.ui') || '{}'); } catch (e) {} return new Proxy(d, { set(o, k, v) { o[k] = v; try { sessionStorage.setItem('bowerlore.ui', JSON.stringify(o)); } catch (e) {} return true; } }); })();

  const B = window.Bower = { recent, tell, installed, apple, install, canInstall: () => !!prompt, brokenRow, BASE, h, icon, rooms, read, write, id, dayKey, short, text, line, dayOfYear, rotate, calm, json, script, card, seg, fold, field, tick, link, x, select, ui: later, go, back, toast, print, saveFile, shareRow, mount, redraw, changed, keep, flush,
    get d() { return data; }, child, owner, key, current, currents, evidence, sightings, grade, count, addEvidence, tapObjective, addChild, removeChild, remove, FREE, plus, left, use, may, footer, openPlus,
    get example() { return !!own; }, showExample(d) { if (own) return; flush(); own = data; data = Object.assign(blank(), d); redraw(); }, hideExample() { if (!own) return; data = own; own = null; redraw(); },
    erase() { if (own) return; data = blank(); flush(); for (const k of 'yard lore outdoors story sport snapshot dinner.monday dinner.tuesday dinner.wednesday dinner.thursday dinner.friday dinner.saturday dinner.sunday'.split(' ')) try { localStorage.removeItem('bowerlore.' + k); } catch (e) {} indexedDB && indexedDB.deleteDatabase('bowerlore'); redraw(); } };
})();
