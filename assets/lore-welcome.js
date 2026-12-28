/* BrunchLore's welcome on a first visit, and the walkthrough that can be opened again later: home page and /app/.
   "Seen" is remembered in this browser only (brunchlore.welcome). A card opened from a search or a link never shows it. */
(() => {
  const IN = location.pathname.startsWith('/app'), KEY = 'brunchlore.welcome', at = () => location.hash.slice(1);
  const b = '<i class="b"></i>', s = '<i class="b s"></i>';
  const icons = ['bloomlore', 'bonelore', 'butterlore', 'bricolore', 'backyardlore', 'bowerlore', 'bodylore', 'burrowlore'].map((n) => `<img src="/assets/spread/${n}.png" alt="" width="56" height="56">`).join('');
  const card = `<div class="wk-s mini"><i class="c">History</i><i class="t">Why your ZIP code ignores the city limits</i>${b}${s}<i class="q">Conversation starter</i></div>`;
  const tiles = '<div class="wk-s tiles"><i class="f">Napoleon</i><i>History</i><i>Food</i><i>DIY</i><i>Science</i></div>';
  const quiz = '<div class="wk-s quiz"><i class="bar"></i><i>Ketchup</i><i class="on">Mustard ✓</i><i>Mayonnaise</i></div>';
  const views = `<div class="wk-s views"><span><b>Classic</b><i class="big"></i>${b}${s}${b}</span><span><b>Compact</b><i class="r"></i><i class="r"></i><i class="r"></i><i class="r"></i></span></div>`;
  const STEPS = [
    { pic: '<div class="wk-s logo"><img src="/app/icon-192.png?v=2" alt="" width="112" height="112"></div>', title: 'Welcome to BrunchLore', text: ['One small, curious question a day, about history, food, words and clever fixes. Read it in a minute, then bring it up at brunch.', 'Every card is free, and you do not need an account.'] },
    { pic: card, title: 'Read today’s card', text: ['A new card comes out every day. Each one has a conversation starter and shows where its facts come from.'] },
    { pic: tiles, title: 'Look something up', text: ['Browse past cards by topic, or search for a word.'], go: IN ? '#topics' : '/archive/', label: 'See the topics' },
    { pic: quiz, title: 'Play Trivia', text: ['Ten questions, twenty seconds each. Today’s round is free.'], go: '/trivia/play/', label: 'Play today’s round' },
    IN ? { pic: card, title: 'Keep your favorites', text: ['Tap Save under a card. It stays on this device, and you can read it offline.'], go: '#saved', label: 'See saved cards' }
       : { pic: `<div class="wk-s icons">${icons}</div>`, title: 'Meet the family', text: ['The -Lore apps cover gardens, cooking, fixing things and more. Each has its own website. Open The Spread at the top to pick one.'], go: '/apps/', label: 'See all the apps' },
    { pic: views, title: 'Pick your view', text: ['Classic shows everything on the page. Compact folds it up. Switch at the top.', IN ? 'Want this again? Take the walkthrough is in Settings.' : 'Want this again? Take the walkthrough is at the bottom of this page.'], ...(IN ? { go: '#settings', label: 'Change colors or install the app' } : { go: '/app/', label: 'Open the web app, which also works offline' }) }
  ];
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return 'off'; } };
  const set = (v) => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  const used = () => { try { return Object.keys(localStorage).some((k) => k.startsWith('bl.')); } catch (e) { return true; } };
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const button = (cls, text, act) => { const e = mk('button', cls, text); e.type = 'button'; e.addEventListener('click', act); return e; };
  let box = null, n = 0, from = null;
  const shut = () => { set('1'); if (box) box.close(); }; // remembered at once, also when a link leaves the page
  function draw(focus) {
    const step = STEPS[n], last = n === STEPS.length - 1, go = (d) => { n += d; draw(true); };
    const pic = mk('div', 'wk-pic'), art = mk('div'); art.setAttribute('aria-hidden', 'true'); art.innerHTML = step.pic; pic.append(art.firstChild); pic.firstChild.setAttribute('aria-hidden', 'true');
    const h = mk('h2'); h.id = 'wk-t'; h.tabIndex = -1; if (n) h.append(mk('span', 'wk-n', `Step ${n} of ${STEPS.length - 1}`)); h.append(mk('span', 'wk-h', step.title));
    const text = mk('div', 'wk-tx'); if (n) text.append(button('wk-skip', last ? 'Close' : 'Skip', shut)); text.append(h); step.text.forEach((t, i) => text.append(mk('p', i ? 'wk-more' : '', t)));
    if (step.go) { const a = mk('a', 'wk-go', step.label + ' ›'); a.href = step.go; a.addEventListener('click', shut); text.append(a); }
    if (n) { const dots = mk('div', 'wk-dots'); dots.setAttribute('aria-hidden', 'true'); for (let i = 1; i < STEPS.length; i++) dots.append(mk('i', i === n ? 'on' : '')); text.append(dots); }
    const bar = mk('div', 'wk-bar');
    if (!n) bar.append(button('wk-b main', 'Take the walkthrough', () => go(1)), button('wk-b soft', 'Skip', shut));
    else bar.append(button('wk-b soft', 'Back', () => go(-1)), last ? button('wk-b', 'Start reading', shut) : button('wk-b', 'Next', () => go(1)));
    box.replaceChildren(pic, text, bar); box.scrollTop = 0; if (focus) h.focus({ preventScroll: true });
  }
  function open(step) {
    if (box) return;
    from = document.activeElement; n = step; if (get() !== '1') set('later');
    box = mk('dialog', 'wk'); box.setAttribute('aria-labelledby', 'wk-t');
    box.addEventListener('close', () => { set('1'); box.remove(); box = null; if (from && from.isConnected && from !== document.body) from.focus({ preventScroll: true }); });
    box.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && n && n + d > 0 && STEPS[n + d] && !e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); n += d; draw(true); } });
    document.body.append(box); draw(false); box.showModal(); box.querySelector('h2').focus({ preventScroll: true });
  }
  // Open it again: any link to #walkthrough, wherever the page puts one.
  document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href="#walkthrough"]'); if (!a) return; e.preventDefault(); e.stopPropagation(); a.focus({ preventScroll: true }); open(1); }, true);
  const foot = document.querySelector('footer.foot');
  if (foot) { const p = mk('p', 'wk-foot'), a = mk('a', '', 'Take the walkthrough'); a.href = '#walkthrough'; p.append(a); foot.prepend(p); }
  const state = get(), first = state === 'later' || (!state && !used());
  if (at() === 'walkthrough') { history.replaceState(null, '', location.pathname + location.search); open(1); }
  else if (first) { if (['', 'today'].includes(at())) open(0); else set('later'); }
})();
