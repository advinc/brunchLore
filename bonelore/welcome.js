/* BoneLore's welcome on a first visit, and the walkthrough that can be opened again later, in the same steps as BrothLore's.
   This file makes the whole card, so a page only needs welcome.css and this script, before app.js. app.js leaves its older guide out when it finds this one.
   "Seen" is remembered in this browser only. */
(function () {
  'use strict';
  const STEPS = [
    { title: 'Welcome to BoneLore', text: ['Type a math problem and see it worked out one step at a time, from arithmetic to calculus.', 'It’s free. What you type stays on this device.'] },
    { icon: '✏️', title: 'Solve it step by step', text: ['Type a problem or take a photo of your homework. Each step stays hidden until you open it, so you can try it first.'], go: '#solve=' + encodeURIComponent('2(x - 3) = 4x + 10'), label: 'Try an example' },
    { icon: '🧩', title: 'Practice side by side', text: ['Work a problem next to a solved example, and BoneLore checks each line you type. You can print worksheets too.'], go: '#practice', label: 'Go to Practice' },
    { icon: '📚', title: 'Pick a subject', text: ['Free textbooks, video lessons and formula tools, from pre-algebra to calculus, physics, chemistry and biology.'], go: '#subjects', label: 'See the subjects' },
    { icon: '🧮', title: 'Know your calculator', text: ['Key-by-key help for the TI-84 and other graphing calculators, and a quick grapher.'], go: '#calculators', label: 'Find your calculator' },
    { icon: '🎲', title: 'Play with math', text: ['Family game night, a race against a friend and quick solo games.', 'Want this again? Choose ? at the top of the page.'], go: '#game', label: 'See the games' }
  ];
  const KEY = 'bonelore.welcomed', doc = document, last = STEPS.length - 1;
  const mk = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const button = (id, cls, act) => { const b = mk('button', cls); b.type = 'button'; b.id = id; b.addEventListener('click', act); return b; };
  let at = 0, from = null;

  const old = doc.getElementById('welcome'); if (old) old.remove();
  const box = mk('div', 'welcome'), card = mk('div', 'wbox'), dots = mk('div', 'wdots'), row = mk('div', 'row wbtns');
  box.id = 'welcome'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); dots.setAttribute('aria-hidden', 'true');
  const pages = STEPS.map((s, i) => {
    const p = mk('div', 'wpage' + (i ? '' : ' on')), h = mk('h2', '', s.title), about = mk('div'); h.id = 'wT' + i; h.tabIndex = -1; about.id = 'wA' + i;
    if (s.icon) { const e = mk('div', 'wemoji', s.icon); e.setAttribute('aria-hidden', 'true'); p.append(e, mk('p', 'wstep', 'Step ' + i + ' of ' + last)); dots.append(mk('span')); }
    else { const img = mk('img', 'wicon'); img.src = 'icon-192.png'; img.alt = ''; img.width = img.height = 72; p.append(img); }
    s.text.forEach((t, j) => about.append(mk('p', j ? 'small muted' : '', t))); p.append(h, about);
    if (s.go) { const a = mk('a', 'wgo', s.label); a.href = s.go; a.addEventListener('click', close); p.append(a); }
    return p;
  });
  const skip = button('wSkip', 'btn sm ghost', close), back = button('wBack', 'btn sm ghost', () => show(at - 1)), next = button('wNext', 'btn sm', () => (at === last ? close() : show(at + 1)));
  skip.textContent = 'Skip'; back.textContent = 'Back'; row.append(skip, back, next); card.append(...pages, dots, row); box.append(card); doc.body.append(box);

  function show(i) {
    at = Math.max(0, Math.min(last, i));
    pages.forEach((p, j) => p.classList.toggle('on', j === at)); [...dots.children].forEach((d, j) => d.classList.toggle('on', j === at - 1));
    dots.hidden = back.hidden = at === 0; skip.hidden = at === last;
    next.textContent = at === 0 ? 'Take the Walkthrough' : at === last ? 'Start' : 'Next';
    box.setAttribute('aria-labelledby', 'wT' + at); box.setAttribute('aria-describedby', 'wA' + at); card.scrollTop = 0;
    // With very large text the card scrolls, so reading starts at the title. Otherwise the button that was used keeps the focus.
    if (card.scrollHeight > card.clientHeight + 2) doc.getElementById('wT' + at).focus({ preventScroll: true });
    else if (!box.contains(doc.activeElement) || !doc.activeElement.getClientRects().length) next.focus({ preventScroll: true });
  }
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return 'off'; } };
  const set = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } };
  function open(step) { if (!box.hidden) return; from = doc.activeElement; if (get() !== '1') set('later'); box.hidden = false; doc.body.classList.add('modal'); show(step); }
  function close() { set('1'); box.hidden = true; doc.body.classList.remove('modal'); if (from && from !== doc.body) from.focus({ preventScroll: true }); from = null; }

  doc.getElementById('helpBtn').addEventListener('click', () => open(1));
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  doc.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight' && at < last) show(at + 1);
    if (e.key === 'ArrowLeft' && at > 0) show(at - 1);
    if (e.key === 'Tab' && !e.defaultPrevented) { // keep the keyboard inside (a11y.js does this too, once it has loaded)
      const b = [...card.querySelectorAll('a,button')].filter((x) => x.getClientRects().length), i = b.indexOf(doc.activeElement);
      e.preventDefault(); b[i < 0 ? (e.shiftKey ? b.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
    }
  });
  let x0 = null;
  box.addEventListener('touchstart', (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  box.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1)); });
  window.BoneloreWelcome = { open };

  // The first visit starts here. A link to a problem or a section opens what it promised, and the welcome waits for the next time.
  // Someone who already uses BoneLore, or whose browser can't remember the answer, doesn't get it by surprise.
  let used = true; try { used = Object.keys(localStorage).some((k) => k.startsWith('bonelore.') && k !== KEY); } catch (e) { /* storage is off */ }
  const state = get();
  if (state === 'later' || (!state && !used)) { if (/^#?(solve)?$/.test(location.hash)) open(0); else if (location.hash !== '#welcome') set('later'); }
})();
