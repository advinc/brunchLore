/* BoneLore's welcome. The first visit opens a short welcome with two choices: a quick walkthrough, or skip. After that it stays
   away, and opens again from the ? button, "How to use" at the bottom of the page, or a link to #welcome.
   index.html and compact.html load this straight after the welcome's own markup, so it does not wait for the math engine. */
(function () {
  'use strict';
  const KEY = 'bonelore.welcomed', $ = (s) => document.querySelector(s);
  const box = $('#welcome'), card = $('#welcome .wbox'), next = $('#wNext'), back = $('#wBack'), skip = $('#wSkip');
  const pages = [...box.querySelectorAll('.wpage')], dots = box.querySelector('.wdots'); // page 0 is the welcome, the rest are the walkthrough
  let at = 0, from = null;
  function show(i) {
    at = Math.max(0, Math.min(pages.length - 1, i));
    pages.forEach((p, j) => p.classList.toggle('on', j === at));
    [...dots.children].forEach((d, j) => d.classList.toggle('on', j === at - 1));
    dots.hidden = back.hidden = at === 0; skip.hidden = at === pages.length - 1;
    next.textContent = at === 0 ? 'Show me around' : at === pages.length - 1 ? 'Start solving' : 'Next';
    box.setAttribute('aria-labelledby', pages[at].querySelector('h2').id);
    if (at) box.removeAttribute('aria-describedby'); else box.setAttribute('aria-describedby', 'wAbout');
    card.scrollTop = 0;
    // The button that was used can be gone on the new page. With very large text the page scrolls, so reading starts at its title.
    if (card.scrollHeight > card.clientHeight + 2) pages[at].querySelector('h2').focus({ preventScroll: true });
    else if (!box.contains(document.activeElement) || !document.activeElement.getClientRects().length) next.focus({ preventScroll: true });
  }
  function open() {
    if (!box.hidden) return;
    from = document.activeElement; box.hidden = false; document.body.classList.add('modal'); show(0);
  }
  function close() {
    box.hidden = true; document.body.classList.remove('modal'); if (from && from !== document.body) from.focus(); from = null;
    try { localStorage.setItem(KEY, '1'); } catch (e) { /* private mode */ }
  }
  next.addEventListener('click', () => { if (at === pages.length - 1) close(); else show(at + 1); });
  back.addEventListener('click', () => show(at - 1));
  skip.addEventListener('click', close);
  $('#helpBtn').addEventListener('click', open);
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  document.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') show(at + 1);
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'Tab' && !e.defaultPrevented) { // keep the keyboard inside the welcome (a11y.js does this too, once it has loaded)
      const b = [skip, back, next].filter((x) => !x.hidden), i = b.indexOf(document.activeElement);
      e.preventDefault(); b[i < 0 ? (e.shiftKey ? b.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
    }
  });
  let x0 = null;
  box.addEventListener('touchstart', (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  box.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1)); });
  window.BoneloreWelcome = { open };

  // First visit only. A link to a problem or a section opens what it promised, and a browser that can't remember the answer is never asked.
  let first = false;
  try { first = !localStorage.getItem(KEY); if (first) { localStorage.setItem(KEY + '.try', '1'); localStorage.removeItem(KEY + '.try'); } } catch (e) { first = false; }
  if (first && /^#?(solve)?$/.test(location.hash)) open();
})();
