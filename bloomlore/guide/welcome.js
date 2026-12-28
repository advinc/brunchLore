// The welcome on a first visit, and the walkthrough that can be opened again later. "Seen" is remembered in this browser only.
// Used by both views. The frame is the one BrothLore uses; the words and pictures are BloomLore's.
(() => {
  const APP = 'bl', HOME = '', START = ['', '/', '/garden', '/today'], P = new URL('scenes/', document.currentScript.src).href;
  const STEPS = [
    { img: new URL('home-collage.webp', P + '../').href, title: 'Welcome to BloomLore', text: ['Your garden helper and guide to 103 plants, right in your browser.', 'It’s free to start. What you save stays on this device.'] },
    { img: P + 'tulip.webp', title: 'My Garden', text: ['Tap the plus and type a plant’s name to get its care plan. Then see what to do today, and tap each job when it is done.'], go: '#/today', label: 'Go to My Garden' },
    { img: P + 'chives.webp', title: 'The Plant Guide', text: ['Search by name, or open a group such as Herbs and slide its row sideways. Each plant has its care, history and selling notes, with sources.'], go: '#/plants', label: 'See the Plants' },
    { img: P + 'nasturtium.webp', title: 'Leaves Looking Off?', text: ['Open a group of signs and tick what you see. You get a score out of 100, likely causes, and what to do now.'], go: '#/health', label: 'Check a Plant' },
    { img: P + 'lavender.webp', title: 'Lore and Games', text: ['Tap a topic, such as Famous botanists, to open its list. Tap it again to close it, or use Expand all. Then try the daily riddle, or the games in Kids corner.'], go: '#/lore', label: 'Read the Lore' },
    { img: P + 'carrot.webp', title: 'Make It Yours', text: ['Save a backup in Settings now and then, because your garden stays in this browser only. Classic looks like the app, and Compact puts every part on one page that opens and closes.', 'Want this again? Take the Walkthrough is at the bottom of the page.'] }
  ];

  /* ---- the same frame as in ButterLore and BrothLore ---- */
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
    const h = mk('h2'); h.id = 'wk-t'; h.tabIndex = -1; if (n) h.append(mk('span', 'wk-n', 'Step ' + n + ' of ' + (STEPS.length - 1))); { const t = mk('span', 'wk-h'); s.title.split(' ').forEach((x, i) => t.append(i ? ' ' : '', x === 'BloomLore' ? mk('span', 'whole', x) : x)); h.append(t); }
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
    box = mk('dialog', 'wk'); box.setAttribute('aria-labelledby', 'wk-t');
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
