// BurrowLore in the browser: the parts every room shares.
// Rooms are the .pop sheets with data-play. The room's script and the words are fetched the first time it opens.
// Everything a child makes or wins is kept in this browser (localStorage), and nothing is sent anywhere.
(() => {
  const BASE = new URL('..', document.currentScript.src).href, V = '?v=2';
  const FILES = { little: 'letters numbers shapes guess rhymes trace mix stickers experiments make idea play kick-the-can simon-says i-see-something story-in-turns', earth: 'earth', sky: 'name-it stars planets moon-phases', music: 'music instrument listen music-lore meet-instruments homemade theory', night: 'stories night-sounds', big: 'big-kids journal sudoku balloon code wordsearch picture maze tower solitaire quizzes play-together deeper notebook reading game-maker', boards: 'chess checkers mancala', grown: 'family-voice out-and-about' };
  const fileOf = {}; for (const f in FILES) FILES[f].split(' ').forEach(r => fileOf[r] = f);
  const rooms = {}, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---- small helpers ---- */
  function h(sel, props, ...kids) {
    const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
    if (props && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
    for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k in e && !k.includes('-') && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? (k.startsWith('aria-') ? 'true' : '') : v); }
    if (tag === 'button' && !(props && props.type)) e.type = 'button';
    e.append(...kids.flat(9).filter(x => x != null && x !== false).map(x => x.nodeType ? x : String(x))); return e;
  }
  const load = (k, d) => { try { const v = localStorage.getItem('burrowlore.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem('burrowlore.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const rand = n => Math.floor(Math.random() * n), pick = a => a[rand(a.length)], between = (a, b) => a + rand(b - a + 1);
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const rgb = c => Array.isArray(c) ? `rgb(${c.slice(0, 3)})` : c;

  /* ---- the reading voice: the app's own recordings, with the device's voice for anything they don't cover ---- */
  const NUM = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
  let index = null, turn = 0, player = null; const clips = new Map();
  const voiceIndex = () => index || (index = fetch(BASE + 'audio/voice.json').then(r => r.json()).catch(() => ({})));
  function key(text) {
    let s = text.toLowerCase().replace(/^[ .!?,\n]+|[ .!?,\n]+$/g, ''); if (/^\d+$/.test(s) && NUM[+s]) s = NUM[+s];
    let x = 14695981039346656037n; for (const b of new TextEncoder().encode(s)) x = BigInt.asUintN(64, (x ^ BigInt(b)) * 1099511628211n); return x.toString(16);
  }
  function clip(text) {   // one sentence, as a playable address, or null
    const k = key(text); if (clips.has(k)) return clips.get(k);
    const p = voiceIndex().then(async ix => {
      const at = ix[k]; if (!at) return null; const stop = new AbortController();
      const r = await fetch(BASE + 'audio/voice.pack', { headers: { Range: `bytes=${at[0]}-${at[0] + at[1] - 1}` }, signal: stop.signal });
      if (r.status !== 206) { stop.abort(); return null; }   // never pull the whole 40 MB
      return URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'audio/mp4' }));
    }).catch(() => null);
    clips.set(k, p); p.then(u => { if (!u) clips.delete(k); }); return p;
  }
  function deviceVoice(text, lang, mine) {
    return new Promise(done => {
      if (!('speechSynthesis' in window)) return setTimeout(done, 300 + text.length * 60);
      const all = speechSynthesis.getVoices(), near = all.filter(v => v.localService && v.lang.replace('_', '-').slice(0, 2) === lang.slice(0, 2));
      if (all.length && !near.length) return setTimeout(done, 300 + text.length * 60);   // only voices that work on the device itself
      const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = .85; const v = near.find(x => x.lang.replace('_', '-') === lang) || near[0]; if (v) u.voice = v;
      const t0 = Date.now(), least = 300 + text.length * 60, end = () => { clearTimeout(t); setTimeout(done, Math.max(0, (mine === turn ? least / 2 : 0) - (Date.now() - t0))); }, t = setTimeout(end, 2500 + text.length * 130); u.onend = u.onerror = end;   // a device without a voice still gives time to read if (mine === turn) speechSynthesis.speak(u);
    });
  }
  function hush() { turn++; if (player) { player.pause(); player = null; } if ('speechSynthesis' in window) speechSynthesis.cancel(); duck(false); }
  async function say(text, o = {}) {
    hush(); const mine = turn, lang = o.lang || 'en-US'; if (!text) return false;
    const bits = String(text).replace(/\n+/g, ' ').match(/[^.!?]+[.!?]+["'’”)]*(?=\s|$)|.+$/g) || [text]; duck(true);
    const got = lang.startsWith('en') ? bits.map((b, i) => i < 2 ? clip(b) : null) : [];
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i].trim(); if (!b) continue;
      const url = lang.startsWith('en') ? await (got[i] || clip(b)) : null; if (mine !== turn) return false;
      if (bits[i + 1] && lang.startsWith('en')) got[i + 1] = got[i + 1] || clip(bits[i + 1]);
      const heard = url && await new Promise(done => { const a = player = new Audio(url); a.onended = () => done(true); a.onerror = () => done(false); a.onpause = () => { if (mine !== turn) done(true); }; a.play().catch(() => done(false)); });
      if (!heard && mine === turn) await deviceVoice(b, lang, mine);
      if (mine !== turn) return false;
    }
    duck(false); return true;   // true when it was heard to the end
  }
  let soundOn = load('sound', false);
  const speak = t => { if (soundOn) say(t); };
  const setSound = on => { soundOn = on; save('sound', on); if (!on) hush(); document.querySelectorAll('.vox').forEach(paintVox); };
  const paintVox = b => { b.textContent = soundOn ? '🔊 Reading aloud' : '🔈 Read aloud'; b.setAttribute('aria-pressed', soundOn); };
  const vox = again => { const b = h('button.pill.vox', { onclick: () => { setSound(!soundOn); if (soundOn && again) say(typeof again === 'function' ? again() : again); } }); paintVox(b); return b; };
  const sayBtn = (words, o) => h('button.say', { 'aria-label': 'Hear it', onclick: e => { e.stopPropagation(); say(typeof words === 'function' ? words() : words, o); } }, '🔊');

  /* ---- longer sounds: one at a time, and softer while the voice speaks ---- */
  const music = { el: null, id: '', vol: 1, on: new Set(), play(id, { loop = true, vol = .6 } = {}) { this.stop(); const a = this.el = new Audio(BASE + `audio/${id}.mp3`); this.id = id; this.vol = vol; a.loop = loop; a.volume = vol; a.onended = () => this.stop(); a.play().catch(() => this.stop()); this.tell(); }, stop() { if (this.el) { this.el.pause(); this.el = null; } this.id = ''; this.tell(); }, toggle(id, o) { if (this.id === id) this.stop(); else this.play(id, o); }, tell() { this.on.forEach(f => f(this.id)); } };
  const duck = on => { if (music.el) music.el.volume = on ? music.vol * .25 : music.vol; };
  const chime = () => { const a = new Audio(BASE + 'audio/star-chime.mp3'); a.volume = .6; a.play().catch(() => {}); };

  /* ---- stars and stickers ---- */
  const starKeys = ['letters', 'numbers', 'shapes', 'experiments', 'rhymes', 'sky', 'earth'];
  const stars = k => load('stars.' + k, 0), total = () => starKeys.reduce((n, k) => n + stars(k), 0);
  let stickerList = null; const stickers = () => stickerList || (stickerList = [...B.c.letterAnimals.flatMap((a, i) => [B.c.favourites[i], a]), ...B.c.favourites.slice(B.c.letterAnimals.length)]);
  const unlocked = t => t <= 0 ? 0 : Math.min(stickers().length, 1 + Math.floor((t - 1) / 2));
  function star(k) { const was = unlocked(total()); save('stars.' + k, stars(k) + 1); const now = unlocked(total()); chime(); party(); return now > was ? stickers()[now - 1] : null; }
  function party() {
    if (calm) return; const colours = ['#E8545C', '#F5A623', '#3AAA60', '#3C8CD8', '#A070D8', '#F07FB0'], box = h('div.party', { 'aria-hidden': 'true' });
    for (let i = 0; i < 46; i++) box.append(h('i', { style: `left:${rand(100)}%;background:${pick(colours)};animation-delay:${Math.random() * .5}s;animation-duration:${1.6 + Math.random() * 1.4}s;--t:${rand(720) - 360}deg` }));
    (document.querySelector('.sheet[open]') || document.body).append(box); setTimeout(() => box.remove(), 3600);
  }

  /* ---- a grown-up times table before anything that leaves BurrowLore or opens grown-up tools ---- */
  function grownUp(then, why = 'This part is for a grown-up.') {
    let a = between(12, 19), b = between(3, 9);
    const q = h('span'), box = h('input', { inputMode: 'numeric', autocomplete: 'off' }), note = h('p.soft', { 'aria-live': 'polite' });
    const roll = () => { a = between(12, 19); b = between(3, 9); q.textContent = `${a} × ${b} = `; box.setAttribute('aria-label', `${a} times ${b}`); };
    roll();
    const d = h('dialog.ask', h('form', { onsubmit: e => { e.preventDefault(); if (parseInt(box.value.trim(), 10) === a * b) { d.close(); then(); } else { note.textContent = 'Not quite. Here is a new one.'; box.value = ''; roll(); box.focus(); } } }, h('h3', 'Ask a grown-up'), h('p', why), h('p.sum', q, box), note, h('div.row', h('button.btn.quiet', { type: 'button', onclick: () => d.close() }, 'Go back'), h('button.btn', { type: 'submit' }, 'Open'))));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  }
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="http"]'); if (!a || a.host === location.host || a.host === 'brunchlore.com' || a.dataset.grownOk === '1') return; e.preventDefault(); grownUp(() => window.open(a.href, '_blank', 'noopener'), 'This link leaves BurrowLore.'); });

  /* ---- browser IndexedDB store for Family voice & bedtime story recordings ---- */
  let vdb = null;
  const openVDB = () => vdb ? Promise.resolve(vdb) : new Promise((ok, no) => {
    const r = indexedDB.open('burrowlore-voice', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('clips')) r.result.createObjectStore('clips', { keyPath: 'id' }); };
    r.onsuccess = () => ok(vdb = r.result);
    r.onerror = () => no(r.error);
  });
  const voiceDB = {
    all: () => openVDB().then(db => new Promise((ok, no) => { const r = db.transaction('clips', 'readonly').objectStore('clips').getAll(); r.onsuccess = () => ok((r.result || []).sort((a, b) => (b.at || 0) - (a.at || 0))); r.onerror = () => no(r.error); })),
    get: id => openVDB().then(db => new Promise((ok, no) => { const r = db.transaction('clips', 'readonly').objectStore('clips').get(id); r.onsuccess = () => ok(r.result || null); r.onerror = () => no(r.error); })),
    put: rec => openVDB().then(db => new Promise((ok, no) => { const r = db.transaction('clips', 'readwrite').objectStore('clips').put(rec); r.onsuccess = () => ok(rec); r.onerror = () => no(r.error); })),
    del: id => openVDB().then(db => new Promise((ok, no) => { const r = db.transaction('clips', 'readwrite').objectStore('clips').delete(id); r.onsuccess = () => ok(); r.onerror = () => no(r.error); }))
  };

  /* ---- rooms ---- */
  let open = null, words = null; const scripts = {};
  const content = () => words || (words = fetch(BASE + 'play/content.json' + V).then(r => { if (!r.ok) throw 0; return r.json(); }).then(c => B.c = c).catch(e => { words = null; throw e; }));
  const script = f => scripts[f] || (scripts[f] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + `play/${f}.js` + V; s.onload = ok; s.onerror = () => { delete scripts[f]; no(); }; document.head.append(s); }));
  function close() { if (!open) return; const o = open; open = null; o.off.forEach(f => { try { f(); } catch (e) {} }); hush(); if (!o.keep) music.stop(); o.box.remove(); }
  async function enter(pop) {
    close(); const id = pop.dataset.play, box = h('div.room-play'), me = open = { id, box, off: [], keep: false }; pop.prepend(box);
    const wait = setTimeout(() => box.append(h('p.soft.wait', 'Getting ready…')), 250);
    try { await Promise.all([content(), script(fileOf[id])]); } catch (e) { clearTimeout(wait); if (open === me) box.replaceChildren(h('p', 'This part could not load. Check the internet and try again.'), h('button.btn', { onclick: () => enter(pop) }, 'Try again')); return; }
    clearTimeout(wait); if (open !== me) return; box.replaceChildren();
    rooms[id](box, { off: f => me.off.push(f), keepMusic: () => me.keep = true, title: t => { const s = document.querySelector('.stitle'); if (s) s.textContent = t; }, top: () => { const s = document.querySelector('.sbody'); if (s) s.scrollTop = 0; }, alive: () => open === me, arg: pop.dataset.arg });
  }
  document.addEventListener('shown', e => { if (e.target.dataset.play) enter(e.target); else close(); });
  document.addEventListener('close', e => { if (e.target.classList && e.target.classList.contains('sheet')) close(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  // Done starts the sheet's way out, so the voice should stop right then.
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.shead .ok,.shead .prev')) { hush(); } });

  const tiles = (list, cls = '') => h('div.tiles' + (cls && '.' + cls), list.map(t => h(t.href ? 'a.tl' : 'button.tl', { href: t.href, onclick: t.go, style: t.c ? `--c:${t.c}` : null, 'aria-pressed': t.on }, t.img ? h('img', { src: BASE + 'img/play/' + t.img + '.webp', alt: '', loading: 'lazy' }) : h('i', { 'aria-hidden': 'true' }, t.e), h('b', t.t), t.d && h('small', t.d))));
  const seg = (label, list, now, go) => { const el = h('div.seg', { role: 'group', 'aria-label': label }); const draw = v => el.replaceChildren(...list.map(([k, t]) => h('button', { 'aria-pressed': k === v, onclick: () => { draw(k); go(k); } }, t))); draw(now); return el; };
  const back = (label, go) => h('button.back', { onclick: go }, '‹ ' + label);
  const B = window.Burrow = { h, load, save, rand, pick, between, shuffle, cap, day, rgb, say, hush, speak, sayBtn, vox, sound: () => soundOn, music, chime, stars, total, stickers, unlocked, star, party, grownUp, voiceDB, tiles, seg, back, calm, BASE, room: (id, f) => rooms[id] = f, c: null };
  // A room opened by its address was shown before this script was ready.
  const now = document.querySelector('.sheet[open] .pop[data-play]'); if (now) enter(now);
  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register(BASE + 'sw.js').catch(() => {}));
})();
