/* On iPad, a window that is not full screen (Slide Over, Split View, Stage Manager) has the
   window's close and resize dots at its top left, over the page. This marks the page as
   windowed so the header moves its contents clear of the dots. iPhone is never marked. */
(function () {
  var ipad = /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (!ipad) return;
  var css = document.createElement('style');
  css.textContent = 'html.windowed .top .in{padding-left:max(86px,env(safe-area-inset-left))}';
  document.head.appendChild(css);
  function check() {
    var w = window.innerWidth, h = window.innerHeight, sw = screen.width, sh = screen.height;
    var full = (Math.abs(w - sw) < 2 && Math.abs(h - sh) < 80) || (Math.abs(w - sh) < 2 && Math.abs(h - sw) < 80);
    document.documentElement.classList.toggle('windowed', !full);
  }
  check();
  window.addEventListener('resize', check);
})();
