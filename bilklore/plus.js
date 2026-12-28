// Plus: a few free uses a day, across names, pictures, jingles and tools, then a subscription. Only the phone and Mac
// apps can sell it, so a plain web page never has a limit. Prices always come from the store and are never written here.
//
// The app calls window.tmPlus({ member, onSale, price, trial, plans }) when it opens and after a purchase.
//   url and urlText are for a website that sends people to the app: a link takes the place of the buttons.
//   used is the day and number of uses so far, from the phone, which keeps one count for the app, the share panel
//   and the keyboard. Each new use is told to TMPlus.counted(day). Without it the count is kept in the page.
//   inside is set in the iPhone's share panel and keyboard, which can't sell anything.
//   plans is only sent by Android: [{ id, text }], one button each. Apple shows its own sheet of plans.
//   failed is set on the iPhone when the prices didn't load: how often. The page then offers to try again.
// Without onSale nothing is limited. The iPhone always sends it; Android and the Mac once the store has something to buy.
(function (root) {
  'use strict';
  var FREE = 3, SETTLE = 3000, KEY = 'plusDay';
  var TM = root.TM, state = {}, last = {}, seen = {}, told = [], wait = null, timer = 0, was = '', next = '';
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  // Only the day and a number are kept. The names stay in memory until the app closes.
  function kept() { return typeof state.used === 'string'; }
  function used() { try { var p = ((kept() ? state.used : localStorage.getItem(KEY)) || '').split(' '); return p[0] === today() ? +p[1] || 0 : 0; } catch (e) { return 0; } }
  function count() {
    if (kept()) { state.used = today() + ' ' + (used() + 1); root.TMPlus.counted(today()); return; }
    try { localStorage.setItem(KEY, today() + ' ' + (used() + 1)); } catch (e) { /* private mode: not counted */ }
  }
  function limited() { return !!state.onSale && !state.member; }
  // A name counts once its answer has been on screen for a moment, so typing toward one doesn't use up several.
  // Adding to the last counted name, or fixing one letter in it, is still the same check.
  function same(a, b) { return !!b && (a.indexOf(b) === 0 || b.length > 4 && TM.distance(a, b, 1) <= 1); }
  function settle() { clearTimeout(timer); var w = wait; wait = null; if (w) { count(); last[w.kind] = w.name; seen[w.key] = 1; } }
  root.TMPlus = {
    FREE: FREE,
    SETTLE: SETTLE,
    limited: limited,
    left: function () { return Math.max(0, FREE - used() - (wait ? 1 : 0)); },
    state: function () { return state; },
    counted: function () {},
    // The next answer was asked for on purpose, not reached by typing: 'count' counts it at once, 'free' doesn't count it.
    next: function (how) { next = how; },
    // True when this answer may be shown.
    allow: function (kind, text) {
      var how = next; next = '';
      if (!limited()) return true;
      var name = TM.normalize(text).replace(/ /g, ''), key = today() + kind + ':' + name;
      if (wait && wait.key === key) return true;
      clearTimeout(timer); wait = null;
      if (seen[key]) return true;
      if (same(name, last[kind])) { last[kind] = name; seen[key] = 1; return true; }
      if (how === 'free') { last[kind] = name; seen[key] = 1; return true; }
      if (used() >= FREE) return false;
      wait = { kind: kind, name: name, key: key }; if (how === 'count') settle(); else timer = setTimeout(settle, SETTLE);
      return true;
    },
    // The box was emptied, so whatever comes next is a new check.
    done: function (kind) { if (wait && wait.kind === kind) { clearTimeout(timer); wait = null; } delete last[kind]; },
    // Lets go of the names, which are only in memory.
    forget: function () { settle(); last = {}; seen = {}; },
    changed: function (f) { told.push(f); }
  };
  root.tmPlus = function (s) {
    var now = JSON.stringify(s || {}); if (now === was) return;
    was = now; state = s || {}; told.forEach(function (f) { f(); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
