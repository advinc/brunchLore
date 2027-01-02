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
})();
