// The practice letter, in both views, and links that open a row in Compact.
(() => {
  for (const desk of document.querySelectorAll('.desk')) {
    const why = desk.querySelector('.why'), fix = desk.querySelector('.fix'), left = desk.querySelector('.left'), all = [...desk.querySelectorAll('.blot')];
    let now = null;
    const open = () => all.filter((b) => b.isConnected);
    all.forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.onclick = () => {
      all.forEach((x) => x.setAttribute('aria-pressed', x === b)); now = b;
      why.textContent = b.dataset.why; fix.textContent = `Change to “${b.dataset.fix}”`; fix.hidden = false;
    }; });
    fix.onclick = () => {
      const s = document.createElement('b'); s.className = 'fixed'; s.textContent = now.dataset.fix; now.replaceWith(s);
      fix.hidden = true; const n = open().length;
      why.textContent = n ? 'Fixed. Press the next marked word.' : 'All clear. You fixed every one yourself.'; left.textContent = n ? `${n} left` : '';
      if (n) open()[0].focus(); else { why.tabIndex = -1; why.focus(); }
    };
  }
  for (const box of document.querySelectorAll('.folds')) {
    const all = [...box.querySelectorAll('details')], b = box.querySelector('.every');
    const show = () => { const open = all.every((d) => d.open); b.textContent = open ? 'Collapse All' : 'Expand All'; b.setAttribute('aria-expanded', open); };
    b.onclick = () => { const open = !all.every((d) => d.open); all.forEach((d) => { d.open = open; }); show(); };
    all.forEach((d) => d.addEventListener('toggle', show));
  }
  if (!document.querySelector('.rows > .r')) return;
  // Compact's card rows get the same two arrows that Classic has.
  for (const s of document.querySelectorAll('.slide')) {
    const n = document.createElement('div'); n.className = 'arrows';
    for (const [t, d] of [['Earlier', -1], ['More', 1]]) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', t); b.textContent = d < 0 ? '‹' : '›'; b.onclick = () => s.scrollBy({ left: d * (s.firstElementChild.offsetWidth + 12), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); n.append(b); }
    const edge = () => { const over = s.scrollWidth - s.clientWidth; n.hidden = over < 8; n.firstChild.disabled = s.scrollLeft < 4; n.lastChild.disabled = s.scrollLeft > over - 4; };
    s.after(n); s.addEventListener('scroll', edge, { passive: true }); new ResizeObserver(edge).observe(s);
  }
  const go = () => { const id = location.hash.slice(1), el = id && document.getElementById(id); for (let d = el; d; d = d.parentElement) if (d.matches('details')) d.open = true; if (el) el.scrollIntoView({ block: 'nearest' }); };
  addEventListener('hashchange', go); go();
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) go(); });
})();
