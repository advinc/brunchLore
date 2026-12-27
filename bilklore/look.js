// Follows the device's own accessibility settings where CSS alone can't: text size, bold text and button shapes.
// Every size on these pages is in rem, so the size of the page's root moves all of them together.
// Loaded in the head, before anything is drawn.
//
//   window.tmLook({ scale, bold, shapes })   from the iPhone and iPad app, at the start and whenever a setting changes
//   window.tmText(1 | -1 | 0)                bigger, smaller or normal text in the Mac app, which has no such setting to follow
//
// A browser that has its own text size setting already changes what rem means, so nothing is done there.
(function () {
  'use strict';
  var root = document.documentElement, told = 0, STEPS = [0.85, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.5, 3], KEY = 'textSize';
  // huge: pictures that only decorate make room for words.
  function size(k) { root.style.fontSize = Math.abs(k - 1) < 0.02 ? '' : Math.round(1600 * k) / 100 + 'px'; root.classList.toggle('huge', k >= 1.6); }

  // Safari on iPhone and iPad gives its text size only through this font, which is 17 pixels at the usual setting.
  var probe = null;
  function measure() { if (!told && probe) { var h = parseFloat(getComputedStyle(probe).fontSize); if (h) size(h / 17); } }
  if (window.CSS && CSS.supports('font', '-apple-system-body') && CSS.supports('-webkit-touch-callout', 'none')) {
    probe = document.createElement('span'); probe.textContent = 'A'; probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'font:-apple-system-body;position:absolute;visibility:hidden;pointer-events:none;inset-block-start:0;width:auto';
    root.append(probe); measure();
    if (window.ResizeObserver) new ResizeObserver(measure).observe(probe);
    document.addEventListener('visibilitychange', measure);
  }
  window.tmLook = function (s) {
    if (s.scale > 0) { told = s.scale; size(told); }
    root.classList.toggle('bold', !!s.bold); root.classList.toggle('shapes', !!s.shapes);
  };

  function mine() { try { return +localStorage.getItem(KEY) || 1; } catch (e) { return 1; } }
  window.tmText = function (way) {
    var at = STEPS.indexOf(mine()); if (at < 0) at = 1;
    var k = way ? STEPS[Math.max(0, Math.min(STEPS.length - 1, at + way))] : 1;
    told = k; size(k); try { localStorage.setItem(KEY, k); } catch (e) { /* it lasts until the app closes */ }
  };
  if (window.TM_NATIVE && window.TM_NATIVE.zoom) {
    told = mine(); size(told);
    window.addEventListener('keydown', function (e) {
      var way = { '+': 1, '=': 1, '-': -1, '0': 0 }[e.key];
      if (e.metaKey && way !== undefined) { e.preventDefault(); window.tmText(way); }
    });
  }
})();
