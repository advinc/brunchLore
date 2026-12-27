// A button that links to one name. The app opens #q=... links itself. The name goes after the #,
// a part of the address browsers keep to themselves, so the link doesn't send it to the website's host.
(function () {
  'use strict';
  var q = document.getElementById('q'), out = document.getElementById('out'), nameTab = document.getElementById('t-name');
  var share = document.createElement('button'), shared = '';
  share.type = 'button'; share.className = 'share'; share.hidden = true;
  out.before(share);

  function page() { return location.href.split('#')[0]; }
  function label(t) { if (t && window.TMUI) window.TMUI.tell(t); share.textContent = t || (navigator.share ? 'Share this name' : 'Copy a link to this name'); }
  function update() {
    var name = nameTab.getAttribute('aria-selected') === 'true' ? q.value.trim() : '';
    if (shared !== name) { shared = name; label(); }
    share.hidden = !name;
    // The address stops naming the old check once the name changes.
    var linked = (new URLSearchParams(location.hash.slice(1)).get('q') || '').trim().slice(0, 120).trim();
    if (location.hash && name !== linked) history.replaceState(null, '', page());
  }
  share.addEventListener('click', async function () {
    var url = page() + '#q=' + encodeURIComponent(shared);
    if (navigator.share) { try { await navigator.share({ url: url }); } catch (e) { /* closed without sharing */ } return; }
    try { await navigator.clipboard.writeText(url); label('Link copied'); } catch (e) { label('This browser blocked copying'); }
    setTimeout(label, 5000);
  });
  // The app also fills the box itself (speech, the clear button, tabs, links), so follow what it shows.
  new MutationObserver(update).observe(out, { childList: true });
  q.addEventListener('input', update);
  update();
})();
