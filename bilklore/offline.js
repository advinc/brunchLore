// Lets the page be added to the Home Screen and open offline (sw.js), and says so when there is no connection.
(function () {
  'use strict';
  var offline = document.getElementById('offline'), add = document.getElementById('add'), q = document.getElementById('q'), out = document.getElementById('out');
  var onHome = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, offer = null;

  // The big word list is only fetched ahead of time for people who keep the page on their Home Screen.
  function words() { navigator.serviceWorker.ready.then(function (r) { r.active.postMessage('words'); }); }
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').then(function () { if (onHome) words(); }).catch(function () { /* it still works online */ });
    window.addEventListener('appinstalled', function () { add.hidden = true; words(); });
  }

  function connection(e) {
    offline.hidden = navigator.onLine !== false;
    if (!e) return;
    if (!offline.hidden) { window.TMUI.tell(offline.textContent); return; }
    // Back online: a name that couldn't be checked is checked now.
    var note = out.querySelector('.note'), name = document.getElementById('t-name').getAttribute('aria-selected') === 'true' && q.value.trim();
    if (name && note && /^Not checked/.test(note.textContent)) window.tmCheck(q.value);
  }
  window.addEventListener('online', connection); window.addEventListener('offline', connection); connection();

  // Chrome offers its own question. Other browsers don't, so the written steps are always there.
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); offer = e; add.hidden = false;
    add.textContent = /Android/.test(navigator.userAgent) ? 'Add to Home screen' : 'Install on this computer';
  });
  add.addEventListener('click', function () { if (offer) { offer.prompt(); offer = null; add.hidden = true; } });
})();
