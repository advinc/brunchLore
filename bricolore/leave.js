/* The grown-up question before a link leaves BricoLore. Classic and Compact both load this. */
(function () {
  'use strict';
  // The same grown-up check as the app: a sum written in words before a link leaves BrunchLore.
  var W = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
  function ask(url, note, go) {
    var a = 11 + Math.floor(Math.random() * 10), b = 3 + Math.floor(Math.random() * 7);
    var d = document.createElement('dialog'); d.id = 'leave';
    d.innerHTML = '<form method="dialog"><h3>Ask a grown-up</h3><p>' + (note || 'This link leaves BricoLore.') + ' Grown-ups: type the answer to <b>' + W[a] + ' plus ' + W[b] + '</b> in numbers.</p>' +
      '<input type="number" inputmode="numeric" data-novoice autocomplete="off" aria-label="Answer"><p class="small" role="status"></p><div class="row"><button class="btn" value="go">' + (go ? 'Continue' : 'Open link') + '</button><button class="btn ghost" type="button">Cancel</button></div></form>';
    document.body.appendChild(d);
    d.querySelector('[type=button]').onclick = function () { d.close(); };
    d.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (+d.querySelector('input').value === a + b) { d.close(); if (go) go(); else window.open(url, '_blank', 'noopener'); }
      else d.querySelector('[role=status]').textContent = 'That is not the answer. Ask a grown-up to help.';
    });
    d.addEventListener('close', function () { d.remove(); });
    d.showModal(); d.querySelector('input').focus();
  }
  window.BRICO_GROWNUP = function (go) { ask('', 'Plans are for grown-ups.', go); };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || !/^(https?|mailto):$/.test(a.protocol) || a.origin === location.origin || a.closest('.bl-bar') || a.closest('.lore-plus') || a.closest('#nameDlg')) return; // the name check and the plans already sit behind the same check
    if (a.hostname === 'brunchlore.com') return;
    e.preventDefault(); ask(a.href);
  }, true);
})();
