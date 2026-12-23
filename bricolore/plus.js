/* BricoLore Plus on the web: the same free amount and plans as the iPhone app (BricoPlus.swift), paid through Stripe
   (/assets/lore-plus.js). Playing never has a limit. Without Plus, 3 files a day can be saved or printed: doll pictures
   and print sheets, sewing patterns, home covers, drawings, rug charts and songs. Counts stay in this browser.
   Kids see a friendly note; the plans sit behind a grown-up check, as in the app. */
(function () {
  'use strict';
  var FREE = 3, COMPANION_MS = 30000; // a song's words, saved right after its sound file, belong to the same save
  var plus = window.LorePlus && window.LorePlus.live ? window.LorePlus.app('bricolore') : null;
  if (!plus) return;
  var plans = window.LorePlus.apps.bricolore.plans, lastStem = '', lastAt = 0;
  var price = 'For grown-ups: ' + plans.map(function (p) { return p.price + ' ' + p.per; }).join(' or ');

  function look() { window.BRICO_GROWNUP(function () { plus.open(); }); }
  function limit() {
    if (document.getElementById('plusNote')) return; // a song asks twice: its sound, then its words
    var d = document.createElement('dialog'); d.id = 'plusNote';
    d.innerHTML = '<h3>That’s ' + FREE + ' saves today!</h3><p>You can keep making as much as you like. Saving and printing opens up again tomorrow, or a grown-up can turn on BricoLore Plus for unlimited saving and printing.</p>' +
      '<p class="small"></p><div class="row"><button class="btn" type="button">Grown-ups: see BricoLore Plus</button><button class="btn ghost" type="button">Keep playing</button></div>';
    d.querySelector('.small').textContent = price;
    var b = d.querySelectorAll('button');
    b[0].onclick = function () { d.close(); look(); };
    b[1].onclick = function () { d.close(); };
    d.addEventListener('close', function () { d.remove(); });
    document.body.appendChild(d); d.showModal(); b[1].focus();
  }

  window.BRICO_SAVE_GATE = function (name) {
    var stem = name.replace(/\.[^.]*$/, '');
    if (!plus.limited() || (lastStem && stem.indexOf(lastStem) === 0 && Date.now() - lastAt < COMPANION_MS)) return true;
    if (plus.left('saves', FREE) < 1) { limit(); return false; }
    plus.use('saves', FREE);
    lastStem = stem; lastAt = Date.now();
    return true;
  };

  function box() {
    var el = document.getElementById('plusBox'); if (!el) return;
    el.textContent = '';
    var p = document.createElement('p'), b = document.createElement('button'); p.style.fontWeight = 700;
    p.textContent = plus.active() ? 'BricoLore Plus is on: saving and printing do not have any limits. Thank you!' : price;
    el.appendChild(p); if (plus.active()) return;
    b.type = 'button'; b.className = 'btn'; b.textContent = 'Grown-ups: see BricoLore Plus'; b.onclick = look; el.appendChild(b);
  }
  box(); addEventListener('loreplus', box);
})();
