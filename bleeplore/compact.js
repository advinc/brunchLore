// The Compact view's tab bar: marks the tab whose row is open, and gives the page that tab's colour, as in Classic. Try it closes every row.
// The Spread has no tab of its own: it belongs to Home, so Try it stays marked.
(() => {
  const tabs = [...document.querySelectorAll('.tabbar a')], bar = document.querySelector('.tabbar'), box = document.querySelector('.rows');
  const mark = () => {
    const open = box.querySelector(':scope>.r[open]'), id = open && tabs.some(t => t.hash === '#' + open.id) ? open.id : 'try';
    tabs.forEach((t, i) => { if (t.hash === '#' + id) { t.setAttribute('aria-current', 'page'); bar.style.setProperty('--i', i); } else t.removeAttribute('aria-current'); });
    document.body.dataset.tab = id;
  };
  box.addEventListener('toggle', mark, true); mark();
})();
