// The Compact view's way into the rooms: a sheet over the dropdowns. The address after # is play-<room>, so the back button closes it.
(() => {
  const R = window.BURROW_ROOMS, calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let d = null, now = '';
  const id = () => { const k = location.hash.slice(1), r = k.replace(/^play-/, ''); return R[r] && (k !== r || (d && d.open) || !document.getElementById(r)) ? r : ''; };
  function show(k) {
    if (!d) { d = document.createElement('dialog'); d.className = 'sheet'; d.setAttribute('aria-labelledby', 'stitle'); d.innerHTML = '<div class="shead"><button type="button" class="prev" hidden>Back</button><h2 class="stitle" id="stitle"></h2><button type="button" class="ok">Done</button></div><div class="sbody"></div>'; document.body.append(d); d.querySelector('.ok').onclick = leave; d.querySelector('.prev').onclick = () => history.back(); d.addEventListener('cancel', e => { e.preventDefault(); leave(); }); d.addEventListener('click', e => { if (e.target === d) leave(); }); }
    const [title, room, arg, big] = R[k], p = document.createElement('section'); p.className = 'pop'; p.dataset.play = room; if (arg) p.dataset.arg = arg; if (big) p.dataset.big = ''; now = k;
    d.querySelector('.sbody').replaceChildren(p); d.querySelector('.stitle').textContent = title; d.querySelector('.prev').hidden = ((history.state || {}).play || 0) < 2; if (!d.open) d.showModal(); d.querySelector('.sbody').scrollTop = 0; p.dispatchEvent(new CustomEvent('shown', { bubbles: true }));
  }
  const close = () => { now = ''; if (d && d.open) { d.close(); d.querySelector('.sbody').replaceChildren(); } };
  function leave() { const n = (history.state || {}).play || 0; if (n) history.go(-n); else { history.replaceState(null, '', location.pathname + location.search); close(); } }
  function sync(e) { const k = id(); if (k) { e.stopImmediatePropagation(); if (k !== now) show(k); } else close(); }
  addEventListener('popstate', sync); addEventListener('hashchange', sync);
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return; const k = a.hash.slice(1), r = k.replace(/^play-/, ''), inside = d && d.contains(a); if (R[r] && (k !== r || inside)) { e.preventDefault(); history.pushState({ play: ((history.state || {}).play || 0) + 1 }, '', '#play-' + r); show(r); } else if (inside) { e.preventDefault(); close(); location.hash = a.hash; } });
  const first = id(); if (first) show(first);
})();
