// The welcome screen on a first visit, and a walkthrough of five short steps. Both views use it.
// The first button goes straight into a workout. It opens by itself once, never over a link to a certain room and never for somebody who already has a story here.
// The ? button on the Sky, About BodyLore and the help page open it again (any [data-welcome], or #welcome in the address).
(() => {
  const P = window.BodyPlay; if (!P || !window.HTMLDialogElement) return;
  const { h } = P, KEY = 'welcome', img = (n, cls, alt = '') => h('img' + cls, { src: P.BASE + 'img/' + n + '.webp', alt, decoding: 'async' });
  const seen = () => { P.save(KEY, 1); };
  const row = (icon, name, say) => h('li', h('span.wi', { 'aria-hidden': 'true' }, img('t/' + icon, '')), h('span', h('b', name), h('small', say)));

  const STEPS = [
    ['Choose your guide', () => [h('div.wg', ...Object.keys(P.GUIDES).map(id => h('span', img(id, ''), P.GUIDES[id][0].replace('The ', '')))), h('p', 'Seven guides from myth, shown in famous art, each teach something different: strength, form, stretching, speed, running, gentle comebacks or breathing. You can change your guide any night.')]],
    ['Win the Trial', () => [figure(), h('p', 'The Trial is your workout, 9 to 14 minutes long. Tap Start My Workout and you are in it. If something is sore, tap Something sore? and risky moves are swapped for kinder ones.'), h('p.wn', 'If a move hurts, stop.')]],
    ['Watch your statue grow', () => [h('div.ws', ...[[0, 'Night one'], [2, '8 Trials'], [5, '40 Trials']].map(([n, t]) => h('span', img('moon' + n, ''), t))), h('p', 'Every Trial you finish carves a little more of your marble statue. Take a break whenever you need one. The stars keep your place.')]],
    ['More to explore', () => [h('ul', row('coach', 'Ask your coach', 'Get a plan, or an answer with its source'), row('practices', 'Guided practices', 'Yoga, tai chi and a walk'), row('games-stadium', 'Games and bae workouts', 'Play or train with somebody next to you'), row('library', 'The Lore Library', '139 stories from myth and history'), row('wonders', 'Wonders and Inventions', 'Greek and Roman buildings, machines and art'), row('night', 'Night Log and Body Log', 'Sleep, weight and food, if you want them'))]],
    ['Your story stays with you', () => [h('ul', row('private', 'Without an account', 'What you enter is saved in this browser'), row('plus-laurel', 'Free every day', '2 Trials, 2 practices, 5 coach questions and more'), row('install', 'Works offline', 'You can add BodyLore to your Home Screen')), h('p', 'That is everything you need. Hygieia is ready to start with you, or you can choose another guide.')]]
  ];
  // The moving figure. It is drawn once the workout files are here; until then, or without them, a guide stands in.
  function figure() {
    const box = h('div.wf', img('ares', ''));
    P.ready().then(() => { const f = P.C.forms['Goblet squat'], c = window.BodyFigure({ frames: f.frames.map(i => P.C.poses[i]), beat: f.beat || 1.6, props: f.props || [], god: P.C.gods.ares, tunic: '#E0453A' }); box.replaceChildren(c); }).catch(() => {});
    return box;
  }

  let dlg = null; const done = () => { seen(); dlg.close(); };
  function open() {
    if (dlg) return;
    const eye = h('p.we', { id: 'wn' }), head = h('h2', { id: 'wt', tabIndex: -1 }), body = h('div.wb'), foot = h('div.wa'), skip = h('button.wx', { onclick: done }, 'Skip'), page = h('div.wp', eye, head, body), top = h('div.wtop', h('span.wd', { 'aria-hidden': 'true' }, STEPS.map(() => h('i'))), skip);
    const gold = (t, f) => h('button.wgold', { onclick: f }, t), quiet = (t, f) => h('button.wq', { onclick: f }, t);
    const show = n => {   // -1 is the welcome screen
      const hello = n < 0, last = n === STEPS.length - 1; dlg.dataset.step = n + 1; top.hidden = hello; skip.hidden = last;
      top.querySelectorAll('i').forEach((x, i) => x.classList.toggle('on', i <= n));
      if (hello) {
        eye.textContent = 'Welcome to'; head.textContent = 'BodyLore';
        body.replaceChildren(h('div.wfan', img('artemis', ''), img('siren', ''), img('ares', '')), h('p.wsay', 'Sore today, lore tomorrow.'), h('p', 'BodyLore is a workout app with a story. A god leads you through short workouts at home and carves your statue as you go. You can start right now. The questions can wait until after.'));
        foot.replaceChildren(gold('Start My Workout', () => { done(); P.start(); }), h('div.w2', quiet('Take the Walkthrough', () => { seen(); show(0); }), quiet('Skip', done)), h('p.wn', `${P.GUIDES[P.S.guide][3]} minutes. For general fitness, not medical advice. If a move hurts, stop.`));
      } else {
        eye.textContent = `Step ${n + 1} of ${STEPS.length}`; head.textContent = STEPS[n][0]; body.replaceChildren(...STEPS[n][1]());
        foot.replaceChildren(last ? gold('Start My Workout', () => { done(); P.start(); }) : gold('Next', () => show(n + 1)), last ? quiet('Choose Your Guide', () => { done(); if (location.hash !== '#pantheon') location.hash = 'pantheon'; }) : quiet('Back', () => show(n - 1)), ...(last ? [quiet('Back', () => show(n - 1))] : []));
      }
      dlg.scrollTop = 0; page.scrollTop = 0; head.focus({ preventScroll: true });
    };
    dlg = h('dialog.wel', { 'aria-labelledby': 'wn wt' }, top, page, foot);
    dlg.addEventListener('close', () => { seen(); dlg.remove(); dlg = null; });
    document.body.append(dlg); dlg.showModal(); show(-1);
  }

  // The link in About BodyLore would also change the address, so the click is taken before the page sees it.
  addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-welcome]'); if (!b || e.metaKey || e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); open(); }, true);
  const asked = () => { if (location.hash !== '#welcome') return false; history.replaceState(null, '', location.pathname + location.search); open(); return true; };
  addEventListener('hashchange', asked);
  const kept = () => { try { localStorage.setItem('bodylore.try', '1'); localStorage.removeItem('bodylore.try'); return true; } catch (e) { return false; } };   // a browser that keeps nothing would show this on every visit
  if (!asked() && !location.hash && kept() && !P.load(KEY, 0) && !P.S.asked && !P.S.trials.length) open();
})();
