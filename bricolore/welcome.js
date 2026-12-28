// The welcome on a first visit, and the walkthrough that can be opened again later. "Seen" is remembered in this browser only.
// The same frame as BrothLore and ButterLore. Ready for BricoLore's Classic and Compact views.
(() => {
  if (document.documentElement.classList.contains('framed')) return; // the studio inside Compact's sheet
  const APP = 'bricolore', HOME = '', BRIGHT = false, START = ['', 'design'], P = 'img/';
  const FOLDED = !!document.querySelector('.rows > .r');
  const STEPS = [
    { img: 'icon.svg', title: 'Welcome to BricoLore', text: ['Dress a paper doll, turn the outfit into a real sewing pattern, and give old things a new life.', 'The name comes from bricolage, French for making something new from what you have.'] },
    { img: P + 'a-doll.webp', title: 'Dress a Doll', text: ['Pick a girl, a boy or one of 54 characters. Tap clothes to put them on, and drag to move them.'], go: '#design', label: 'Go to Design' },
    { img: P + 'a-pattern.webp', title: 'Sew It for Real', text: ['Print life-size patterns in your size, cover a chair cushion, or remake old clothes.'], go: FOLDED ? '#sew' : '#patterns', label: 'Go to Sew' },
    { img: P + 'a-clay.webp', title: 'Make a Craft', text: ['Crochet, bracelets, knots and string games, plus clay pots and rugs.'], go: FOLDED ? '#craft' : '#crafts', label: 'Go to Craft' },
    { img: P + 'lore/aryballos.jpg', title: 'Read the Lore', text: ['Fashion history, styles and fabrics from around the world.'], go: '#lore', label: 'Go to Lore' },
    { img: P + 'a-hair.webp', title: 'Make It Yours', text: ['Print your doll to cut out, or save a picture of it. Ask a grown-up before you cut or sew.', 'Want this again? Take the Walkthrough is at the bottom of the page.'] }
  ];

  /* ---- the same frame in ButterLore and BrothLore ---- */
  const KEY = APP + '.welcome', at = () => location.hash.replace(/^#/, '');
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return 'off'; } };
  const set = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  const used = () => { try { return !!localStorage.getItem('bricolore-intro-1'); } catch (e) { return true; } }; // saw the earlier welcome cards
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
  const logo = document.getElementById('logoBtn'); if (logo) logo.addEventListener('click', () => open(0));
  const foot = document.querySelector('footer');
  if (foot && !foot.querySelector('a[href="#walkthrough"]')) { const p = mk('p', 'wk-foot'), a = mk('a', '', 'Take the Walkthrough'); a.href = '#walkthrough'; p.append(a); foot.prepend(p); }
  // The first visit starts here. A link to a recipe, a book or any other page opens that page, and the welcome waits for the next time.
  const state = get(), first = state === 'later' || (!state && !used());
  if (at() === 'walkthrough') { history.replaceState(null, '', location.pathname + location.search); open(1); }
  else if (first) { if (START.includes(at())) open(0); else set('later'); }
})();
