/* The Spread at the bottom of BleepLore's Home, in Classic and Compact: every -Lore site in one row that scrolls sideways.
   The list is the shared one, /spread.json (from _data/spread.yml), so a new site shows up here by itself.
   Until it arrives, or if it can't, the row keeps the BrunchLore link that is in the page. */
(() => {
  const row = document.querySelector('.fam ul'); if (!row) return;
  const here = u => new URL(u).origin === 'https://brunchlore.com' ? u.slice(22) : u; // the same site, also on a preview address
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  // Tab moves along the row: bring the whole card into view, not just its edge.
  row.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) requestAnimationFrame(() => e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' })); });
  fetch('/spread.json').then(r => r.ok ? r.json() : Promise.reject()).then(({ items }) => {
    const sites = items.filter(x => x.kind === 'lore' && x.id !== 'bleeplore' && x.url && x.icon);
    row.append(...sites.map(x => el('li', {}, el('a', { href: here(x.url) },
      el('img', { src: here(x.icon), alt: '', width: 56, height: 56, loading: 'lazy' }), el('b', { textContent: x.name }), el('small', { textContent: x.blurb || '' })))));
  }).catch(() => {});
})();
