// Keeps every page short, in two layouts. The switch and its saved choice (lore.view) are the same as on every -Lore site, modelled on
// BrothLore's. Loaded in the head, so the right layout is there from the start.
//   Both     Lists and explanations are rows that start closed, under a header for their topic. The answer and its live matches stay in
//            sight. The explanations are only on the first page. Everywhere else one line says this is a search and not legal clearance,
//            and opens the full text. When today's free uses are gone, all of it is there and open.
//   Compact  Smaller, and one explanation opens at a time: it comes first, the others become small tiles in one sideways row, and the
//            back button closes it.
(function () {
  'use strict';
  var KEY = 'lore.view', root = document.documentElement, rows = null, tiles = make('div', 'tiles'), parts = [], out = null, caution = null, where = '';
  // The tools under More, by topic. A tool that isn't named here stays in the open list.
  var TOPICS = [
    ['Find a name', 'New ideas, pet names, word origins, a vote', 'glass', ['New names we don’t find on the list', 'Pet names', 'Word origins', 'Let friends vote']],
    ['Look into a name', 'Say it, hear it, whose word it is, when it opens up', 'sign', ['Check while I talk', 'Say it aloud', 'Whose word is it?', 'Wait for a name', 'Read a label']],
    ['Draw and play', 'A logo, a tag, a guessing game', 'dots', ['Draw a logo', 'Make a tag', 'Real or made up?']]
  ];
  try { root.classList.toggle('cp', localStorage.getItem(KEY) === 'compact'); } catch (e) { /* Classic */ }
  function compact() { return root.classList.contains('cp'); }
  function make(tag, cls, kids) { var n = document.createElement(tag); if (cls) n.className = cls; n.append.apply(n, kids || []); return n; }
  function row(title, small, art, inside) {
    var name = make('b', '', [title]), tx = make('span', 'tx', [name]), sum = make('summary', '', [tx]), im;
    name.setAttribute('role', 'heading'); name.setAttribute('aria-level', '2');
    if (small) tx.append(make('small', '', [small]));
    if (art) { im = make('img'); im.src = 'art/' + art + '.webp'; im.alt = ''; im.width = im.height = 36; sum.prepend(im); }
    return make('details', 'r', [sum, make('div', 'in', inside)]);
  }
  // One button that opens or closes every list in a group. It says what the next press does.
  function allButton(boxes, before) {
    var b = make('button', 'more all'); b.type = 'button';
    b.mark = function () { var t = boxes().some(function (d) { return !d.open; }) ? 'Expand all' : 'Collapse all'; if (b.textContent !== t) b.textContent = t; };
    b.addEventListener('click', function () { var on = b.textContent === 'Expand all'; if (before) before(); boxes().forEach(function (d) { d.open = on; }); b.mark(); });
    return b;
  }
  var all = allButton(function () { return parts.map(function (p) { return p.box; }); }, function () { open(null); });
  var allOut = allButton(function () { return [].slice.call(out.querySelectorAll(':scope>details')); });

  // ---- the explanations ----
  // Puts every row in its place. In Compact the open one comes first and the rest follow as tiles.
  function open(box, jump) {
    tiles.remove();
    parts.forEach(function (p) { p.box.open = p.box === box; if (!compact()) p.group.append(p.box); else if (box && p.box !== box) tiles.append(p.box); else rows.append(p.box); });
    if (compact() && box) rows.append(tiles);
    if (jump) (box || rows).scrollIntoView({ block: box ? 'start' : 'nearest' });
  }
  function byId(id) { var p = parts.filter(function (p) { return p.id === id; })[0]; return p && p.box; }
  function press(e, p) {
    // Several can be open in Classic, and in Compact after "Expand all".
    if (!compact() || !tiles.isConnected && rows.querySelector(':scope>.r[open]')) return;
    e.preventDefault(); var on = !p.box.open;
    history.pushState({ row: on ? p.id : '' }, ''); open(on ? p.box : null, true); p.box.firstChild.focus({ preventScroll: true });
  }

  // ---- what the app shows ---- It draws into #out, and each list there becomes a row.
  function foldOut() {
    var held = document.activeElement, sum;
    out.querySelectorAll(':scope>section').forEach(function (s) {
      var h = s.firstElementChild, t = h && h.textContent; if (!h || h.tagName !== 'H2' || s.classList.contains('care')) return;
      var box = row(t, '', /official sites/.test(t) ? 'sheet' : ''); box.open = /^Live marks/.test(t); s.replaceWith(box); box.lastChild.append(s);
    });
    out.querySelectorAll(':scope>.rows').forEach(function (ul) {
      if (ul.querySelector('button.link')) {
        TOPICS.forEach(function (t) {
          var its = [].filter.call(ul.children, function (li) { return t[3].indexOf(li.querySelector('b').textContent) >= 0; }); if (its.length) ul.before(row(t[0], t[1], t[2], [make('ul', 'rows', its)]));
        });
        if (!ul.children.length) ul.remove();
      } else if (ul.children.length > 6) ul.after(row((ul.children.length - 5) + ' more', '', '', [make('ul', 'rows', [].slice.call(ul.children, 5))]));
    });
    out.querySelectorAll(':scope>.note').forEach(function (n) { if (/^Checked: /.test(n.textContent)) { var box = row('Spellings we checked', '', ''); n.replaceWith(box); box.lastChild.append(n); } });
    // Back in the list of tools, the cursor returns to the one that was open.
    if (held && held !== document.activeElement && out.contains(held)) { held.closest('details').open = true; held.focus(); }
    var lists = out.querySelectorAll(':scope>details'); lists.forEach(function (d) { d.addEventListener('toggle', allOut.mark); });
    if (lists.length > 1 && !allOut.isConnected) { lists[0].before(allOut); allOut.mark(); }
    sum = out.querySelector(':scope>.buy') ? 'wall' : document.getElementById('t-name').getAttribute('aria-selected') === 'true' ? (document.getElementById('q').value.trim() ? 'answer' : 'home') : 'other';
    if (sum !== where) go(sum);
  }
  function go(to) {
    var was = where; where = root.dataset.page = to; rows.hidden = all.hidden = to !== 'home' && to !== 'wall';
    if (to === 'wall' || was === 'wall') { open(null); caution.open = to === 'wall'; parts.forEach(function (p) { p.box.open = to === 'wall'; }); }
  }

  function draw() {
    parts.forEach(function (p) { p.box.querySelector('b').setAttribute('aria-level', compact() ? '2' : '3'); });   // in Classic they sit under a topic
    document.querySelectorAll('#view button').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.view === 'compact') === compact())); });
    open(null); if (where === 'wall') parts.forEach(function (p) { p.box.open = true; }); all.mark();
  }
  window.BilkView = {
    // Goes to the first page and opens the explanation with this name.
    open: function (id) {
      var box = byId(id); if (!box) return;
      if (rows.hidden) { document.getElementById('t-name').click(); foldOut(); }
      if (compact()) { if (!box.open) history.pushState({ row: id }, ''); open(box, true); } else { box.open = true; box.scrollIntoView({ block: 'start' }); }
      box.firstChild.focus({ preventScroll: true });
    }
  };
  window.addEventListener('popstate', function (e) { if (compact() && !rows.hidden && (tiles.isConnected || e.state && 'row' in e.state)) open(byId((e.state || {}).row) || null, true); });
  document.addEventListener('DOMContentLoaded', function () {
    rows = document.querySelector('.about'); out = document.getElementById('out'); caution = document.getElementById('caution');
    // On the Home Screen already.
    if (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) rows.querySelector('.home').remove();
    rows.querySelectorAll('.part').forEach(function (s) {
      var h = s.querySelector('h2'), p = { group: s.parentNode, id: s.classList.contains('home') ? 'home' : s.dataset.art, box: null };
      h.remove(); p.box = row(h.textContent, s.dataset.small, s.dataset.art); s.replaceWith(p.box); p.box.lastChild.append(s); parts.push(p);
      p.box.addEventListener('toggle', all.mark); p.box.firstChild.addEventListener('click', function (e) { press(e, p); });
    });
    rows.before(all);
    document.getElementById('view').addEventListener('click', function (e) {
      var b = e.target.closest('[data-view]'); if (!b || (b.dataset.view === 'compact') === compact()) return;
      try { localStorage.setItem(KEY, b.dataset.view); } catch (x) { /* it lasts until the page closes */ }
      root.classList.toggle('cp', b.dataset.view === 'compact'); draw(); scrollTo(0, 0);
    });
    new MutationObserver(foldOut).observe(out, { childList: true });
    foldOut(); draw();
  });
})();
