// A few free checks a day here, then a pointer to the app. Nothing is sold on this page.
// Runs before the app starts, so a check opened from a link counts like any other.
(function () {
  'use strict';
  var app = document.currentScript.dataset.app, name = window.TM_CONFIG.name;
  window.tmPlus({ onSale: true, member: false, plans: [], url: app, urlText: 'Get the ' + name + ' app',
    price: app ? '' : 'Plus comes with the ' + name + ' app, which is coming soon.' });
})();
