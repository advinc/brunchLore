/* Follows the text size a person picked on their device. In the iPhone app, native code does this (AccessibilityWeb.swift).
   - Chrome on Android: <meta name="text-scale" content="scale"> in each page's head scales rem sizes by itself.
   - Safari on iPhone and iPad: only the font named -apple-system-body follows Larger Text, so its size is measured and
     used for the root (17px is Apple's standard size, which matches the browser's usual 16px here).
   - Any browser: a bigger default font size already changes rem.
   Large sizes get the class a11y-big, which lets rows wrap instead of cutting words off. */
(function () {
  'use strict';
  var root = document.documentElement, APPLE = 17, BASE = 16, BIG = 22;
  var touchSafari = window.CSS && CSS.supports('font', '-apple-system-body') && CSS.supports('-webkit-touch-callout', 'none');
  function size(css) {
    var p = document.createElement('span');
    p.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;' + css;
    root.appendChild(p);
    var px = p.getBoundingClientRect().width;
    p.remove(); return px;
  }
  function fit() {
    if (touchSafari) {
      var body = size('font:-apple-system-body;display:block;width:1em');
      root.style.fontSize = body && Math.abs(body - APPLE) > .4 ? (100 * body / APPLE).toFixed(1) + '%' : '';
    }
    root.classList.toggle('a11y-big', size('display:block;width:1rem') >= BIG);
  }
  fit();
  ['pageshow', 'resize', 'focus'].forEach(function (e) { addEventListener(e, fit); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) fit(); });

  // Two- and three-way switches (Timeline / A to Z, Doll / 3D...) mark the picked one with a class only.
  // Say it to TalkBack and VoiceOver too (WCAG 4.1.2).
  document.addEventListener('DOMContentLoaded', function () {
    function tell(b) { if (b.matches('.seg>button:not([role])')) { var v = String(b.classList.contains('on')); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); } }
    function all() { document.querySelectorAll('.seg>button').forEach(tell); }
    all();
    new MutationObserver(function (list) { list.forEach(function (m) { if (m.type === 'attributes') tell(m.target); else if (m.addedNodes.length) all(); }); })
      .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  });
})();
