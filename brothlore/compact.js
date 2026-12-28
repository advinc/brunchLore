// The Compact view's tab bar: marks the tab whose row is open. Table closes every row.
(() => {
  const tabs = [...document.querySelectorAll('.tabbar a')], bar = document.querySelector('.tabbar');
  const mark = () => {
    const open = document.querySelector('.rows>.r[open]'), id = open ? open.id : 'table';
    const i = Math.max(0, tabs.findIndex(t => t.hash === '#' + ({ shelf: 'table', licenses: 'safety', about: 'safety' }[id] || id)));
    tabs.forEach((t, k) => { if (k === i) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
    bar.style.setProperty('--i', i);
  };
  document.querySelector('.rows').addEventListener('toggle', mark, true); mark();
})();
