// Compact view: opens a part of the studio in a sheet over the dropdowns, so Compact never has to leave for Classic.
// The studio is the same page as Classic, in a frame named "brico-room"; index.html hides its own header there.
(() => {
  let d = null, frame = null;
  function open(view, title) {
    if (!d) {
      d = document.createElement('dialog'); d.className = 'room'; d.setAttribute('aria-labelledby', 'room-title');
      d.innerHTML = '<div><h2 id="room-title"></h2><button type="button">Done</button></div>'; document.body.append(d);
      d.querySelector('button').onclick = () => leave(); d.addEventListener('cancel', e => { e.preventDefault(); leave(); });
    }
    d.querySelector('h2').textContent = title;
    frame = document.createElement('iframe'); frame.name = 'brico-room'; frame.title = title; frame.allow = 'clipboard-write'; frame.src = './?go#' + view;
    d.append(frame); if (!d.open) d.showModal(); document.documentElement.style.overflow = 'hidden';
  }
  const close = () => { if (!d || !d.open) return; d.close(); frame.remove(); frame = null; document.documentElement.style.overflow = ''; };
  // Moving around inside the studio adds steps to the browser's history, so Done closes the sheet itself.
  const leave = () => { close(); history.replaceState(null, '', location.pathname + location.search + location.hash); };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="./?go#"],a[href^="index.html#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); history.pushState({ room: 1 }, ''); open(a.hash.slice(1), a.textContent.trim());
  });
  addEventListener('popstate', () => { if (!(history.state && history.state.room)) close(); });
})();
// Classic's tab bar on the Compact page: the tab of the open part is marked.
(() => {
  const tabs = [...document.querySelectorAll('.tabs a')];
  const mark = () => tabs.forEach(a => { const r = document.querySelector(a.hash); if (r && r.open) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  document.querySelectorAll('.rows > .r').forEach(r => r.addEventListener('toggle', mark)); mark();
})();
