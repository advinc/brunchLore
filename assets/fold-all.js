// Compact pages: every group of two or more dropdowns inside a section gets one "Expand all / Collapse all" button.
// A group normally keeps one dropdown open at a time; after "Expand all" they stay open until "Collapse all".
(() => {
  const css = document.createElement('style');
  css.textContent = '.fold-all{display:flex;justify-content:flex-end;grid-column:1/-1;margin:2px 0 6px}.fold-all.fold-all button{min-height:44px;padding:0 14px;box-sizing:border-box;border:1px solid currentColor;border-radius:22px;background:transparent;color:inherit;font-family:inherit;font-weight:600;font-size:.85rem;line-height:1.2;cursor:pointer}.fold-all.fold-all button:focus-visible{outline:3px solid currentColor;outline-offset:2px}@media print{.fold-all{display:none}}';
  document.head.append(css);
  const SKIP = '.rows, #v-solve, #out, #practiceSplit, [data-one-open]';
  const kids = p => [...p.children].filter(x => x.tagName === 'DETAILS' && !x.hidden);
  function add(p) {
    const bar = document.createElement('div'), b = document.createElement('button'); bar.className = 'fold-all'; b.type = 'button'; bar.append(b);
    const label = () => { b.textContent = kids(p).every(d => d.open) ? 'Collapse all' : 'Expand all'; };
    b.addEventListener('click', () => {
      const open = !kids(p).every(d => d.open);
      document.body.classList.add('fold-all-print-off'); // BoneLore's one-at-a-time rule steps aside while a class with "print-" is set
      kids(p).forEach(d => { if (open && d.name) { d.dataset.name = d.name; d.removeAttribute('name'); } d.open = open; if (!open && d.dataset.name) d.setAttribute('name', d.dataset.name); });
      setTimeout(() => { document.body.classList.remove('fold-all-print-off'); label(); }, 150);
    });
    p.addEventListener('toggle', label, true); label();
    p.insertBefore(bar, kids(p)[0]); p.foldAll = bar;
  }
  const look = () => new Set([...document.querySelectorAll('main details')].map(d => d.parentElement)).forEach(p => {
    if (p.matches(SKIP) || p.foldAll && p.contains(p.foldAll) || kids(p).length < 2) return; add(p);
  });
  let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(look, 60); }).observe(document.querySelector('main'), { childList: true, subtree: true });
  look();
})();
