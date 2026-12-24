/* What the BricoLore studio needs to run in a browser instead of inside the iPhone app.
   The studio asks window.claude for a "downloads" helper; here it saves the file as a normal download. */
(function () {
  'use strict';
  // plus.js sets this to count free saves: false stops a save. Without it, saving does not have a limit.
  window.BRICO_SAVE_GATE = window.BRICO_SAVE_GATE || function () { return true; };
  window.claude = { use: function (name) {
    if (name !== 'downloads') return Promise.resolve(null);
    return Promise.resolve({ save: function (r) {
      if (!window.BRICO_SAVE_GATE(String(r.filename))) return Promise.reject({ code: 'declined' });
      var a = document.createElement('a'), url = URL.createObjectURL(r.data);
      a.href = url; a.download = r.filename; a.hidden = true;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      return Promise.resolve({ status: 'saved' });
    } });
  } };

  // The 3D and PDF libraries are large, so they load after the page is ready to use.
  addEventListener('load', function () {
    ['lib/jspdf.umd.min.js', 'lib/three.min.js'].forEach(function (src) {
      var s = document.createElement('script'); s.src = src; s.async = true; document.body.appendChild(s);
    });
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
  });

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
