// The Little side: the quiz games, stickers, tracing, colours, experiments, things to make, ideas and Play anywhere.
(() => {
  const B = Burrow, { h, rand, pick, between, shuffle, cap, say, speak, load, save, room, tiles, seg, back } = B, C = () => B.c;
  const col = n => B.rgb(C().colours[n]);
  const SHAPES = ['circle', 'square', 'triangle', 'rectangle', 'oval', 'star', 'heart', 'diamond'];
  const STAR = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 19 : 46, a = i * Math.PI / 5 - Math.PI / 2; return `${(50 + r * Math.cos(a)).toFixed(1)} ${(52 + r * Math.sin(a)).toFixed(1)}`; }).join('L');
  const PATHS = { circle: 'M50 6A44 44 0 1 1 49.9 6Z', square: 'M10 10H90V90H10Z', triangle: 'M50 8L94 90H6Z', rectangle: 'M4 24H96V76H4Z', oval: 'M50 20A46 30 0 1 1 49.9 20Z', star: `M${STAR}Z`, heart: 'M50 90C10 60 4 42 8 28C13 10 38 8 50 28C62 8 87 10 92 28C96 42 90 60 50 90Z', diamond: 'M50 4L88 50L50 96L12 50Z' };
  const svg = (d, fill) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 100 100'); s.innerHTML = `<path d="${d}" fill="${fill}"/>`; return s; };
  const T = { text: t => ['text', t], word: (e, w) => ['word', e, w], swatch: c => ['swatch', c], shape: (s, c) => ['shape', s, c], emojis: (e, n) => ['emojis', e, n] };
  const label = t => t[0] === 'text' ? t[1] : t[0] === 'word' ? t[2] : t[0] === 'swatch' ? t[1] : t[0] === 'shape' ? t[2] + ' ' + t[1] : t[2] + ' things';
  function face(t, count) {
    if (t[0] === 'text') return h('span.big', t[1]);
    if (t[0] === 'word') return h('span.wd', h('i', t[1]), h('b', t[2]));
    if (t[0] === 'swatch') return h('span.sw', { style: `background:${col(t[1])}` });
    if (t[0] === 'shape') return h('span.shp', svg(PATHS[t[1]], col(t[2])));
    const g = h('span.ems', { style: `--n:${t[2] <= 4 ? t[2] : t[2] <= 10 ? 5 : 7}` }); let n = 0;
    for (let i = 0; i < t[2]; i++) g.append(count ? h('button', { 'aria-label': 'Count this one', onclick: e => { if (e.currentTarget.classList.contains('hit')) return; e.currentTarget.classList.add('hit'); say(String(++n)); } }, t[1]) : h('i', t[1])); return g;
  }

  /* ---- making each question, by the app's rules ---- */
  const COUNT = ['🌰', '🐞', '🍓', '🐝', '🍃', '🐚', '🦋', '🌼'];
  const near = (n, top) => { const c = []; for (let i = Math.max(1, n - 3); i <= Math.max(top, n + 3); i++) if (i !== n) c.push(i); return shuffle([n, ...shuffle(c).slice(0, 2)]); };
  const R = (say, caption, card, options, answer, after) => ({ say, caption, card, options, answer, after });
  const make = {
    letters(level) {
      const all = C().letters, t = pick(all), mode = rand(level >= 1 ? 3 : 2);
      if (mode === 1) { const named = all.filter(x => x.letter !== 'X'), p = pick(named), cards = shuffle([p, ...shuffle(named.filter(x => x.letter !== p.letter)).slice(0, 2)]); return R(`Tap the picture that starts with ${p.letter}.`, `Which one starts with ${p.letter}?`, [T.text(p.letter)], cards.map(c => T.word(c.emoji, c.word)), cards.indexOf(p), `Yes! ${p.line}`); }
      const ls = shuffle([t, ...shuffle(all.filter(x => x !== t)).slice(0, level >= 3 ? 3 : 2)]), a = ls.indexOf(t), L = t.letter;
      if (mode === 2) return R(`This is big ${L}. Tap small ${L}.`, 'Tap the small letter that matches.', [T.text(L)], ls.map(x => T.text(x.letter.toLowerCase())), a, `Big ${L} and small ${L}. ${t.line}`);
      return R(`${t.line} Tap the letter ${L}.`, t.line, [T.word(t.emoji, t.word)], ls.map(x => T.text(x.letter)), a, `Yes! ${L}. ${t.line}`);
    },
    numbers(level) {
      const top = Math.min(20, 5 + level * 3), th = pick(COUNT), mode = rand(level >= 1 ? 4 : 2), opt = (n) => { const p = near(n, top); return [p.map(x => T.text(String(x))), p.indexOf(n)]; };
      if (mode === 3) { const f = between(1, Math.max(1, top - 3)), o = opt(f + 3); return R(`Count with me. ${f}, ${f + 1}, ${f + 2}. What comes next?`, 'What comes next?', [f, f + 1, f + 2, '?'].map(x => T.text(String(x))), ...o, `${f}, ${f + 1}, ${f + 2}, ${f + 3}.`); }
      if (mode === 1) { const m = Math.min(top, 10), a = between(1, m); let b = between(1, m); if (b === a) b = a === 1 ? 2 : a - 1; const more = rand(2), hi = Math.max(a, b), lo = Math.min(a, b); return R(`Tap the group with ${more ? 'more' : 'fewer'}.`, `Which group has ${more ? 'more' : 'fewer'}?`, [], [T.emojis(th, a), T.emojis(th, b)], a === (more ? hi : lo) ? 0 : 1, more ? `${hi} is more than ${lo}.` : `${lo} is fewer than ${hi}.`); }
      if (mode === 2) { const n = between(1, Math.max(2, top - 1)), o = opt(n + 1); return R(`Here are ${n}. What is one more than ${n}?`, `What is one more than ${n}?`, [T.emojis(th, n), T.text('+ 1')], ...o, `One more than ${n} is ${n + 1}.`); }
      const n = between(1, top), o = opt(n); return R('Count them. How many?', 'How many? Touch each one as you count.', [T.emojis(th, n)], ...o, `${n}. You counted ${n}.`);
    },
    shapes(level) {
      const s = shuffle(SHAPES), c = shuffle(Object.keys(C().colours)), mode = rand(level >= 1 ? 3 : 2);
      if (mode === 1) { const sw = shuffle(c.slice(0, 4)), w = c[0]; return R(`Tap ${w}.`, `Tap ${w}.`, [], sw.map(T.swatch), sw.indexOf(w), `That is ${w}.`); }
      if (mode === 2) { const [a, b, d] = [0, 1, 2].map(i => T.shape(s[i], c[i])), o = shuffle([a, b, d]); return R('Look at the pattern. What comes next?', 'What comes next?', [a, b, a, b, a], o, o.indexOf(b), `The ${c[1]} ${s[1]} comes next. The pattern goes on and on.`); }
      const t = T.shape(s[0], c[0]), o = shuffle([t, T.shape(s[0], c[1]), T.shape(s[1], c[0]), T.shape(s[2], c[2])]); return R(`Tap the ${c[0]} ${s[0]}.`, `Tap the ${c[0]} ${s[0]}.`, [], o, o.indexOf(t), `That is the ${c[0]} ${s[0]}.`);
    },
    experiments() {
      const t = pick(C().trials); if (t.say) return { ...t, say: t.say + ' What is your guess?' };
      const [e, n] = t._ || [];
      if (t.k === 'floatOrSink') return R(`I wonder. Will the ${n} float or sink? What is your guess?`, `Will the ${n} float or sink?`, [T.word(e, n)], [T.word('🛟', 'float'), T.word('⚓️', 'sink')], t.floats ? 0 : 1, t.floats ? `The ${n} floats. Things that are light for their size float.` : `The ${n} sinks. Things that are heavy for their size sink.`);
      if (t.k === 'magnet') return R(`I wonder. Will a magnet stick to the ${n}? What is your guess?`, `Will a magnet stick to the ${n}?`, [T.word('🧲', 'magnet'), T.word(e, n)], [T.word('🧲', 'it sticks'), T.word('✋', 'it does not stick')], t.sticksToIt ? 0 : 1, t.sticksToIt ? 'It sticks. Magnets pull on iron and steel.' : `It does not stick. Magnets pull on iron and steel, not on things like the ${n}.`);
      const o = ['orange', 'green', 'purple']; return R(`I wonder. What colour do ${e} and ${n} make? What is your guess?`, `What colour do ${e} and ${n} make?`, [T.swatch(e), T.text('+'), T.swatch(n)], o.map(T.swatch), o.indexOf(t.makes), `${cap(e)} and ${n} make ${t.makes}.`);
    },
    rhymes(level) {
      const all = C().rhymes, fam = shuffle(pick(all.filter(f => f.length > 1))), [a, m] = fam, others = shuffle(all.filter(f => !f.some(x => x[0] === a[0]))).slice(0, level >= 2 ? 3 : 2).map(pick), o = shuffle([m, ...others]);
      return R(`Which word rhymes with ${a[0]}?`, `Which word rhymes with ${a[0]}?`, [T.word(a[1], a[0])], o.map(x => T.word(x[1], x[0])), o.indexOf(m), `Yes! ${cap(a[0])} and ${m[0]} rhyme.`);
    }
  };
  const NAMES = { letters: 'Letters', numbers: 'Numbers', shapes: 'Shapes and colours', experiments: 'Little Experimenter', rhymes: 'Rhyme time' }, HREF = { letters: 'letters', numbers: 'numbers', shapes: 'shapes', experiments: 'guess', rhymes: 'rhymes' }, ORDER = Object.keys(NAMES);
  function quiz(game) {
    return (el, ctx) => {
      let right = 0, q = null; const dots = h('div.stepdots'), body = h('div.quiz'), head = h('div.row.top', dots, h('span.pill.flat', '⭐️ ', h('b', String(B.stars(game)))), B.vox(() => q && q.say)); el.append(head, body);
      const need = () => B.stars(game) === 0 ? 3 : 5;
      const paint = () => { dots.replaceChildren(...Array.from({ length: need() }, (_, i) => h('i' + (i < right ? '.on' : '')))); dots.setAttribute('role', 'img'); dots.setAttribute('aria-label', `${right} of ${need()} right`); };
      function ask() {
        let n = 0, prev = q && q.caption + JSON.stringify(q.card); do q = make[game](B.stars(game)); while (prev === q.caption + JSON.stringify(q.card) && ++n < 6);
        paint(); const cur = q, wide = q.options.some(o => o[0] === 'emojis');
        const opts = h('div.opts' + (wide ? '.wide2' : q.options.length === 4 ? '.four' : ''), q.options.map((o, i) => h('button.opt', { 'aria-label': label(o), onclick: e => answer(i, e.currentTarget) }, face(o))));
        const foot = h('div.foot', { 'aria-live': 'polite' });
        body.replaceChildren(h('button.ask1', { onclick: () => say(cur.say) }, h('span', q.caption), h('i', { 'aria-hidden': 'true' }, '🔊')), q.card.length ? h('div.card1' + (q.card.length > 3 ? '.many' : ''), q.card.map(t => face(t, game === 'numbers'))) : '', opts, foot); speak(q.say);
        function answer(i, b) {
          if (opts.dataset.done) return; if (i !== cur.answer) { b.classList.add('no'); b.disabled = true; speak('Try again.'); return; }
          opts.dataset.done = 1; b.classList.add('yes'); right++; paint(); foot.replaceChildren(h('p', cur.after), h('button.btn.go1', { onclick: next }, 'Next →')); speak(cur.after); foot.lastChild.focus({ preventScroll: true });
          foot.scrollIntoView({ block: 'nearest', behavior: B.calm ? 'auto' : 'smooth' });
        }
      }
      function next() {
        if (right < need()) return ask(); right = 0; const won = B.star(game), g2 = ORDER[(ORDER.indexOf(game) + 1) % ORDER.length];
        head.querySelector('b').textContent = B.stars(game); paint();
        body.replaceChildren(h('div.win', h('div.star', '⭐️'), h('h3', 'A new star!'), won ? h('p', h('span.st', won.emoji), ` and a new sticker: the ${won.name}`) : h('p', 'Well done.'), h('button.btn.go1', { onclick: ask }, 'Play again'), h('div.row', won && h('a.btn.quiet', { href: '#stickers' }, 'Sticker book'), h('a.btn.quiet', { href: '#' + HREF[g2] }, NAMES[g2]))));
        speak(won ? `A new star, and a new sticker! The ${won.name}.` : 'A new star! Well done.');
      }
      ask();
      el.append(h('div.row.end', game === 'shapes' && h('a.pill', { href: '#mix' }, '🎨 Mix colours'), h('a.pill', { href: '#stickers' }, '📒 Sticker book')));
    };
  }
  for (const g of ORDER) room(HREF[g], quiz(g));

  /* ---- sticker book ---- */
  room('stickers', (el, ctx) => {
    const all = B.stickers(), t = B.total(), won = all.slice(0, B.unlocked(t)); let placed = load('stickerbook', []);
    const scene = h('div.scene'), keep = () => save('stickerbook', placed), hint = h('p.soft', won.length ? 'Tap a sticker to put it in the scene. Drag it where you like, or tap it twice to take it off.' : 'Win a star to get your first sticker!');
    const draw = () => scene.replaceChildren(...placed.map(p => { const b = h('button.stk', { style: `left:${p.x * 100}%;top:${p.y * 100}%`, 'aria-label': p.name }, (all.find(s => s.name === p.name) || {}).emoji || '⭐️'); let moved = false;
      b.onpointerdown = e => { b.setPointerCapture(e.pointerId); moved = false; b.onpointermove = m => { const r = scene.getBoundingClientRect(); if (!moved && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 4) return; moved = true; p.x = Math.min(.95, Math.max(.05, (m.clientX - r.left) / r.width)); p.y = Math.min(.95, Math.max(.05, (m.clientY - r.top) / r.height)); b.style.left = p.x * 100 + '%'; b.style.top = p.y * 100 + '%'; }; b.onpointerup = b.onpointercancel = () => { b.onpointermove = null; if (moved) keep(); else speak(p.name); }; };
      b.ondblclick = () => { placed = placed.filter(x => x !== p); keep(); draw(); }; return b; }));
    el.append(h('div.row.top', h('span.pill.flat', `⭐️ ${t}`), h('span.pill.flat', `📒 ${won.length} of ${all.length}`), h('button.pill', { onclick: () => { if (placed.length && confirmTwice(event.currentTarget, 'Take them all off?')) { placed = []; keep(); draw(); } } }, 'Start over')), scene, hint,
      h('div.tray', won.map(s => h('button', { 'aria-label': s.name, onclick: () => { if (placed.length >= 40) return speak('Your scene is full.'); placed.push({ name: s.name, x: .2 + Math.random() * .6, y: .2 + Math.random() * .65 }); keep(); draw(); speak(s.name); } }, s.emoji)), Array.from({ length: Math.min(4, all.length - won.length) }, () => h('span', { 'aria-label': 'A sticker to win' }, '⭐️'))));
    draw();
  });
  // A second tap means yes, so a child can't clear something by accident.
  function confirmTwice(b, words) { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = b.dataset.was; return true; } b.dataset.was = b.textContent; b.dataset.sure = 1; b.textContent = words + ' Tap again'; setTimeout(() => { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = b.dataset.was; } }, 3000); return false; }
  B.sure = confirmTwice;

  /* ---- mixing paint, the way real paint mixes ---- */
  function toRYB([r, g, b]) { const w = Math.min(r, g, b); r -= w; g -= w; b -= w; const mg = Math.max(r, g, b); let y = Math.min(r, g); r -= y; g -= y; if (b > 0 && g > 0) { b /= 2; g /= 2; } y += g; b += g; const my = Math.max(r, y, b); if (my > 0) { const n = mg / my; r *= n; y *= n; b *= n; } return [r + w, y + w, b + w]; }
  function toRGB([r, y, b]) { const w = Math.min(r, y, b); r -= w; y -= w; b -= w; const my = Math.max(r, y, b); let g = Math.min(y, b); y -= g; b -= g; if (b > 0 && g > 0) { b *= 2; g *= 2; } r += y; g += y; const mg = Math.max(r, g, b); if (mg > 0) { const n = my / mg; r *= n; g *= n; b *= n; } return [r, g, b].map(v => Math.min(v + w, 1)); }
  function paintName([r, g, b]) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, s = mx ? d / mx : 0; let deg = d === 0 ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; deg *= 60;
    if (s < .15) return mx > .9 ? 'white' : mx < .22 ? 'black' : mx > .65 ? 'light grey' : mx < .4 ? 'dark grey' : 'grey';
    let n = deg < 14 || deg >= 345 ? (s < .5 && mx > .75 ? 'pink' : 'red') : deg < 50 && s < .55 && mx < .85 ? 'brown' : deg < 42 ? (mx < .62 ? 'brown' : 'orange') : deg < 70 ? (mx < .5 ? 'brown' : 'yellow') : deg < 165 ? 'green' : deg < 200 ? 'blue green' : deg < 255 ? 'blue' : deg < 318 ? (s < .45 && mx > .8 ? 'pink' : 'purple') : 'pink';
    if (n === 'brown') return mx < .3 ? 'dark brown' : mx > .68 ? 'light brown' : 'brown'; if (n === 'pink') return mx < .3 ? 'dark pink' : n; return mx < .56 ? 'dark ' + n : s < .45 && mx > .8 ? 'light ' + n : n;
  }
  function mix(a, b) { const A = a.slice(0, 3).map(v => v / 255), Z = b.slice(0, 3).map(v => v / 255), x = toRYB(A), y = toRYB(Z), m = x.map((v, i) => (v + y[i]) / 2); let o = toRGB(m); const mud = Math.max(0, Math.min(...m) - (Math.min(...x) + Math.min(...y)) / 2), aim = (Math.max(...A) + Math.max(...Z)) / 2 * (1 - .9 * mud), top = Math.max(...o); if (top > 0) o = o.map(v => Math.min(v * aim / top, 1)); return [...o.map(v => Math.round(v * 255)), paintName(o)]; }
  B.mix = mix;
  room('mix', (el, ctx) => {
    const P = C().palettes, T1 = { paints: 'Paints', rainbow: 'Rainbow', nature: 'Nature', skin: 'Skin tones' }; let set = load('mixset', 'paints'), made = load('made', []), first = null;
    const line = h('p.line1', { 'aria-live': 'polite' }, 'Drag one colour onto another, or tap two colours.'), pots = h('div.pots'), mine = h('div.pots'); const tell = t => { line.textContent = t; speak(t); };
    const all = () => [...pots.children, ...mine.children].filter(x => x.paint);
    function join(a, b) { const n = mix(a, b); made = [n, ...made].slice(0, 12); save('made', made); first = null; draw(); mine.firstChild.classList.add('new'); tell(`${cap(a[3])} and ${b[3]} make ${n[3]}!`); }
    function pot(p) {
      const b = h('button.pot', { style: `background:${B.rgb(p)}`, 'aria-label': p[3] }); b.paint = p; let drag = false;
      b.onclick = () => { if (drag) return; if (first && first !== b) join(first.paint, p); else if (first === b) { b.classList.remove('sel'); first = null; } else { first = b; b.classList.add('sel'); tell(`${cap(p[3])}. Now tap another colour.`); } };
      b.onpointerdown = e => { drag = false; const x = e.clientX, y = e.clientY; b.setPointerCapture(e.pointerId); b.onpointermove = m => { if (!drag && Math.hypot(m.clientX - x, m.clientY - y) < 7) return; drag = true; b.style.transform = `translate(${m.clientX - x}px,${m.clientY - y}px) scale(1.1)`; b.classList.add('air'); };
        b.onpointerup = b.onpointercancel = m => { b.onpointermove = null; b.style.transform = ''; b.classList.remove('air'); if (!drag) return; const t = all().find(o => { if (o === b) return false; const r = o.getBoundingClientRect(); return m.clientX > r.left - 8 && m.clientX < r.right + 8 && m.clientY > r.top - 8 && m.clientY < r.bottom + 8; }); if (t) join(p, t.paint); setTimeout(() => drag = false, 0); }; };
      return b;
    }
    const draw = () => { pots.replaceChildren(...P[set].map(pot)); mine.replaceChildren(...(made.length ? made.map(pot) : [h('p.soft', 'New colours land here, and you can trace with them too.')])); };
    el.append(h('div.row.top', B.seg('Palette', Object.entries(T1), set, k => { set = k; save('mixset', k); first = null; draw(); tell(T1[k]); }), B.vox(() => line.textContent)), line, pots, h('div.row', h('h3', '✨ Your new colours'), h('button.pill', { onclick: () => { made = []; save('made', made); draw(); tell('Start over. Drag one colour onto another.'); } }, 'Start over')), mine, h('div.row.end', h('a.pill', { href: '#trace' }, '✏️ Trace with them')));
    draw();
  });

  /* ---- tracing ---- */
  const LINES = { across: 'straight lines across', down: 'straight lines down', slanted: 'slanted lines', zigzag: 'zigzags', waves: 'waves', loops: 'loops', cross: 'a cross' }, LANG = { 'en-US': ['English', 'english'], 'es-MX': ['Español', 'spanish'], 'fr-FR': ['Français', 'french'], 'de-DE': ['Deutsch', 'german'], 'it-IT': ['Italiano', 'italian'], 'pt-BR': ['Português', 'portuguese'] };
  const NUM = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
  function lineGuide(kind, x0, y0, w, H) {
    const p = new Path2D(), M = (x, y) => p.moveTo(x0 + x, y0 + y), L = (x, y) => p.lineTo(x0 + x, y0 + y);
    if (kind === 'across') for (let r = 1; r <= 3; r++) { M(0, H * r / 4); L(w, H * r / 4); }
    if (kind === 'down') for (let c = 1; c <= 4; c++) { M(w * c / 5, 0); L(w * c / 5, H); }
    if (kind === 'slanted') for (let c = 0; c < 4; c++) { M(w * c / 4, H); L(w * (c + 1) / 4, 0); }
    if (kind === 'zigzag') for (let r = 0; r < 2; r++) { const t = H * (.1 + .5 * r), b = t + H * .3; M(0, b); for (let s = 1; s <= 6; s++) L(w * s / 6, s % 2 ? t : b); }
    if (kind === 'waves') for (let r = 0; r < 2; r++) { const m = H * (.25 + .5 * r), a = H * .28; M(0, m); for (let s = 0; s < 4; s++) p.quadraticCurveTo(x0 + w * (s + .5) / 4, y0 + m + (s % 2 ? a : -a), x0 + w * (s + 1) / 4, y0 + m); }
    if (kind === 'loops') { const r = Math.min(w / 8, H / 4); for (let i = 0; i < 3; i++) { const cx = w * (.2 + .3 * i); M(cx + r, H / 2); p.ellipse(x0 + cx, y0 + H / 2, r, r * 1.5, 0, 0, 7); } }
    if (kind === 'cross') { M(w / 2, 0); L(w / 2, H); M(0, H / 2); L(w, H / 2); } return p;
  }
  room('trace', (el, ctx) => {
    let set = 'letters', at = 0, word = load('myword', ''), lang = load('tracelang', 'en-US'), inside = load('traceinside', true), ink = col('blue'), strokes = [], cur = null;
    const items = () => set === 'letters' ? C().letters.flatMap(c => [{ g: c.letter + c.letter.toLowerCase(), t: `${c.letter} ${c.letter.toLowerCase()}  ${c.emoji} ${c.word}`, s: `${c.letter}. ${c.line}` }, { g: c.word, t: `${c.emoji} ${c.word}`, s: c.word }]) : set === 'words' ? C().words.map(w => { const x = w[LANG[lang][1]]; return { g: x, t: `${w.emoji} ${x}` + (lang === 'en-US' ? '' : `  ·  ${w.english}`), s: x, l: lang }; }) : set === 'numbers' ? NUM.map((n, i) => ({ g: String(i), t: n, s: n })) : set === 'shapes' ? SHAPES.map(s => ({ shape: s, t: s, s })) : set === 'lines' ? Object.entries(LINES).map(([k, n]) => ({ line: k, t: n, s: n })) : word.trim() ? [{ g: word.trim(), t: word.trim(), s: word.trim() }] : [];
    const item = () => { const l = items(); return l[Math.min(at, l.length - 1)]; };
    const cv = h('canvas.board', { 'aria-label': 'Trace here with a finger or the mouse' }), x = cv.getContext('2d'), layer = document.createElement('canvas'), lx = layer.getContext('2d'), title = h('button.ask1', { onclick: () => { const i = item(); if (i) say(i.s, { lang: i.l }); } }), extra = h('div'), sizes = h('div.crayons'); let W = 0, H = 0, d = 1;
    const guide = (c, band) => {   // band: the wide shape that keeps the crayon inside; otherwise the dotted guide
      const i = item(); if (!i) return; c.save(); c.lineCap = c.lineJoin = 'round'; c.fillStyle = band ? '#000' : '#C9D9E6'; c.strokeStyle = band ? '#000' : '#9FB9CE'; const pad = 34;
      if (i.g) { let f = H * .78; const font = s => `800 ${s}px ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",Nunito,"BL Sans",system-ui,sans-serif`; c.font = font(f); const w = c.measureText(i.g).width; if (w > W - 30) f *= (W - 30) / w; c.font = font(f); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const m = c.measureText(i.g), y = H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; c.fillText(i.g, W / 2, y); if (band) { c.lineWidth = Math.max(8, f * .05); c.strokeText(i.g, W / 2, y); } else { c.lineWidth = 2; c.setLineDash([2, 7]); c.strokeStyle = '#4E7898'; c.strokeText(i.g, W / 2, y); } }
      else { c.lineWidth = band ? 46 : 10; if (!band) c.setLineDash([2, 22]); if (i.line) c.stroke(lineGuide(i.line, pad, pad, W - 2 * pad, H - 2 * pad)); else { const k = Math.min(W, H) - 2 * pad, p = new Path2D(); p.addPath(new Path2D(PATHS[i.shape]), new DOMMatrix([k / 100, 0, 0, k / 100, (W - k) / 2, (H - k) / 2])); c.stroke(p); } } c.restore();
    };
    function draw() {
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); guide(x, false); lx.setTransform(d, 0, 0, d, 0, 0); lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, W, H); lx.lineCap = lx.lineJoin = 'round';
      for (const s of [...strokes, ...(cur ? [cur] : [])]) { lx.strokeStyle = s.c; lx.lineWidth = s.w; lx.beginPath(); s.p.forEach(([a, b], i) => i ? lx.lineTo(a * W, b * H) : lx.moveTo(a * W, b * H)); if (s.p.length === 1) lx.lineTo(s.p[0][0] * W + .1, s.p[0][1] * H); lx.stroke(); }
      if (inside) { lx.globalCompositeOperation = 'destination-in'; const m = document.createElement('canvas'); m.width = layer.width; m.height = layer.height; const mx = m.getContext('2d'); mx.setTransform(d, 0, 0, d, 0, 0); guide(mx, true); lx.setTransform(1, 0, 0, 1, 0, 0); lx.drawImage(m, 0, 0); }
      x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(layer, 0, 0);
    }
    const size = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = layer.width = W * d; cv.height = layer.height = H * d; draw(); };
    const clear = () => { strokes = []; cur = null; draw(); }, show = () => { const i = item(); title.replaceChildren(h('span', i ? i.t : 'Type a word above'), i ? h('i', { 'aria-hidden': 'true' }, '🔊') : ''); nav.hidden = items().length < 2; clear(); };
    const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }; let due = 0; const soon = () => { if (!due) due = requestAnimationFrame(() => { due = 0; draw(); }); };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); cur = { c: ink, w: Math.max(18, Math.min(W, H) * .07), p: [pt(e)] }; soon(); }; cv.onpointermove = e => { if (!cur) return; (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(m => cur.p.push(pt(m))); soon(); }; cv.onpointerup = cv.onpointercancel = () => { if (cur) strokes.push(cur); cur = null; };
    const tools = () => { extra.replaceChildren(); if (set === 'words') extra.append(B.seg('Language', Object.entries(LANG).map(([k, v]) => [k, v[0]]), lang, k => { lang = k; save('tracelang', k); show(); })); if (set === 'word') { const i = h('input', { value: word, maxLength: 14, placeholder: 'Type a name or a word', autocomplete: 'given-name', 'aria-label': 'My word', oninput: () => { word = i.value.slice(0, 14); save('myword', word); show(); } }); extra.append(i); } };
    const crayons = () => { const list = ['blue', 'red', 'green', 'purple', 'orange', 'black'].map(n => [col(n), n]).concat(load('made', []).slice(0, 6).map(p => [B.rgb(p), p[3]])); sizes.replaceChildren(...list.map(([c, n]) => h('button', { style: `--c:${c}`, 'aria-label': n, 'aria-pressed': c === ink, onclick: () => { ink = c; crayons(); } })), h('button.pill', { onclick: clear }, 'Rub out'), h('a.pill', { href: '#mix' }, '🎨 Mix')); };
    const nav = h('div.row.nav2', h('button.btn.quiet', { onclick: () => { const n = items().length; at = (at + n - 1) % n; show(); speak(item().s); } }, '← Back'), h('button.btn', { onclick: () => { at = (at + 1) % items().length; show(); speak(item().s); } }, 'Next →'));
    const lock = h('button.pill', { onclick: () => { inside = !inside; save('traceinside', inside); paint(); draw(); } }), paint = () => { lock.textContent = inside ? '✅ Inside the lines' : '✏️ Free hand'; lock.setAttribute('aria-pressed', inside); }; paint();
    el.append(B.seg('What to trace', [['letters', 'Letters'], ['words', 'Words'], ['numbers', 'Numbers'], ['shapes', 'Shapes'], ['lines', 'Lines'], ['word', 'My word']], set, k => { set = k; at = 0; tools(); show(); }), extra, title, cv, sizes, h('div.row', lock, B.vox(() => item() && item().s)), nav);
    const ro = new ResizeObserver(size); ro.observe(cv); ctx.off(() => ro.disconnect()); crayons(); tools(); show(); document.fonts && document.fonts.ready.then(() => ctx.alive() && draw());
  });

  /* ---- experiments and things to make ---- */
  room('experiments', (el, ctx) => {
    let done = new Set(load('experiments', [])); const keep = () => save('experiments', [...done]);
    function list() { ctx.title('Science experiments'); ctx.top(); el.replaceChildren(h('p', 'Twenty experiments to do at the kitchen table. I wonder, I guess, I try, I tell.'), h('div.note', h('b', '✋ Safety'), h('p', C().safety)), h('p.pill.flat', `⭐️ ${done.size} of ${C().experiments.length} done`), tiles(C().experiments.map(x => ({ e: x.emoji, t: x.title, d: done.has(x.id) ? '⭐️ done' : `Experiment ${x.id}`, go: () => one(x) })))); }
    function one(x) {
      ctx.title(x.title); ctx.top(); const blk = (t, ...k) => h('div.blk', h('h3', t), ...k), g = h('div.row'), why = h('button.pill', { onclick: () => why.replaceWith(h('p', x.why)) }, '👁 Show the reason');
      g.append(...x.guesses.map(t => h('button.pill', { onclick: e => { [...g.children].forEach(b => b.removeAttribute('aria-pressed')); e.currentTarget.setAttribute('aria-pressed', true); } }, t)));
      const mark = h('button.btn', { onclick: () => { if (done.has(x.id)) done.delete(x.id); else { done.add(x.id); B.party(); B.chime(); } keep(); paint(); } }), paint = () => mark.textContent = done.has(x.id) ? '⭐️ We did this one' : '☆ Mark as done'; paint();
      el.replaceChildren(back('All experiments', list), h('div.xhead', h('i', x.emoji), h('span', h('small', `Experiment ${x.id}`), h('b', x.title))), blk('I wonder', h('p', x.wonder, ' ', B.sayBtn(x.wonder))), blk('You need', h('p', x.need)), blk('I guess', h('p', 'Guess before anything is touched. A guess is never wrong.'), g), blk('I try', h('ol', x.steps.map(s => h('li', s, ' ', B.sayBtn(s))))), blk('I tell', h('p', 'What happened? Why do you think so? Was my guess right?'), h('p', 'Draw what happened, and let a grown-up write down your exact words.')), blk('For the grown-up: why', why), mark);
    }
    list();
  });
  room('make', (el, ctx) => {
    const all = C().make;
    function list() { ctx.title('🔨 Make it'); ctx.top(); el.replaceChildren(h('div.note', h('b', '✋ Safety'), h('p', C().makeSafety)), tiles(all.map(x => ({ e: x.emoji, t: x.title, go: () => one(x) })))); }
    function one(x) { ctx.title(x.title); ctx.top(); const extra = Object.entries(x).filter(([k, v]) => typeof v === 'string' && !['id', 'title', 'emoji', 'need'].includes(k)); el.replaceChildren(back('All projects', list), h('div.xhead', h('i', x.emoji), h('span', h('b', x.title))), h('div.blk', h('h3', 'You need'), h('p', x.need)), h('div.blk', h('h3', 'What to do'), h('ol', x.steps.map(s => { const t = typeof s === 'string' ? s : s.text || s._ || Object.values(s).find(v => typeof v === 'string'); return h('li', s.grownUp && h('b.gu', 'Grown-up’s job: '), (s.emoji ? s.emoji + ' ' : '') + t, ' ', B.sayBtn(t)); }))), extra.map(([k, v]) => h('div.blk', h('h3', { why: 'Why it works', tip: 'Tip', safety: 'Stay safe', play: 'Play with it', idea: 'Try this too' }[k] || cap(k)), h('p', v)))); }
    list();
  });

  /* ---- the idea box ---- */
  room('idea', (el, ctx) => {
    let ideas = load('ideas', []); const list = h('div.ideas'), box = h('textarea', { rows: 2, maxLength: 400, placeholder: 'Type or say your idea', 'aria-label': 'My idea' });
    const draw = () => { const r = [...ideas].sort((a, b) => b.votes - a.votes || b.date - a.date); list.replaceChildren(...(r.length ? [h('div.row', h('b', `💡 ${r.length}`), h('small', 'Tap a heart to vote'))] : [h('p.soft', 'Your ideas will sit here.')]), ...r.map((x, i) => h('div.idea', h('i', !i && x.votes ? '👑' : '💡'), h('button', { onclick: () => say(x.text) }, x.text), h('button.heart', { 'aria-label': 'Vote', onclick: () => { x.votes++; save('ideas', ideas); draw(); } }, `❤️ ${x.votes}`), h('button.bin', { 'aria-label': 'Take this idea away', onclick: e => { if (B.sure(e.currentTarget, 'Away?')) { ideas = ideas.filter(y => y !== x); save('ideas', ideas); draw(); } } }, '✕')))); };
    el.append(h('h3', 'What game should we make?'), box, h('button.btn.go1', { onclick: () => { const t = box.value.trim(); if (!t) return box.focus(); ideas.push({ text: t, votes: 0, date: Date.now() }); save('ideas', ideas); box.value = ''; draw(); B.chime(); } }, '💡 Keep my idea'), list, h('p.soft', 'Ideas are kept only in this browser and are never sent to anyone.')); draw();
  });

  /* ---- Play anywhere: games called out loud ---- */
  function caller(ctx) { let turn = 0, t = 0; const after = (s, f) => { const m = turn; clearTimeout(t); t = setTimeout(() => m === turn && f(), s * 1000); }; const me = { say(w, next) { turn++; const m = turn; if (B.sound()) say(w).then(ok => ok && m === turn && next && next()); else if (next) after(w.length / 14 + .4, next); }, wait(s, f) { turn++; after(s, f); }, stop() { turn++; clearTimeout(t); B.hush(); } }; ctx.off(() => me.stop()); let lock; if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { lock = l; if (!ctx.alive()) l.release(); }).catch(() => {}); ctx.off(() => lock && lock.release().catch(() => {})); return me; }
  const stage = (pic, words, c, again) => h('button.stage', { style: `--c:${c || '#1F78B8'}`, onclick: again }, pic.nodeType ? pic : h('i', pic), h('b', words));
  const big = (t, go, c) => h('button.btn.wide', { onclick: go, style: c ? `background:${c}` : null }, t);
  const SOIL = '#8A5A34', BERRY = '#C4284A', LEAF = '#1C7638', older = () => document.documentElement.classList.contains('big');
  room('play', el => el.append(h('p', 'Pick a game, then put this where everyone can hear it.'), h('div.row', B.vox('Play anywhere. Pick a game.')), tiles([['kick-the-can', '🥫', 'Kick the can', 'Outside, with three or more'], ['simon-says', '🙋', 'Simon says', 'Anywhere you can stand up'], ['i-see-something', '👀', 'I see something', 'At home, outside or in the car'], ['story-in-turns', '📖', 'Story in turns', 'Sitting together, two or more']].map(([a, e, t, d]) => ({ href: '#' + a, e, t, d })))));
  room('kick-the-can', (el, ctx) => {
    const c = caller(ctx); let top = 10, found = 0; const foundSay = n => n === 1 ? 'One found. Stand by the can.' : `${n} found. Stand by the can.`, ready = 'Ready or not, here I come!', free = 'The can is kicked! Everyone is free. Run and hide again!';
    const rules = () => el.replaceChildren(h('div.row', B.vox()), h('div.note', h('p', '👨‍👧 Play on grass with a grown-up watching, away from cars. Use a soft plastic bottle or a ball in place of a metal can.')), h('div.steps', C().can.map(s => h('button', { onclick: () => c.say(s.text) }, h('i', s.emoji), s.text))), B.seg('Count to', [[10, 'Count to 10'], [20, 'Count to 20']], top, n => top = n), big('▶ Hide! Start counting', () => count(1)));
    const count = n => { found = 0; if (n > top) { seek(); return c.say(ready); } el.replaceChildren(h('div.count', String(n)), big('■ Stop', () => { c.stop(); rules(); }, BERRY)); c.say(String(n), () => c.wait(.45, () => count(n + 1))); };
    const seek = kicked => { const w = kicked ? free : found ? foundSay(found) : ready; el.replaceChildren(stage(kicked ? '🎉' : found ? '🥫' : '🏃', w, LEAF, () => c.say(w)), ...(kicked ? [big('▶ Hide! Count again', () => count(1))] : [big('👀 I found someone', () => { found++; seek(); c.say(foundSay(found)); }, '#1F78B8'), big('🏃 The can is kicked!', () => { found = 0; seek(true); c.say(free); B.party(); }, BERRY)]), big('Everyone is found', () => { rules(); c.say('Everyone is found! Who wants to be the seeker now?'); }, SOIL)); };
    rules();
  });
  room('simon-says', (el, ctx) => {
    const c = caller(ctx), how = 'Do the move when you hear Simon says. If you do not hear Simon says, stay still!', caught = 'Simon did not say that! Did you move? Have a giggle and keep playing.', over = 'Well played, everyone! Now somebody else is Simon.';
    if (!B.sound()) el.dataset.quiet = 1;
    const ready = () => el.replaceChildren(h('div.row', B.vox(how)), stage('🙋', how, null, () => c.say(how)), big('▶ Start', start));
    function start() { const tricks = new Set(); for (const s of shuffle([2, 3, 4, 5, 6, 7, 8, 9])) if (tricks.size < (older() ? 4 : 2) && !tricks.has(s - 1) && !tricks.has(s + 1)) tricks.add(s); const calls = shuffle(C().simon).slice(0, 10).map(([e, m], i) => ({ e, simon: !tricks.has(i), say: tricks.has(i) ? cap(m) + '.' : `Simon says, ${m}.` })); call(calls, 0); }
    const face1 = (e, w, i, col) => el.replaceChildren(stage(e, w, col), h('progress', { max: 10, value: i + 1 }), big('■ Stop', () => { c.stop(); ready(); }, BERRY));
    function call(l, i) { if (i >= l.length) return end(); face1(l[i].e, l[i].say, i); c.say(l[i].say, () => c.wait(older() ? 2.5 : 4.5, () => { if (l[i].simon) return call(l, i + 1); face1('😄', caught, i, '#A86A00'); c.say(caught, () => c.wait(.8, () => call(l, i + 1))); })); }
    function end() { let m = pick(C().simon); const idea = h('button.pill'), show = () => idea.textContent = `🔀 ${m[0]} Simon says, ${m[1]}`; idea.onclick = () => { m = pick(C().simon.filter(x => x !== m)); show(); c.say(`You could say: Simon says, ${m[1]}.`); }; show(); el.replaceChildren(stage('🎉', over, null, () => c.say(over)), h('p', 'An idea for the new Simon'), idea, big('↻ Play again', start)); c.say(over); }
    ready();
  });
  room('i-see-something', (el, ctx) => {
    const c = caller(ctx), P = { home: ['🏠 Home', ['red', 'blue', 'yellow', 'green'], ['circle', 'square', 'rectangle'], [['🧸', 'soft'], ['🚪', 'that opens and shuts'], ['💡', 'that gives light'], ['🥄', 'you use to eat'], ['📏', 'taller than you'], ['🐭', 'smaller than your hand']]], outside: ['🌳 Outside', ['green', 'blue', 'yellow'], ['circle'], [['🍃', 'that moves in the wind'], ['🌱', 'that grows'], ['🪨', 'hard'], ['📏', 'much taller than you'], ['🐜', 'very, very small'], ['🪶', 'light like a feather'], ['☁️', 'up in the sky'], ['👂', 'that makes a sound']]], car: ['🚗 Car', ['red', 'blue', 'green'], ['circle', 'rectangle'], [['🛞', 'with wheels'], ['🪧', 'with words on it'], ['🔢', 'with numbers on it'], ['🌳', 'that grows'], ['☁️', 'up in the sky'], ['🚦', 'that lights up']]] };
    const cheers = ['You found it! Tell everyone what it is.', 'Good looking! What did you find?', 'Sharp eyes! Say what you found.'], yours = 'Now it is your turn. Find something, keep it secret, and say: I see, with my little eye.'; let where = load('spy', 'home'), deck = [], finds = 0, last = null; const body = h('div.room-play');
    const deal = () => { const [, cs, ss, ps] = P[where]; deck = shuffle([...cs.map(n => [face(['swatch', n]), n]), ...ss.map(s => [face(['shape', s, 'blue']), `shaped like a ${s}`]), ...ps, ...(older() ? ['B', 'C', 'S', 'T', 'P'].map(l => [l, `that starts with ${l}`]) : [])]); if (deck[0][1] === last) deck.push(deck.shift()); };
    const show = () => { const [p, t] = deck[0], w = `I see, with my little eye, something ${t}.`; last = t; body.replaceChildren(stage(p, w, null, () => c.say(w)), big('👀 Found it!', () => { finds++; const ch = cheers[finds % 3]; B.party(); body.replaceChildren(stage('🎉', ch, LEAF, () => c.say(ch)), big('Next →', next)); c.say(ch); }), big('🔀 Something else', draw, SOIL)); c.say(w); };
    const draw = () => { deck.shift(); if (!deck.length) deal(); show(); }, next = () => { if (finds % 3 === 0) { body.replaceChildren(stage('🕵️', yours, null, () => c.say(yours)), big('Next →', draw)); c.say(yours); } else draw(); };
    el.append(h('div.row.top', B.seg('Where are you?', Object.entries(P).map(([k, v]) => [k, v[0]]), where, k => { where = k; save('spy', k); deal(); show(); }), B.vox()), body); deal(); show();
  });
  room('story-in-turns', (el, ctx) => {
    const c = caller(ctx), all = C().players, theEnd = 'The end! What a story. Can you tell it again with the pictures?', who = 'Who is playing? Everyone taps one animal.'; let on = all.slice(0, 2), turns = [];
    const strip = n => h('div.strip', turns.slice(0, n).map(t => h('i', t.e)));
    const choose = () => { const go = big(on.length < 2 ? 'Pick two or more' : '📖 Start the story', begin); go.disabled = on.length < 2; el.replaceChildren(h('div.row', B.vox(who)), h('h3', who), tiles(all.map(p => ({ e: p.emoji, t: p.name, on: on.includes(p), go: () => { const was = on.includes(p); on = was ? on.filter(x => x !== p) : [...on, p]; choose(); c.say(was ? `Bye, ${p.name}.` : `Hello, ${p.name}!`); } })), 'three'), go, h('p.soft', 'The story stays with you. BurrowLore does not record it.')); };
    function begin() { const K = C(), s = shuffle(K.surprises), p = pick(K.places), a = pick(K.heroes), t = pick(K.things), next = x => [x[0], `${x[1]} What happens next?`]; const parts = [[p[0], `Start like this. ${p[1]}... What can you see there?`], [a[0], `Along comes ${a[1]}. What is their name?`], [t[0], `They find ${t[1]}. What do they do with it?`], next(s[0])], want = Math.max(on.length * 2, 8); parts.push(...s.slice(1, 1 + Math.max(0, want - 5)).map(next), ['🌟', 'How does the story end?']); turns = parts.map(([e, ask], i) => ({ p: on[i % on.length], e, ask })); go(0); }
    function go(i) { if (i >= turns.length) { el.replaceChildren(stage('📖', theEnd, '#A86A00', () => c.say(theEnd)), strip(99), big('↻ A new story', begin), big('Change who is playing', () => { c.stop(); choose(); }, SOIL)); return c.say(theEnd); } const t = turns[i], w = `${t.p.name}, your turn. ${t.ask}`; el.replaceChildren(h('div.turn', h('i', t.p.emoji), `${t.p.name}'s turn`), stage(t.e, t.ask, LEAF, () => c.say(w)), big(i + 1 < turns.length ? 'Pass it on →' : 'The end →', () => go(i + 1)), strip(i)); c.say(w); }
    choose();
  });
})();
