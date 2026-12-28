// Lets the page be added to the Home Screen and open offline (sw.js), and says so when the connection is gone.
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
  function ask() { if (!offer) return false; offer.prompt(); offer = null; add.hidden = true; return true; }
  add.addEventListener('click', ask);

  // The App Store is of use only on Apple devices. Everywhere else the bar offers to install the page, and without Chrome's
  // question it goes to the written steps. From the Home Screen there is nothing left to install.
  var get = document.getElementById('get'), apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  if (!apple) {
    var install = document.createElement('button'); install.type = 'button'; install.className = 'bl-get'; install.textContent = 'Install'; install.hidden = onHome;
    install.setAttribute('aria-label', 'Install ' + window.TM_CONFIG.name + ' on this device');
    install.addEventListener('click', function () { if (!ask()) window.BilkView.open('home'); });
    window.addEventListener('appinstalled', function () { install.hidden = true; });
    get.replaceWith(install);
  }
})();
