// One page of dropdowns: opening one closes the others, links such as #weather open the section they name,
// and the back button closes it again. Works with the plain <details> element, so the page also works without this file.
(() => {
  const rows = [...document.querySelectorAll('.rows > .r')];
  const show = (hash, jump) => {
    let el = null; try { el = hash && document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) {}
    const row = el && el.closest('.r');
    rows.forEach(r => { r.open = r === row; });
    document.body.classList.toggle('one-open', !!row);
    if (row && el !== row) { const sub = el.closest('.sub'); if (sub) sub.open = true; el.scrollIntoView({ block: 'nearest', inline: 'start' }); }
    if (jump) scrollTo(0, 0);
  };
  document.addEventListener('click', e => {
    const n = e.target.closest('.nudges button');
    if (n) { const s = n.parentNode.previousElementSibling; s.scrollBy({ left: n.dataset.n * s.clientWidth * 0.8, behavior: 'smooth' }); return; }
    const s = e.target.closest('.r > summary'); if (!s) return;
    e.preventDefault();
    const r = s.parentNode;
    if (r.open) { history.pushState(null, '', location.pathname + location.search); show('', true); }
    else { history.pushState(null, '', '#' + r.id); show('#' + r.id, true); }
  });
  addEventListener('popstate', () => show(location.hash, true));
  addEventListener('hashchange', () => show(location.hash, true));
  document.querySelectorAll('.slide').forEach(s => {
    const d = document.createElement('div'); d.className = 'nudges';
    d.innerHTML = '<button type="button" data-n="-1" aria-label="Earlier">‹</button><button type="button" data-n="1" aria-label="More">›</button>'; s.after(d);
  });
  if (location.hash) show(location.hash, true);
})();
