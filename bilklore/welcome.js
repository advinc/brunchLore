// The welcome screen and its three steps (welcome.html). It opens by itself on the first visit, and from "How it works" after that.
(function () {
  'use strict';
  var SEEN = 'bilklore.welcome', tour = document.getElementById('tour'), how = document.getElementById('how'), steps = tour.querySelectorAll('section'), at = 0, asked = false;
  if (!tour.showModal) return;   // an old browser: the same words are further down the page
  how.hidden = false;

  function show(i) {
    at = i; steps.forEach(function (s, k) { s.hidden = k !== i; });
    tour.setAttribute('aria-labelledby', 'tour-' + i); tour.scrollTop = 0;
    // The browser gives the focus to the title, so a screen reader starts there and the next Tab reaches the buttons.
    steps[i].querySelector('h2').focus({ preventScroll: true });
  }
  function open() { tour.showModal(); show(0); }
  tour.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]'), go = b && b.dataset.go;
    if (go === 'close') tour.close(); else if (go) show(at + (go === 'next' ? 1 : -1));
  });
  // Skip, the last step and the Escape key all end here.
  tour.addEventListener('close', function () {
    try { localStorage.setItem(SEEN, '1'); } catch (e) { /* it isn't opened by itself then */ }
    (asked ? how : document.getElementById('t-name')).focus({ preventScroll: true }); asked = false;
  });
  how.addEventListener('click', function () { asked = true; open(); });

  // Someone who was sent a name sees its answer first. Where nothing can be kept, it would come back every time, so it stays closed.
  var first = false; try { first = !localStorage.getItem(SEEN); localStorage.setItem(SEEN + '.try', '1'); localStorage.removeItem(SEEN + '.try'); } catch (e) { first = false; }
  if (first && !document.getElementById('q').value) open();
})();
