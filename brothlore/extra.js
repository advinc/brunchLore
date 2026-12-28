// What the app remembers for you, in the browser: books you keep, countries to cook next and countries cooked, your own photos,
// one step at a time while you cook, and the shelf without a connection. All of it stays in this browser (localStorage and IndexedDB).
(() => {
  const $ = (s, el = document) => el.querySelector(s), all = (s, el = document) => [...el.querySelectorAll(s)];
  const load = k => { try { const v = JSON.parse(localStorage.getItem('brothlore.' + k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const save = (k, v) => { try { localStorage.setItem('brothlore.' + k, JSON.stringify(v)); } catch (e) {} };
  const mine = { books: load('books'), next: load('next'), cooked: load('cooked') };
  const make = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
  const button = (cls, text, tap) => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', tap); return b; };
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  const installed = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;

  // A short line at the bottom, read aloud by screen readers. An open sheet sits above the page, so it goes inside.
  let hush; const live = make('p', 'xtoast'); live.setAttribute('role', 'status'); live.hidden = true;
  const tell = words => { (all('dialog[open]').pop() || document.body).append(live); live.hidden = false; live.textContent = ''; requestAnimationFrame(() => { live.textContent = words; }); clearTimeout(hush); hush = setTimeout(() => { live.hidden = true; }, 3600); };

  /* ---- books you keep, countries to cook next, countries cooked ---- */
  const isPlace = el => el.matches('.pop.place,.spot'), names = new Map(), paint = [];
  const places = all('.pop.place[id],.spot[id]'), books = all('.pop.book[id],.c[data-q][id]');
  places.forEach(p => names.set(p.id, p.dataset.name || p.dataset.by.split(':')[0])); books.forEach(b => names.set(b.id, b.dataset.title));
  const flags = new Map(places.map(p => [p.id, $('.flagline img', p) && $('.flagline img', p).getAttribute('src')]));
  const flip = (k, id, first) => { const i = mine[k].indexOf(id); if (i >= 0) mine[k].splice(i, 1); else if (first) mine[k].unshift(id); else mine[k].push(id); save(k, mine[k]); return i < 0; };
  const redraw = () => paint.forEach(f => f());
  const cook = id => { const now = flip('cooked', id); if (now && mine.next.includes(id)) flip('next', id); redraw(); dispatchEvent(new Event('brothlore:cooked')); return now; };
  const globe = !!document.getElementById('ball');

  places.forEach(p => {
    const box = make('div', 'keep'), next = button('btn quiet', '', () => { const on = flip('next', p.id); redraw(); tell(on ? names.get(p.id) + ' is on your list. Find it under On the stove.' : names.get(p.id) + ' is off your list.'); });
    const done = button('btn quiet', '', () => { const on = cook(p.id); if (on) tell(globe ? 'Nice. ' + names.get(p.id) + ' is green on your globe.' : 'Nice. You cooked ' + names.get(p.id) + '.'); });
    paint.push(() => { const c = mine.cooked.includes(p.id); next.hidden = c; next.textContent = mine.next.includes(p.id) ? '✓ On your list to cook next' : '+ Cook this next'; done.textContent = c ? '✓ Cooked' + (globe ? '. It\'s green on your globe.' : '') : 'I cooked something from here'; });
    box.append(next, done); (p.matches('.spot') ? $(':scope > div', p) : p).append(box);
  });
  all('.pop.book,.c').forEach(b => {
    const id = b.id || (books.find(x => x.dataset.title === ($('h3', b) || {}).textContent) || {}).id; if (!id || !books.some(x => x.id === id)) return;
    const k = button('btn quiet keepbook', '', () => { const on = flip('books', id, true); redraw(); tell(on ? 'On your shelf. Find it under On the stove.' : 'Taken off your shelf.'); });
    paint.push(() => { k.textContent = mine.books.includes(id) ? '✓ On your shelf' : 'Keep it on your shelf'; }); b.append(k);
  });
  // The two lists sit under On the stove, as in the app.
  const stove = globe ? $('#cooking') : $('#cooking .in');
  if (stove) {
    const box = make('div', 'mylists'); stove.append(box);
    const row = (id, tick, off) => { const li = make('li'), a = make('a', '', names.get(id)); a.href = '#' + id; if (tick) li.append(tick); if (flags.get(id)) { const f = new Image(44, 33); f.src = flags.get(id); f.alt = ''; a.prepend(f); } li.append(a, off); return li; };
    paint.push(() => {
      const was = box.contains(document.activeElement); box.replaceChildren();
      const part = (title, list, line) => { const h = make('h3', '', title), ul = make('ul'); h.tabIndex = -1; ul.append(...list.map(line)); box.append(h, ul); };
      const cooking = mine.next.filter(id => names.has(id)), kept = mine.books.filter(id => names.has(id));
      const off = (id, k) => { const b = button('off', '✕', () => { flip(k, id); redraw(); tell(names.get(id) + ' is off the list.'); }); b.setAttribute('aria-label', 'Take ' + names.get(id) + ' off the list'); return b; };
      if (cooking.length) part('Cook next', cooking, id => { const t = button('tick', '', () => { cook(id); tell(names.get(id) + ' is cooked and off the list.'); }); t.setAttribute('aria-label', 'I cooked ' + names.get(id)); return row(id, t, off(id, 'next')); });
      if (kept.length) part('Your books', kept, id => row(id, null, off(id, 'books')));
      box.hidden = !box.children.length; if (was) { const h = $('h3', box) || stove.querySelector('h1,h2,a'); if (h) h.focus(); }
    });
  }
  // A check on every tile you have cooked, and the count under the globe.
  const tiles = all('.seats a,.star,.spot > summary').map(t => ({ t, id: t.matches('summary') ? t.parentNode.id : (t.getAttribute('href') || '').slice(1) })).filter(x => places.some(p => p.id === x.id));
  paint.push(() => tiles.forEach(({ t, id }) => { const c = $('.ck', t), on = mine.cooked.includes(id); if (on && !c) { const m = make('b', 'ck', '✓'), s = make('span', 'xsr', ' cooked'); m.append(s); t.append(m); } else if (!on && c) c.remove(); }));
  const picker = $('.picker'); if (picker) { const n = make('p', 'cookedn'); picker.append(n); paint.push(() => { n.hidden = !mine.cooked.length; n.textContent = '✓ You cooked it: ' + mine.cooked.length; }); }
  redraw();
  addEventListener('storage', e => { const k = (e.key || '').replace('brothlore.', ''); if (mine[k]) { mine[k] = load(k); redraw(); dispatchEvent(new Event('brothlore:cooked')); } });

  /* ---- your own photo in place of ours: shrunk to 1200 px, kept in this browser only ---- */
  const db = () => new Promise((ok, no) => { const q = indexedDB.open('brothlore-photos', 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('p', mode), r = fn(t.objectStore('p')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); };
  const shrink = file => new Promise((ok, no) => { const img = new Image(), u = URL.createObjectURL(file); img.onload = () => { const s = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => (b ? ok(b) : no()), 'image/jpeg', .85); }; img.onerror = () => { URL.revokeObjectURL(u); no(); }; img.src = u; });
  const swaps = new Map();
  all('.shot,.media').forEach(fig => {
    const home = fig.closest('.pop[id],.spot[id],.sub[id],.c[id]'), pic = $('img', fig); if (!home || !pic) return;
    const id = home.id, was = { src: pic.getAttribute('src'), set: pic.getAttribute('srcset'), alt: pic.alt, at: pic.style.objectPosition }, bar = make('div', 'ownph'), pick = make('label', 'btn quiet'), word = make('span', '', 'Use my photo'), file = make('input', 'xsr');
    file.type = 'file'; file.accept = 'image/*'; pick.append(word, file);
    const back = button('btn quiet', 'Back to the original photo', () => tx('readwrite', s => s.delete(id)).then(() => { show(null); file.focus(); tell('The original photo is back.'); })); let url = '';
    const show = blob => { if (url) URL.revokeObjectURL(url); url = blob ? URL.createObjectURL(blob) : ''; pic.src = url || was.src; if (blob) pic.removeAttribute('srcset'); else if (was.set) pic.srcset = was.set; pic.alt = blob ? 'Your photo' : was.alt; pic.style.objectPosition = blob ? '50% 50%' : was.at; fig.classList.toggle('own', !!blob); word.textContent = blob ? 'Change my photo' : 'Use my photo'; back.hidden = !blob; };
    file.addEventListener('change', async () => { const f = file.files[0]; file.value = ''; if (!f) return; try { const b = await shrink(f); await tx('readwrite', s => s.put(b, id)); show(b); tell('Your photo is in. It stays in this browser.'); } catch (e) { tell('That picture could not be used. Try another one.'); } });
    back.hidden = true; bar.append(pick, back); fig.after(bar); swaps.set(id, show);
  });
  if (swaps.size && window.indexedDB) tx('readonly', s => s.getAllKeys()).then(ids => ids.forEach(async id => { const show = swaps.get(id); if (show) show(await tx('readonly', s => s.get(id))); })).catch(() => {});

  /* ---- ingredients to tick off, and one step at a time in big letters with the screen kept on ---- */
  all('.pop.dish,#cooking .c,.special .card').forEach(dish => {
    const steps = all('ol > li', dish), needs = [...dish.querySelectorAll('ul:not(.dishes) > li')], title = dish.dataset.title || ($('.star h3', dish.parentNode) || $('h3', dish) || {}).textContent || '';
    needs.forEach(li => { const l = make('label', 'have'), c = make('input'); c.type = 'checkbox'; const s = make('span'); s.append(...li.childNodes); l.append(c, s); li.append(l); });
    if (needs.length) needs[0].parentNode.classList.add('haves');
    if (!steps.length) return;
    const care = $('.care', dish) || (steps[0].parentNode.nextElementSibling && steps[0].parentNode.nextElementSibling.matches('p:not(.pun)') ? steps[0].parentNode.nextElementSibling : null);
    const go = button('btn startcook', 'Start cooking', () => cookMode(title, steps.map(s => s.innerHTML), care ? care.textContent : '', go));
    if (dish.matches('.card')) { const b = $(':scope > .btn', dish); if (b) { const w = make('div', 'two'); b.replaceWith(w); w.append(go, b); } } else { const at = all('.dl', dish)[0] || steps[0].parentNode; at.before(go); }
  });
  function cookMode(title, steps, care, from) {
    let i = 0, lock = null, x0 = null; const d = make('dialog', 'cookmode'), top = make('div', 'ctop'), name = make('h2', '', title), out = button('cdone', 'Done', () => d.close()), bar = make('progress'), box = make('div', 'cstep'), n = make('p', 'cn'), t = make('p', 'ct'), c = make('p', 'cc'), nav = make('div', 'cnav');
    const back = button('btn quiet', 'Back', () => go(-1)), next = button('btn', 'Next', () => (i === steps.length - 1 ? d.close() : go(1)));
    name.id = 'cookname'; d.setAttribute('aria-labelledby', 'cookname'); bar.max = steps.length; bar.setAttribute('aria-label', 'Progress'); box.setAttribute('aria-live', 'polite'); box.tabIndex = 0; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'The step');
    const draw = () => { n.textContent = 'Step ' + (i + 1) + ' of ' + steps.length; t.innerHTML = steps[i]; c.textContent = i === steps.length - 1 ? care : ''; c.hidden = !c.textContent; bar.value = i + 1; back.disabled = !i; next.textContent = i === steps.length - 1 ? 'Finished' : 'Next'; box.scrollTop = 0; };
    const go = by => { const to = Math.min(steps.length - 1, Math.max(0, i + by)); if (to !== i) { i = to; if (!i) next.focus(); draw(); } };
    const awake = () => { if (navigator.wakeLock && !document.hidden && d.open) navigator.wakeLock.request('screen').then(w => { if (d.open) lock = w; else w.release(); }, () => {}); };
    top.append(name, out); box.append(n, t, c); nav.append(back, next); d.append(top, bar, box, nav); document.body.append(d);
    d.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); });
    d.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) d.close(); });
    box.addEventListener('pointerdown', e => { x0 = e.pointerType === 'mouse' ? null : e.clientX; }); box.addEventListener('pointerup', e => { if (x0 === null) return; const by = e.clientX - x0; x0 = null; if (Math.abs(by) > 70) go(by < 0 ? 1 : -1); });
    document.addEventListener('visibilitychange', awake);
    d.addEventListener('close', () => { document.removeEventListener('visibilitychange', awake); if (lock) lock.release().catch(() => {}); d.remove(); from.focus(); });
    draw(); d.showModal(); next.focus(); awake();
  }

  if (!document.querySelector('.pop')) all('#about h3').forEach(h => h.setAttribute('aria-level', '2')); // Compact has one heading level less

  // Text that scrolls without a link in it can be reached with a keyboard or switch
  const reach = () => all('.sbody,.r[open] .in').forEach(b => { const need = b.scrollHeight > b.clientHeight + 2 && !b.querySelector('a[href],button,input,summary'); if (need) b.tabIndex = 0; else b.removeAttribute('tabindex'); });
  addEventListener('resize', reach); addEventListener('hashchange', () => setTimeout(reach, 400)); document.addEventListener('toggle', () => setTimeout(reach, 50), true); setTimeout(reach, 500);

  /* ---- on the Home Screen ---- */
  let ask = null; const doors = [];
  const install = async () => {
    if (ask) { const a = ask; ask = null; a.prompt(); return; }
    tell(apple ? 'In Safari, tap the Share button, then "Add to Home Screen."' : 'In your browser\'s menu, choose "Add to Home screen" or "Install."');
  };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  addEventListener('appinstalled', () => { doors.forEach(x => { x.hidden = true; }); tell('BrothLore is on your Home Screen.'); });
  const get = $('.bl-get');
  if (get && installed) get.hidden = true;
  else if (get && !apple) { const b = button('bl-get', 'Install', install); b.setAttribute('aria-label', 'Install BrothLore on this device'); get.replaceWith(b); doors.push(b); } // The App Store is of use only on Apple devices.
  const put = document.getElementById('install'); if (put) { put.hidden = installed; doors.push(put); (put.matches('button') ? put : $('button', put)).addEventListener('click', install); }

  /* ---- without a connection ---- */
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(reg => {
    const net = navigator.connection || {}; if (net.saveData || net.type === 'cellular' || /2g|3g/.test(net.effectiveType || '')) return;
    // The small photos and flags follow later, on Wi-Fi. The large ones are kept once you have seen them.
    const html = document.documentElement.innerHTML, photos = [...new Set(html.match(/(?:photos\/[slt]|flags)\/[\w.-]+\.(?:webp|jpg)/g).map(x => x.replace('photos/l/', 'photos/s/')))];
    setTimeout(() => reg.active.postMessage({ photos }), 4000);
  }).catch(() => {});
})();
