// The Classic and Compact views, the same switch and the same saved choice (lore.view) as every -Lore site, modelled on BrothLore's.
// Classic is the page as it always was. Compact folds everything around the checker into rows: one opens at a time, it comes first,
// the others shrink to small tiles in one sideways row, and the back button closes it. In both views the lists under an answer
// start closed, with a button for all of them; the answer and its live matches stay in sight. Loaded in the head, so the right view is there from the start.
(function () {
  'use strict';
  var KEY = 'lore.view', root = document.documentElement, rows = null, tiles = make('div', 'tiles'), parts = [], out = null, SITES = /official sites/;
  try { root.classList.toggle('cp', localStorage.getItem(KEY) === 'compact'); } catch (e) { /* Classic */ }
  function compact() { return root.classList.contains('cp'); }
  function make(tag, cls, kids) { var n = document.createElement(tag); if (cls) n.className = cls; n.append.apply(n, kids || []); return n; }
  function row(title, small, art) {
    var tx = make('span', 'tx', [make('b', '', [title])]), sum = make('summary', '', [tx]), box;
    if (small) tx.append(make('small', '', [small]));
    if (art) { var im = make('img'); im.src = 'art/' + art + '.webp'; im.alt = ''; im.width = im.height = 36; sum.prepend(im); }
    box = make('details', 'r', [sum, make('div', 'in')]); return box;
  }

  // ---- the page's own parts ----
  function open(box, jump) {
    // The open one first, then the rest in the order they always have.
    tiles.remove(); parts.forEach(function (p) { p.box.open = p.box === box; if (box && p.box !== box) tiles.append(p.box); else rows.append(p.box); });
    if (box) rows.append(tiles);
    if (jump) (box || rows).scrollIntoView({ block: box ? 'start' : 'nearest' });
  }
  function byId(id) { var p = parts.filter(function (p) { return p.id === id; })[0]; return p && p.box; }
  function fold() {
    parts.forEach(function (p) {
      p.box = row(p.title, p.part.dataset.small, p.part.dataset.art); if (p.part.classList.contains('home')) p.box.classList.add('home');
      p.part.replaceWith(p.box); p.box.lastChild.append(p.part);
      p.box.addEventListener('toggle', function () { all.mark(); });
      p.box.firstChild.addEventListener('click', function (e) {
        e.preventDefault(); var on = !p.box.open;
        if (!tiles.isConnected && rows.querySelector(':scope>.r[open]')) { p.box.open = on; return; }   // after "Expand all" each one is on its own
        history.pushState({ row: on ? p.id : '' }, ''); open(on ? p.box : null, true); p.box.firstChild.focus({ preventScroll: true });
      });
    });
  }
  function unfold() { if (!parts.length || !parts[0].box) return; open(null); parts.forEach(function (p) { p.box.replaceWith(p.part); p.box = null; }); all.remove(); }

  // One button that opens or closes every list in a group. It says what the next press does.
  function allButton(boxes, before) {
    var b = make('button', 'more all'); b.type = 'button';
    b.mark = function () { var t = boxes().some(function (d) { return !d.open; }) ? 'Expand all' : 'Collapse all'; if (b.textContent !== t) b.textContent = t; };
    b.addEventListener('click', function () { var on = b.textContent === 'Expand all'; if (before) before(); boxes().forEach(function (d) { d.open = on; }); b.mark(); });
    return b;
  }
  var all = allButton(function () { return parts.map(function (p) { return p.box; }).filter(Boolean); }, function () { open(null); });
  var allOut = allButton(function () { return [].slice.call(out.querySelectorAll(':scope>details')); });

  // ---- the answers ----
  function foldOut() {
    if (!compact() && !out.querySelector(':scope>.verdict')) return;
    out.querySelectorAll(':scope>section').forEach(function (s) {
      var h = s.firstElementChild; if (!h || h.tagName !== 'H2' || s.classList.contains('care')) return;
      var box = row(h.textContent, '', SITES.test(h.textContent) ? 'sheet' : ''); box.open = /^Live marks/.test(h.textContent);
      box.addEventListener('toggle', allOut.mark); s.replaceWith(box); box.lastChild.append(s);
    });
    var lists = out.querySelectorAll(':scope>details'); lists.forEach(function (d) { d.addEventListener('toggle', allOut.mark); });
    if (lists.length > 1 && !allOut.isConnected) { lists[0].before(allOut); allOut.mark(); }
  }
  function unfoldOut() { allOut.remove(); out.querySelectorAll(':scope>.r').forEach(function (b) { b.replaceWith(b.lastChild.firstChild); }); }

  function draw() {
    document.querySelectorAll('#view button').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.view === 'compact') === compact())); });
    unfoldOut(); foldOut();
    if (!compact()) unfold(); else { fold(); rows.before(all); all.mark(); }
  }
  window.BilkView = {
    // Opens the part with this name, in either view.
    open: function (id) {
      var p = parts.filter(function (p) { return p.id === id; })[0]; if (!p) return;
      if (p.box) { if (!p.box.open) history.pushState({ row: id }, ''); open(p.box, true); p.box.firstChild.focus({ preventScroll: true }); return; }
      var h = p.part.querySelector('h2'); h.tabIndex = -1; p.part.scrollIntoView({ block: 'start' }); h.focus({ preventScroll: true });
    }
  };
  window.addEventListener('popstate', function (e) { if (compact() && (tiles.isConnected || e.state && 'row' in e.state)) open(byId((e.state || {}).row) || null, true); });
  document.addEventListener('DOMContentLoaded', function () {
    rows = document.querySelector('.about'); out = document.getElementById('out');
    if (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) rows.querySelector('.home').remove();
    rows.querySelectorAll('.part').forEach(function (s) { parts.push({ part: s, box: null, title: s.querySelector('h2').textContent, id: s.classList.contains('home') ? 'home' : s.dataset.art }); });
    document.getElementById('view').addEventListener('click', function (e) {
      var b = e.target.closest('[data-view]'); if (!b || (b.dataset.view === 'compact') === compact()) return;
      try { localStorage.setItem(KEY, b.dataset.view); } catch (x) { /* it lasts until the page closes */ }
      root.classList.toggle('cp', b.dataset.view === 'compact'); draw(); scrollTo(0, 0);
    });
    new MutationObserver(foldOut).observe(out, { childList: true });
    draw();
  });
})();
