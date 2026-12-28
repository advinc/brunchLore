// Every group of two or more dropdowns inside a section gets one "Expand all / Collapse all" button.
// A group normally keeps one dropdown open at a time; after "Expand all" they stay open until "Collapse all".
(() => {
  const css = document.createElement('style');
  css.textContent = '.fold-all{display:flex;justify-content:flex-end;grid-column:1/-1;margin:2px 0 6px}.fold-all.fold-all button{min-height:44px;padding:0 14px;box-sizing:border-box;border:1px solid currentColor;border-radius:22px;background:transparent;color:inherit;font-family:inherit;font-weight:600;font-size:.85rem;line-height:1.2;cursor:pointer}.fold-all.fold-all button:focus-visible{outline:3px solid currentColor;outline-offset:2px}@media print{.fold-all{display:none}}';
  document.head.append(css);
  const SKIP = '.rows, #v-solve, #out, #practiceSplit, [data-one-open]';
  const MIN = /compact/.test(location.pathname) ? 2 : 4;   // Classic pages: only on longer lists
  const BONE = /bonelore/.test(location.pathname);   // BoneLore draws some pages as they open, so its own rule is switched off with a class instead
  const kids = p => [...p.children].filter(x => x.tagName === 'DETAILS' && !x.hidden);
  function add(p) {
    const bar = document.createElement('div'), b = document.createElement('button'); bar.className = 'fold-all'; b.type = 'button'; bar.append(b);
    const label = () => { b.textContent = kids(p).every(d => d.open) ? 'Collapse all' : 'Expand all'; };
    const all = open => kids(p).forEach(d => { if (open && d.name) { d.dataset.name = d.name; d.removeAttribute('name'); } d.open = open; if (!open && d.dataset.name) d.setAttribute('name', d.dataset.name); });
    b.addEventListener('click', () => { p.allOpen = !kids(p).every(d => d.open); BONE && document.body.classList.toggle('fold-all-print-off', p.allOpen); all(p.allOpen); label(); });
    p.foldLabel = label; if (p.allOpen) all(true);   // the list was drawn again while everything was open
    p.addEventListener('toggle', label, true); label();
    p.insertBefore(bar, kids(p)[0]); p.foldAll = bar;
  }
  const look = () => new Set([...document.querySelectorAll(':is(main, .pops, dialog) details')].map(d => d.parentElement)).forEach(p => {
    if (p.matches(SKIP) || p.foldAll && p.contains(p.foldAll) || kids(p).length < MIN) return; add(p);
  });
  // Each app closes the last dropdown when the next one opens. That rule steps aside for a group that is fully open.
  addEventListener('toggle', e => { const p = e.target.parentElement; if (!BONE && p && p.allOpen && e.target.tagName === 'DETAILS' && p.foldAll) { e.stopImmediatePropagation(); p.foldLabel(); } }, true);
  let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(look, 60); }).observe(document.body, { childList: true, subtree: true });
  look();
})();
