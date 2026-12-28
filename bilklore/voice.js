// A microphone beside every text box in the tools under More, so each can be spoken into. The name, picture and jingle boxes
// and two of the tools have their own (web/app.js). The browser turns the voice into words, and the words go in the box.
(function () {
  'use strict';
  var Speech = window.SpeechRecognition || window.webkitSpeechRecognition, out = document.getElementById('out'), UI = window.TMUI, now = null;
  if (!Speech) return;
  function end() { var n = now; now = null; if (n) { n.row.classList.remove('on'); n.button.setAttribute('aria-pressed', 'false'); n.rec.abort(); } }
  function listen(input, row, button, note) {
    var rec = new Speech(), me = now = { rec: rec, row: row, button: button };
    function done(why) { if (now !== me) return; end(); note.textContent = why || ''; if (why) UI.tell(why); }
    rec.lang = navigator.language || 'en-US'; rec.interimResults = true;
    rec.onresult = function (e) {
      if (now !== me) return;
      var r = e.results[e.results.length - 1], text = r[0].transcript.trim(); input.value = r.isFinal ? text.replace(/[.?!]+$/, '') : text;
      if (!r.isFinal) return;
      done(); UI.tell(input.value); input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    rec.onerror = function (e) { done({ 'not-allowed': 'Microphone access is off for this page. Allow it in your browser’s settings.', 'service-not-allowed': 'Turn on Dictation in this device’s settings, then try again.', 'audio-capture': 'We can’t find a microphone.', network: navigator.onLine === false ? 'Speaking needs the internet in this browser. You can type it.' : 'Speaking isn’t available in this browser. Try Chrome or Safari, or type it.' }[e.error] || 'We didn’t catch that. Press the microphone to try again.'); };
    rec.onend = function () { done(); };
    row.classList.add('on'); button.setAttribute('aria-pressed', 'true'); note.textContent = 'Listening'; UI.tell('Listening');
    try { rec.start(); } catch (e) { done('Speaking isn’t available in this browser. You can type it.'); }
  }
  function add() {
    if (now && !now.button.isConnected) end();
    if (out.querySelector('.mic.words')) return;
    out.querySelectorAll('label.named').forEach(function (box) {
      var input = box.querySelector('input.field[type=text]'); if (!input || box.parentNode.classList.contains('hear')) return;
      var had = document.activeElement === input, row = UI.el('div', { class: 'hear' }), note = UI.el('p', { class: 'note' }), what = 'Speak: ' + box.firstChild.textContent;
      var button = UI.el('button', { class: 'mic', type: 'button', 'aria-label': what, 'aria-pressed': 'false', title: 'Speak', on: function () { if (now && now.button === button) { end(); note.textContent = ''; } else { end(); listen(input, row, button, note); } } });
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
      box.before(row); row.append(box, button, note); if (had) input.focus({ preventScroll: true });
    });
  }
  new MutationObserver(add).observe(out, { childList: true, subtree: true });
  document.addEventListener('visibilitychange', function () { if (document.hidden) end(); });
})();
