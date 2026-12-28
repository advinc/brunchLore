/* Two small helpers for every BleepLore page.
   A row of cards that scrolls sideways (data-row) can take keyboard focus while it has more to show, so the arrow keys move it.
   An "Expand all" button (data-all="#the-list") opens or closes every fold in its list. */
(() => {
  const fit = r => {
    const more = r.scrollWidth > r.clientWidth + 1, arrows = r.nextElementSibling;
    if (more) r.tabIndex = 0; else r.removeAttribute('tabindex');
    if (arrows && arrows.matches('.nudges')) arrows.hidden = !more;
  };
  const watch = new ResizeObserver(all => all.forEach(x => fit(x.target)));
  document.querySelectorAll('[data-row]').forEach(r => watch.observe(r));
  document.querySelectorAll('[data-all]').forEach(b => {
    const list = document.querySelector(b.dataset.all), folds = [...list.querySelectorAll('details')];
    const name = () => { b.textContent = folds.every(f => f.open) ? 'Collapse all' : 'Expand all'; };
    b.onclick = () => { const open = !folds.every(f => f.open); folds.forEach(f => { f.open = open; }); };
    list.addEventListener('toggle', name, true); b.hidden = false; name();
  });
})();
