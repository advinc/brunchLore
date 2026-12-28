/* BoneLore on big screens (iPad, Mac and wide browser windows): a picture banner on every page, a greeting, and a
   row of "of the day" cards on the first page. Every section's button and title carry a slice of that section's own
   Classic banner. The pictures wait until the page is idle, so the page still starts fast. Everything is drawn or bundled; nothing loads from other sites. */
(function () {
  'use strict';
  const W = window.BL_WONDERS, D = window.BL_DAILY, P = window.BL_PORTRAITS || {}, BW = window.BoneloreWonders;
  const $ = (s, el = document) => el.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((k) => { if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k)); });
    return el;
  };
  const tex = (t) => { const s = h('span'); try { katex.render(t, s, { throwOnError: false }); } catch (e) { s.textContent = t; } return s; };
  // The same day number the widgets use (Swift's "day in era"), so the app, widgets and watch agree.
  const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) + 719163; };
  const pick = (list, n) => list[n % list.length];
  const isFree = (id) => /public domain/i.test(P[id] || '');

  /* ---------------- tiles: a pattern drawn here, a portrait, or a line of math ---------------- */
  // Each picture is drawn when it first gets a size, and again when that size changes.
  const seen = new ResizeObserver((all) => all.forEach(({ target: cv }) => { if (cv.clientWidth) cv.paint(); }));
  function tile(id, i) {
    const box = h('div', { class: 'tile', style: `--th:${[204, 34, 222, 196, 182, 212, 28][i % 7]}` });
    const p = W.PHENOMENA.find((x) => x.id === id);
    if (p) { const cv = h('canvas', { 'aria-hidden': 'true' }); box.append(cv); cv.paint = () => BW.draw(p.draw, cv, p.knob.value); seen.observe(cv); }
    else if (P[id]) box.append(h('img', { src: `img/people/${id}.jpg`, alt: '', loading: 'lazy' }));
    else box.append(h('div', { class: 'tmath' }, tex(id)));
    return box;
  }
  // Banners use only portraits in the public domain; the others appear with their credit in Wonders and on the day card.
  const BANNERS = {
    solve: { tiles: ['golden', 'euler', 'mandelbrot', 'a^2+b^2=c^2', 'sunflower', 'lovelace', 'koch', 'noether', 'ulam', 'e^{i\\pi}+1=0', 'newton', 'lissajous', 'kovalevskaya', 'tiling'] },
    practice: { eyebrow: 'Practice', tiles: ['tiling', 'germain', 'pascal', '3x+5=20', 'koch', 'x^2-9=0', 'gauss'] },
    watch: { eyebrow: 'Lessons', tiles: ['lissajous', 'mandelbrot', 'golden', 'sunflower', 'ulam', 'collatz', 'koch'] },
    subjects: { eyebrow: 'Free textbooks', tiles: ['sunflower', 'newton', 'golden', 'a^2+b^2=c^2', '\\sin\\theta', 'banneker', 'F=ma'] },
    calculators: { eyebrow: 'Graphing help', tiles: ['lissajous', 'collatz', 'golden', 'y=x^2', 'pi', 'turing', 'y=\\sin x'] },
    wonders: { eyebrow: 'Free for everyone, always', tiles: ['mandelbrot', 'golden', 'noether', 'sunflower', 'e^{i\\pi}+1=0', 'archimedes', 'koch'] },
    game: { eyebrow: 'Game night', tiles: ['tiling', 'sunflower', 'koch', '7\\times 8', 'lissajous', '12\\div 4', 'golden'] },
    research: { eyebrow: 'Trusted sources', tiles: ['euclid', 'pascal', 'agnesi', '\\zeta(s)', 'riemann', 'ulam', 'johnson'] },
  };
  function banner(v) {
    const view = $('#v-' + v), b = BANNERS[v], home = v === 'solve';
    const h1 = $('h1', view).textContent, sub = $('p.muted', view).textContent;
    const hour = new Date().getHours(), hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    view.prepend(h('div', { class: 'banner noprint' + (home ? ' home' : '') }, h('div', { class: 'tiles' }, b.tiles.map(tile)),
      h('div', { class: 'btext' },
        h('div', { class: 'eyebrow' }, home ? new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) : b.eyebrow),
        h('div', { class: 'btitle', role: 'heading', 'aria-level': '1' }, home ? `${hello}, problem solver.` : h1),
        h('div', { class: 'bsub' }, home ? 'Type any problem and see every step.' : sub)),
      home && h('button', { class: 'btn bgo', type: 'button', onclick: solveToday }, "Solve today's problem")));
  }

  /* ---------------- Classic's banner pictures behind each section's button and title ---------------- */
  const HUB = { tutor: ['germain', 'a^2+b^2=c^2', 'euler'] };
  // Three tiles from each banner: they start at a different place, so neighbors don't show the same picture.
  const SLICE = { practice: [0, 1, 4], calculators: [0, 5, 2], game: [4, 0, 1], watch: [1, 3, 2], subjects: [1, 3, 5], wonders: [0, 2, 3], research: [0, 3, 4] };
  // Classic's own four pictures for each part of Wonders.
  const STRIPS = {
    'wn-patterns': ['sunflower', 'golden', 'koch', 'ulam'],
    'wn-equations': ['e^{i\\pi}+1=0', 'a^2+b^2=c^2', 'V-E+F=2'],
    'wn-people': ['lovelace', 'gauss', 'noether', 'euler'],
    'wn-history': ['euclid', '11,13,17', 'agnesi', '\\pi\\approx\\tfrac{355}{113}'],
  };
  const art = (ids) => h('span', { class: 'hart', 'aria-hidden': 'true' }, ids.map(tile));
  function pictures() {
    if (!$('#v-practice>h1>a')) { setTimeout(pictures, 100); return; } // app.js turns the titles into close buttons first
    document.querySelectorAll('#hub a').forEach((a) => {
      const v = a.dataset.v, ids = v ? SLICE[v].map((i) => BANNERS[v].tiles[i]) : a.classList.contains('hub-solve') ? null : HUB.tutor;
      if (ids) a.prepend(art(ids));
    });
    for (const v of Object.keys(SLICE)) $(`#v-${v}>h1>a`).prepend(art(BANNERS[v].tiles));
    for (const [id, ids] of Object.entries(STRIPS)) $(`#${id}>summary`).prepend(art(ids));
    document.body.classList.add('pics');
    // Who made the portraits, in the same words as Classic. It waits in one closed line at the foot of the page.
    const own = [...new Set(Object.values(BANNERS).flatMap((b) => b.tiles).concat(HUB.tutor, Object.values(STRIPS).flat()))].filter((id) => P[id]);
    $('.foot').after(h('details', { class: 'artcred pcred noprint' }, h('summary', {}, 'Portrait credits'), h('p', {}, own.flatMap((id, i) => [i ? ' · ' : '', BW.caption(id, true)]).flat())));
  }

  /* ---------------- wide windows: big math artwork down both sides of the page, behind it ---------------- */
  const roomy = window.matchMedia('screen and (min-width:1480px)');
  const SIDE_ART = ['gauss', 'collatz', '\\sqrt{2}\\approx 1.414', 'riemann', 'pascal', 'germain', 'sunflower', 'descartes', '2x-7=11', 'euler', 'tiling', 'pi', 'lissajous', 'A=\\pi r^2', 'mandelbrot', 'y=2^x', 'lovelace', 'ulam', '9\\times 9', 'cantor', 'golden', 'leibniz', 'koch', 'noether'];
  function artBackground() {
    const bg = h('div', { class: 'artbg noprint', 'aria-hidden': 'true' }); document.body.prepend(bg);
    let key = '';
    const lay = () => {
      const m = $('main'); if (!roomy.matches || !m) { bg.replaceChildren(); key = ''; return; }
      const w = Math.round(Math.min(320, (window.innerWidth - 1200) / 2 - 56)), step = Math.round(w * 1.35 + 90);
      const end = m.getBoundingClientRect().bottom + window.scrollY, n = Math.max(1, Math.ceil((end - 140) / step));
      bg.style.height = end + 'px';
      const at = Math.max(0, Object.keys(BANNERS).indexOf((location.hash.slice(1).split('=')[0]) || 'solve')) * 5;
      if (key === w + ':' + n + ':' + at) return; key = w + ':' + n + ':' + at;
      bg.replaceChildren(...Array.from({ length: n * 2 }, (_, k) => {
        const t = tile(SIDE_ART[(k + at) % SIDE_ART.length], k), side = k % 2, row = k >> 1;
        t.classList.add('atile');
        t.style.width = w + 'px'; t.style.top = Math.round(130 + row * step + (side ? step / 2 : 0)) + 'px'; t.style[side ? 'right' : 'left'] = '28px';
        return t;
      }));
    };
    let t; const later = () => { clearTimeout(t); t = setTimeout(lay, 150); };
    new ResizeObserver(later).observe(document.body); window.addEventListener('resize', later); window.addEventListener('hashchange', later);
    lay();
  }

  /* ---------------- cards of the day ---------------- */
  function solveToday() {
    const to = '#solve=' + encodeURIComponent(pick(D.problems, today())[0]);
    if (location.hash === to) window.dispatchEvent(new Event('hashchange')); else location.hash = to;
    setTimeout(() => { const a = $('#out .card'); if (a) window.scrollTo({ top: a.getBoundingClientRect().top + window.scrollY - 130, behavior: 'smooth' }); }, 250);
  }
  const eyebrow = (t, right) => h('div', { class: 'eyebrow' }, t, right && h('span', {}, right));
  function problemCard(n) {
    const [, shown, topic] = pick(D.problems, n);
    return h('button', { class: 'dcard tint warm', type: 'button', onclick: solveToday }, eyebrow('Problem of the day', topic), h('div', { class: 'dprob' }, shown), h('span', { class: 'dgo' }, 'See every step →'));
  }
  const KEY = 'bonelore.trivia';
  function triviaCard(n) {
    const [q, answer, others, why] = pick(D.trivia, n);
    const all = others.slice(); all.splice((n * 7 + Array.from(q).length) % (all.length + 1), 0, answer);
    let saved = null; try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.n === n) saved = s.a; } catch (e) { /* private mode */ }
    const end = h('p', { class: 'small muted dwhy', 'aria-live': 'polite' });
    const buttons = all.map((c) => h('button', { class: 'gch', type: 'button', onclick: () => choose(c, true) }, c));
    function choose(c, isNew) {
      buttons.forEach((b, i) => { b.disabled = true; if (all[i] === answer) b.classList.add('right'); else if (all[i] === c) b.classList.add('wrong'); });
      end.textContent = `${c === answer ? 'Right!' : `It's ${answer}.`} ${why}`.trim();
      if (isNew) try { localStorage.setItem(KEY, JSON.stringify({ n, a: c })); } catch (e) { /* private mode */ }
    }
    if (all.includes(saved)) choose(saved, false);
    return h('div', { class: 'dcard' }, eyebrow('Trivia of the day'), h('div', { class: 'dq' }, q), h('div', { class: 'gchoices' }, buttons), end);
  }
  function patternCard(n) {
    const p = pick(W.PHENOMENA, n);
    return h('a', { class: 'dcard pic', href: '#wonders=patterns' }, tile(p.id, n), h('div', { class: 'dbody' }, eyebrow('Pattern of the day'), h('div', { class: 'dname' }, p.name), h('p', { class: 'small' }, p.look)));
  }
  function gameCard() {
    return h('a', { class: 'dcard tint cool line1', href: '#game' }, h('span', { class: 'demoji' }, '⚔️'), h('span', {}, h('b', {}, 'Versus a friend'), h('span', { class: 'small muted' }, 'Same problem, same time. The first right answer wins.')), h('span', { class: 'dchev' }, '›'));
  }
  function peopleCard(n) {
    const free = W.PEOPLE.filter((p) => isFree(p.id));
    return h('div', { class: 'dcard' }, eyebrow('Mathematicians', `${W.PEOPLE.length} people`),
      h('div', { class: 'pgrid' }, [0, 1, 2, 3, 4, 5].map((i) => pick(free, n + i)).map((p) => h('figure', {}, h('img', { src: `img/people/${p.id}.jpg`, alt: p.name, loading: 'lazy' }), h('figcaption', { class: 'pcred' }, BW.caption(p.id, true))))), h('a', { class: 'dgo', href: '#wonders=people' }, 'Meet them all →'));
  }
  function loreCard(n) {
    const [when, what, url] = pick(W.TIMELINE, n), who = pick(W.PEOPLE, n), eq = pick(W.EQUATIONS, n), credit = P[who.id];
    return h('div', { class: 'dcard tint sand lore noprint' }, eyebrow('Math lore of the day', '📜'),
      h('div', { class: 'dname big' }, when), h('p', {}, what, ' ', h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, 'Read more')),
      h('div', { class: 'lore2' },
        h('div', { class: 'mini' }, eyebrow('Mathematician of the day'),
          h('div', { class: 'mwho' }, credit && h('img', { src: `img/people/${who.id}.jpg`, alt: `Portrait of ${who.name}` }), h('div', {}, h('b', {}, who.name), h('div', { class: 'small muted' }, `${who.years} · ${who.place}`))),
          h('p', { class: 'small' }, who.did), credit && h('p', { class: 'muted pcred' }, BW.caption(who.id))),
        h('div', { class: 'mini' }, eyebrow('Equation of the day'), h('b', {}, eq.name), h('div', { class: 'meq' }, tex(eq.tex)), h('p', { class: 'small' }, eq.why))),
      h('a', { class: 'small', href: '#wonders' }, 'More in Wonders →'));
  }

  /* ---------------- build ---------------- */
  // The cards of the day sit in one closed row and are drawn the first time it opens, so the page starts fast.
  let shownDay = 0;
  function openToday() {
    const n = today(); if (shownDay === n) return; shownDay = n;
    document.getElementById('today').replaceChildren(problemCard(n), triviaCard(n), patternCard(n), loreCard(n), gameCard(), peopleCard(n));
  }
  document.getElementById('todayCard').addEventListener('toggle', (e) => { if (e.target.open) openToday(); });
  let built = 0;
  function build() {
    const n = today(); if (built === n) return;
    document.querySelectorAll('.banner.home').forEach((x) => x.remove());
    if (!built) { artBackground(); pictures(); }
    built = n; banner('solve'); document.body.classList.add('big');
  }
  let t; const later = () => { clearTimeout(t); t = setTimeout(build, 120); };
  window.addEventListener('resize', later);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) later(); }); // a new day
  if ('requestIdleCallback' in window) requestIdleCallback(build, { timeout: 1500 }); else setTimeout(build, 200);
})();
