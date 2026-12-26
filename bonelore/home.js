/* BoneLore on big screens (iPad, Mac and wide browser windows): a picture banner on every page, a greeting, and a
   column of "of the day" cards on the first page. Phones keep the simple layout, so nothing here is built for them
   until the window is wide enough. Everything is drawn or bundled; nothing loads from other sites. */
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
  // Banners use only portraits in the public domain. The line under each banner says who made them and links to them.
  const artLine = (ids) => { const own = [...new Set(ids)].filter((id) => P[id]); return own.length ? h('div', { class: 'muted pcred artline noprint' }, 'Portraits: ', own.flatMap((id, i) => [i ? ' · ' : '', BW.caption(id, true)]).flat()) : null; };
  const BANNERS = {
    solve: { tiles: ['golden', 'euler', 'mandelbrot', 'a^2+b^2=c^2', 'sunflower', 'lovelace', 'koch', 'noether', 'ulam', 'e^{i\\pi}+1=0', 'newton', 'lissajous', 'kovalevskaya', 'tiling'], more: ['gauss', 'collatz', '\\sqrt{2}\\approx 1.414', 'riemann', 'pascal', 'germain'] },
    practice: { eyebrow: 'Practice', tiles: ['tiling', 'germain', 'pascal', '3x+5=20', 'koch', 'x^2-9=0', 'gauss'], more: ['sunflower', 'descartes', '2x-7=11'] },
    watch: { eyebrow: 'Lessons', tiles: ['lissajous', 'mandelbrot', 'golden', 'sunflower', 'ulam', 'collatz', 'koch'], more: ['euler', 'tiling', 'pi'] },
    subjects: { eyebrow: 'Free textbooks', tiles: ['sunflower', 'newton', 'golden', 'a^2+b^2=c^2', '\\sin\\theta', 'banneker', 'F=ma'], more: ['gauss', 'lissajous', 'A=\\pi r^2'] },
    calculators: { eyebrow: 'Graphing help', tiles: ['lissajous', 'collatz', 'golden', 'y=x^2', 'pi', 'turing', 'y=\\sin x'], more: ['descartes', 'mandelbrot', 'y=2^x'] },
    wonders: { eyebrow: 'Free for everyone, always', tiles: ['mandelbrot', 'golden', 'noether', 'sunflower', 'e^{i\\pi}+1=0', 'archimedes', 'koch'], more: ['lovelace', 'ulam', 'riemann'] },
    game: { eyebrow: 'Game night', tiles: ['tiling', 'sunflower', 'koch', '7\\times 8', 'lissajous', '12\\div 4', 'golden'], more: ['pascal', '9\\times 9', 'collatz'] },
    research: { eyebrow: 'Trusted sources', tiles: ['euclid', 'pascal', 'agnesi', '\\zeta(s)', 'riemann', 'ulam', 'johnson'], more: ['cantor', 'golden', 'leibniz'] },
  };
  function banner(v) {
    const view = $('#v-' + v), b = BANNERS[v], home = v === 'solve';
    const h1 = $('h1', view).textContent, sub = $('p.muted', view).textContent;
    const hour = new Date().getHours(), hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const line = artLine(b.tiles.concat(v === 'wonders' ? Object.values(STRIPS).flat() : []));
    if (line) view.prepend(line);
    view.prepend(h('div', { class: 'banner noprint' + (home ? ' home' : '') }, h('div', { class: 'tiles' }, b.tiles.map(tile)),
      h('div', { class: 'btext' },
        h('div', { class: 'eyebrow' }, home ? new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) : b.eyebrow),
        h('div', { class: 'btitle', role: 'heading', 'aria-level': '1' }, home ? `${hello}, problem solver.` : h1),
        h('div', { class: 'bsub' }, home ? 'Type any problem and see every step.' : sub)),
      home && h('button', { class: 'btn bgo', type: 'button', onclick: solveToday }, "Solve today's problem")));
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

  /* ---------------- Wonders: a strip of pictures on each closed section ---------------- */
  const STRIPS = {
    'wn-patterns': ['sunflower', 'golden', 'koch', 'ulam'],
    'wn-equations': ['e^{i\\pi}+1=0', 'a^2+b^2=c^2', 'V-E+F=2'],
    'wn-people': ['lovelace', 'gauss', 'noether', 'euler'],
    'wn-history': ['euclid', '11,13,17', 'agnesi', '\\pi\\approx\\tfrac{355}{113}'],
  };

  /* ---------------- build ---------------- */
  const wide = window.matchMedia('(min-width:700px)');
  let built = 0;
  function daily(n) {
    document.querySelectorAll('.banner.home,#v-solve>.artline,.hwrap').forEach((x) => x.remove());
    banner('solve');
    const view = $('#v-solve');
    const cards = [problemCard(n), patternCard(n), triviaCard(n), loreCard(n), peopleCard(n), gameCard()];
    const deck = h('div', { class: 'hside' }, cards);
    const dots = cards.map((c, i) => h('button', { type: 'button', 'aria-label': `Card ${i + 1} of ${cards.length}`, onclick: () => deck.scrollTo({ left: c.offsetLeft - deck.offsetLeft, behavior: 'smooth' }) }, h('i')));
    const mark = () => { const at = Math.round(deck.scrollLeft / (deck.clientWidth || 1)); dots.forEach((d, i) => d.classList.toggle('on', i === at)); };
    deck.addEventListener('scroll', mark, { passive: true }); mark();
    view.append(h('aside', { class: 'hwrap noprint', 'aria-label': 'Today in BoneLore' }, deck, h('div', { class: 'hdots' }, dots)));
  }
  function build() {
    if (!wide.matches) return;
    const n = today(); if (built === n) return;
    if (!built) {
      Object.keys(BANNERS).filter((v) => v !== 'solve').forEach(banner);
      for (const [id, ids] of Object.entries(STRIPS)) $(`#${id}>summary`).prepend(h('div', { class: 'wstrip', 'aria-hidden': 'true' }, ids.map(tile)));
      // Everything already on the Solve page becomes the main column.
      const view = $('#v-solve'), main = h('div', { class: 'hmain' }); main.append(...view.childNodes); view.append(main);
    }
    if (!built) artBackground();
    built = n; daily(n); document.body.classList.add('big');
  }
  let t; const later = () => { clearTimeout(t); t = setTimeout(build, 120); };
  window.addEventListener('resize', later);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) later(); }); // a new day
  build();
})();
