// The welcome on a first visit, and the walkthrough that can be opened again later. "Seen" is remembered in this browser only.
// Used by ButterLore's front page and its kitchen, in Classic and Compact. Runs before the kitchen's own scripts.
(() => {
  const APP = 'butterlore', K = '/butterlore/kitchen/', IN = location.pathname.startsWith(K), HOME = IN ? '' : K, BRIGHT = !IN, START = ['', 'home'], P = K + 'img/s/';
  const STEPS = [
    { img: K + 'img/special-made-at-homie.webp', title: 'Welcome to ButterLore', text: ['The whole meal in one place: cook it, stock it, eat out and learn the story behind it.', 'Free to start. What you save stays on this device.'] },
    { img: P + 'recipe-paella.webp', title: 'Cook', text: ['Pick a recipe by dish, cuisine or time. Then cook it one step at a time, with timers.'], go: '#cook', label: 'Open Cook' },
    { img: K + 'img/chef-butter-3d.webp', whole: true, title: 'Ask Chef de Lore', text: ['Stuck at the stove? Tell him what’s in the pan. He’s grumpy, but he won’t guess.'], go: '#chef', label: 'Ask Chef de Lore' },
    { img: P + 'guide-preserve.webp', title: 'Pantry', text: ['List what you have. See what to use soon, and what you can cook with it.'], go: '#pantry', label: 'Open Pantry' },
    { img: P + 'guide-ordering.webp', title: 'Dine', text: ['Eating out? Look up places, tips, dress codes and table manners.'], go: '#dine', label: 'Open Dine' },
    { img: P + 'history-the-first-known-bread.webp', title: 'Learn', text: ['Food history, kitchen science and safety, each with its sources.'], go: '#learn', label: 'Open Learn' },
    { img: P + 'recipe-choc-strawberries.webp', title: 'Pick Your View', text: ['Classic looks like the app. Compact folds it up. Switch at the top of the page.', 'Want this again? Take the Walkthrough is at the bottom of Home.'] }
  ];

  /* ---- the same frame in ButterLore and BrothLore ---- */
  const KEY = APP + '.welcome', at = () => location.hash.replace(/^#/, '');
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return 'off'; } };
  const set = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  const used = () => { try { return Object.keys(localStorage).some(k => k.startsWith(APP + '.') && k !== KEY); } catch (e) { return true; } };
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  let box = null, n = 0, from = null;
  const button = (cls, text, act) => { const b = mk('button', cls, text); b.type = 'button'; b.addEventListener('click', act); return b; };
  const shut = () => { set('1'); if (box) box.close(); }; // remembered at once, also when a link leaves the page
  function draw(focus) {
    const s = STEPS[n], last = n === STEPS.length - 1, inn = mk('div', 'wk-in');
    const pic = mk('div', 'wk-pic'), img = new Image(); img.alt = ''; img.addEventListener('error', () => { img.remove(); pic.classList.add('bare'); }); img.src = s.img; if (s.whole) img.className = 'whole'; pic.append(img);
    if (n) pic.append(button('wk-skip', last ? 'Close' : 'Skip', shut));
    const h = mk('h2'); h.id = 'wk-t'; h.tabIndex = -1; if (n) h.append(mk('span', 'wk-n', 'Step ' + n + ' of ' + (STEPS.length - 1))); h.append(mk('span', 'wk-h', s.title));
    const text = mk('div', 'wk-tx'); text.append(h); s.text.forEach((t, i) => text.append(mk('p', i ? 'wk-s' : '', t)));
    if (s.go) { const a = mk('a', 'wk-go', s.label + ' ›'); a.href = HOME + s.go; a.addEventListener('click', shut); text.append(a); }
    const bar = mk('div', 'wk-bar'), go = d => { n += d; draw(true); };
    if (!n) bar.append(button('wk-b', 'Take the Walkthrough', () => go(1)), button('wk-b soft', 'Skip', shut));
    else bar.append(button('wk-b soft', 'Back', () => go(-1)), last ? button('wk-b', 'Start', shut) : button('wk-b', 'Next', () => go(1)));
    if (n) { const dots = mk('div', 'wk-dots'); dots.setAttribute('aria-hidden', 'true'); for (let i = 1; i < STEPS.length; i++) dots.append(mk('i', i === n ? 'on' : '')); text.append(dots); }
    inn.append(pic, text, bar); box.replaceChildren(inn); box.scrollTop = 0; if (focus) h.focus({ preventScroll: true });
  }
  function open(step) {
    if (box) return;
    from = document.activeElement; n = step; if (get() !== '1') set('later');
    box = mk('dialog', 'wk' + (BRIGHT ? ' bright' : '')); box.setAttribute('aria-labelledby', 'wk-t');
    box.addEventListener('close', () => { set('1'); box.remove(); box = null; if (from && from.isConnected && from !== document.body) from.focus({ preventScroll: true }); });
    box.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && !e.altKey && !e.metaKey && !e.ctrlKey && STEPS[n + d] && n + d > 0) { e.preventDefault(); n += d; draw(true); } });
    document.body.append(box); draw(false); box.showModal(); box.querySelector('h2').focus({ preventScroll: true });
  }
  // Open it again: any link to #walkthrough, wherever the page puts one.
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href="#walkthrough"]'); if (!a) return; e.preventDefault(); e.stopPropagation(); a.focus({ preventScroll: true }); open(1); }, true);
  const foot = document.querySelector('footer');
  if (foot && !foot.querySelector('a[href="#walkthrough"]')) { const p = mk('p', 'wk-foot'), a = mk('a', '', 'Take the Walkthrough'); a.href = '#walkthrough'; p.append(a); foot.prepend(p); }
  // The first visit starts here. A link to a recipe, a book or any other page opens that page, and the welcome waits for the next time.
  const state = get(), first = state === 'later' || (!state && !used());
  if (at() === 'walkthrough') { history.replaceState(null, '', location.pathname + location.search); open(1); }
  else if (first) { if (START.includes(at())) open(0); else set('later'); }
})();
