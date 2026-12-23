/* The Classic / Compact switch for BrunchLore's own pages (home, /app/, /trivia/play/), which show both views at one address.
   Load it in <head> so the right view is there from the first paint. Same saved choice as every -Lore site: localStorage lore.view.
   Compact adds the class "cp" to <html>. Pages can listen for the "lore-view" event. */
(function () {
  var root = document.documentElement;
  try { root.classList.toggle('cp', localStorage.getItem('lore.view') === 'compact'); } catch (e) {}
  function isCompact() { return root.classList.contains('cp'); }
  function mark() { document.querySelectorAll('.bl-view a').forEach(function (a) { if ((a.dataset.view === 'compact') === isCompact()) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }

  /* On a page with [data-fold="Title"] parts, Compact puts each part in a dropdown, and Classic puts it back where it was. */
  var made = [];
  function fold() {
    var parts = [].filter.call(document.querySelectorAll('[data-fold]'), function (p) { return !p.hidden; });
    if (!isCompact()) { made.forEach(function (m) { m.box.replaceWith(m.part); }); made = []; var old = document.querySelector('main > .rows'); if (old) old.remove(); return; }
    if (made.length || !parts.length) return;
    var rows = document.createElement('div'); rows.className = 'rows'; document.querySelector('main').append(rows);
    parts.forEach(function (part) {
      var box = document.createElement('details'), s = document.createElement('summary'), spot = document.createElement('i');
      var em = document.createElement('span'), tx = document.createElement('span'), b = document.createElement('b'), small = document.createElement('small'), inn = document.createElement('div');
      box.className = 'r'; em.className = 'em'; em.setAttribute('aria-hidden', 'true'); em.textContent = part.dataset.em; tx.className = 'tx'; b.textContent = part.dataset.fold; small.textContent = part.dataset.small; inn.className = 'in';
      tx.append(b, small); s.append(em, tx); part.replaceWith(spot); inn.append(part); box.append(s, inn); rows.append(box); spot.hidden = true;
      made.push({ part: part, box: spot });
      s.addEventListener('click', function (e) { e.preventDefault(); var open = !box.open; rows.querySelectorAll('.r').forEach(function (r) { r.open = false; }); box.open = open; scrollTo(0, 0); s.focus({ preventScroll: true }); });
    });
  }
  window.LoreView = { compact: isCompact, fold: function () { fold(); mark(); } };

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.bl-view a'); if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); try { localStorage.setItem('lore.view', a.dataset.view); } catch (x) {}
    root.classList.toggle('cp', a.dataset.view === 'compact'); mark(); fold(); scrollTo(0, 0); document.dispatchEvent(new Event('lore-view'));
  });
  document.addEventListener('DOMContentLoaded', mark);
})();
