// The Compact view's tab bar: marks the tab whose row is open, and gives the page that tab's colour, as in Classic. Try it closes every row.
(() => {
  const tabs = [...document.querySelectorAll('.tabbar a')], bar = document.querySelector('.tabbar'), box = document.querySelector('.rows');
  const mark = () => {
    const open = box.querySelector(':scope>.r[open]'), id = !open ? 'try' : open.id === 'private' ? 'get' : open.id;
    tabs.forEach((t, i) => { if (t.hash === '#' + id) { t.setAttribute('aria-current', 'page'); bar.style.setProperty('--i', i); } else t.removeAttribute('aria-current'); });
    document.body.dataset.tab = id;
  };
  box.addEventListener('toggle', mark, true); mark();
})();
