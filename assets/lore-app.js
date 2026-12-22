/* The Classic view of the -Lore sites: tabs, slide-up sheets, sideways cards and boxes that remember what you type.
   A tab is a <section class="scr">, a sheet is a <section class="pop" data-title data-in="its tab">, and the address after # names either.
   Everything typed stays in this browser (localStorage). */
(() => {
  const $ = (s, el = document) => el.querySelector(s), all = (s, el = document) => [...el.querySelectorAll(s)];
  const wide = matchMedia('(min-width:760px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const tabs = all('.tabbar a'), first = tabs[0].hash.slice(1), bar = $('.tabbar');
  let dlg = null, tab = '', depth = 0;

  function showTab(id) {
    if (id === tab) return;
    const go = () => {
      all('.scr').forEach(s => s.classList.toggle('on', s.id === id));
      tabs.forEach((a, i) => { const on = a.hash === '#' + id; if (on) { a.setAttribute('aria-current', 'page'); bar.style.setProperty('--i', i); } else a.removeAttribute('aria-current'); });
      document.body.dataset.tab = id; document.body.toggleAttribute('data-first', id === first); scrollTo(0, 0); all('.scr.on .deck').forEach(dots);
    };
    const was = tab; tab = id;
    if (was && document.startViewTransition && !calm.matches) document.startViewTransition(go); else go();
  }

  /* ---- sheets ---- */
  function makeSheet() {
    dlg = document.createElement('dialog'); dlg.className = 'sheet'; dlg.setAttribute('aria-labelledby', 'stitle');
    dlg.innerHTML = '<div class="shead"><i class="grab"></i><button type="button" class="prev" hidden>Back</button><h2 class="stitle" id="stitle"></h2><button type="button" class="ok">Done</button></div><div class="sbody"></div>';
    document.body.append(dlg);
    $('.ok', dlg).onclick = () => leave(); $('.prev', dlg).onclick = () => history.back();
    dlg.addEventListener('cancel', e => { e.preventDefault(); leave(); });
    dlg.addEventListener('click', e => { if (e.target === dlg) leave(); });
    const h = $('.shead', dlg); let y0 = null, dy = 0;
    h.addEventListener('pointerdown', e => { if (e.target.closest('button') || wide.matches) return; y0 = e.clientY; dy = 0; h.setPointerCapture(e.pointerId); dlg.style.transition = 'none'; });
    h.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); dlg.style.transform = `translateY(${dy}px)`; });
    const up = () => { if (y0 === null) return; y0 = null; dlg.style.transition = ''; if (dy > 90) leave(); else dlg.style.transform = ''; };
    h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  }
  const home = new Map(); // where each sheet's content sits in the page while its sheet is closed
  function empty() { const p = $('.pop', dlg); if (p) { home.get(p).replaceWith(p); } }
  function openSheet(pop) {
    if (!dlg) makeSheet();
    if (pop.closest('.sheet') && dlg.open) return;
    empty();
    const spot = document.createComment(''); pop.replaceWith(spot); home.set(pop, spot);
    $('.sbody', dlg).append(pop); $('.stitle', dlg).textContent = pop.dataset.title; $('.prev', dlg).hidden = depth < 2;
    dlg.classList.toggle('roomy', 'roomy' in pop.dataset); dlg.classList.remove('out'); dlg.style.transform = '';
    if (!dlg.open) dlg.showModal(); $('.sbody', dlg).scrollTop = 0; all('.deck', dlg).forEach(dots); pop.dispatchEvent(new CustomEvent('shown', { bubbles: true }));
  }
  function closeSheet() {
    if (!dlg || !dlg.open || dlg.classList.contains('out')) return;
    dlg.classList.add('out'); dlg.style.transform = '';
    setTimeout(() => { if (!dlg.classList.contains('out')) return; empty(); dlg.close(); dlg.classList.remove('out'); }, calm.matches ? 0 : 220);
  }
  // Done puts the address back on the tab the sheet belongs to.
  function leave() { if (depth) history.go(-depth); else { history.replaceState(null, '', '#' + tab); route(); } }

  function route() {
    depth = (history.state && history.state.depth) || 0;
    let id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    const el = id && document.getElementById(id), alias = all('[data-also]').find(x => x.dataset.also.split(' ').includes(id));
    const t = el && el.closest('.scr,.pop') || (dlg && el && dlg.contains(el) ? el : null) || alias;
    if (!t || t.classList.contains('scr')) { showTab(t ? t.id : first); closeSheet(); return; }
    showTab(t.dataset.in || tab || first); openSheet(t);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); if (a.hash === location.hash && !(dlg && dlg.open)) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const inTabs = a.closest('.tabbar'), next = inTabs ? 0 : document.querySelector(a.hash + '.pop,[data-also~="' + a.hash.slice(1) + '"].pop') ? depth + 1 : 0;
    history.pushState({ depth: next }, '', a.hash); route();
  });
  addEventListener('popstate', route);

  /* ---- sideways cards ---- */
  function mark(d) { const box = d.nextElementSibling; if (!box || !box.matches('.dots') || !d.clientWidth) return; const at = d._at = Math.round(d.scrollLeft / d._step || 0), b = all('button:not(.arrow)', box); if (b.length !== d._n) return dots(d); b.forEach((x, i) => x.classList.toggle('on', i === at)); const r = all('.arrow', box); if (r[0]) { r[0].disabled = !at; r[1].disabled = at >= b.length - 1; } }
  function dots(d) {
    if (!d.clientWidth) return; let box = d.nextElementSibling;
    if (!box || !box.matches('.dots')) { box = document.createElement('div'); box.className = 'dots'; d.after(box); d.addEventListener('scroll', () => mark(d), { passive: true }); box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const n = b.matches('.arrow') ? d._at + (+b.dataset.d) : +b.dataset.k; d.scrollTo({ left: n * d._step, behavior: calm.matches ? 'auto' : 'smooth' }); }); }
    const kids = [...d.children]; if (!kids.length) return;
    const one = kids[1] ? kids[1].offsetLeft - kids[0].offsetLeft : d.clientWidth, fit = 'one' in d.dataset ? 1 : Math.max(1, Math.floor((d.clientWidth + 14) / (one || 1)));
    d._step = one * fit; const over = d.scrollWidth - d.clientWidth; d._n = 'one' in d.dataset ? kids.length : over < 8 ? 0 : Math.ceil(over / d._step - .05) + 1;
    box.innerHTML = d._n > 1 ? '<button type="button" class="arrow" data-d="-1" aria-label="Earlier">‹</button>' + Array.from({ length: d._n }, (_, i) => `<button type="button" data-k="${i}" aria-label="Page ${i + 1} of ${d._n}"><i></i></button>`).join('') + '<button type="button" class="arrow" data-d="1" aria-label="More">›</button>' : ''; if (d._n > 1) mark(d);
  }

  /* ---- boxes that remember, and small lists you add to ---- */
  const app = document.body.dataset.app, load = k => { try { return JSON.parse(localStorage.getItem(app + '.' + k)); } catch (e) { return null; } }, save = (k, v) => { try { localStorage.setItem(app + '.' + k, JSON.stringify(v)); } catch (e) {} };
  all('[data-keep]').forEach(x => { const v = load(x.dataset.keep); if (v) x.value = v; x.addEventListener('input', () => save(x.dataset.keep, x.value)); });
  all('form[data-list]').forEach(f => {
    const key = f.dataset.list, list = f.dataset.to ? document.getElementById(f.dataset.to) : $('.kept', f.parentNode), hints = $('datalist', f);
    const draw = () => {
      const items = load(key) || [];
      list.replaceChildren(...items.map((it, i) => { const li = document.createElement('li'), s = document.createElement('span'), m = document.createElement('small'), b = document.createElement('button'); m.textContent = [it.kind, it.day].filter(Boolean).join(' · '); s.append(m, it.text); b.type = 'button'; b.textContent = 'Remove'; b.onclick = () => { items.splice(i, 1); save(key, items); draw(); }; li.append(s, b); return li; }));
      if (hints && !hints.dataset.base) hints.dataset.base = hints.innerHTML; if (hints) hints.innerHTML = hints.dataset.base + [...new Set(items.map(x => x.text))].slice(0, 20).map(t => { const o = document.createElement('option'); o.value = t; return o.outerHTML; }).join('');
      f.dispatchEvent(new CustomEvent('kept', { bubbles: true, detail: items }));
    };
    f.addEventListener('submit', e => { e.preventDefault(); const parts = all('[data-part]', f), box = $('[name=text]', f) || parts[0], t = parts.length ? parts.filter(x => x.value.trim()).map(x => x.dataset.part + ': ' + x.value.trim()).join('. ') : box.value.trim(); if (!t) { box.focus(); return; } const kind = $('[name=kind]:checked', f) || $('select[name=kind]', f); save(key, [{ text: t, kind: kind ? kind.value : '', day: new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) }, ...(load(key) || [])].slice(0, 500)); (parts.length ? parts : [box]).forEach(x => { x.value = ''; }); draw(); });
    draw();
  });

  // One fold open at a time inside a sheet, so it never grows long.
  document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('.sub') && d.open) all('.sub[open]', d.parentNode).forEach(x => { if (x !== d && x.parentNode === d.parentNode) x.open = false; }); }, true);
  window.LoreApp = { load, save, dots, day: Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) };
  route(); all('.scr .deck').forEach(dots);
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => all('.deck').forEach(dots), 150); });
})();
