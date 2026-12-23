// Look after the Earth: eleven small games, the cards about real things, and the visitors to the roses.
(() => {
  const B = Burrow, { h, pick, between, shuffle, cap, rand, say, speak, tiles, back } = B, C = () => B.c, img = (n, alt = '') => h('img', { src: `${B.BASE}img/play/${n}.webp`, alt, loading: 'lazy' });
  const ANIMALS = ['bee', 'tamarin', 'rhino', 'vulture', 'stork', 'bilby', 'tortoise'];
  const called = id => C().called[id] || C().earth.title[id].toLowerCase();
  const G = {};
  B.room('earth', (el, ctx) => {
    let timers = []; ctx.off(() => timers.forEach(clearInterval));
    function hub() {
      timers.forEach(clearInterval); timers = []; ctx.title('🌿 Look after the Earth'); ctx.top(); const K = C(), extra = { 'Animals and nature': [{ e: '🦋', t: 'Who visits the roses?', go: visitors }], Weather: [{ e: '📖', t: 'Weather book', href: '#weather' }], 'Clean energy': [] };
      el.replaceChildren(h('div.row', B.vox('Look after the Earth. Pick a game.')), ...K.earthGroups.flatMap(([n, l]) => [h('h3', n), tiles(l.map(g => ({ e: K.earthEmoji[g], t: K.earthTitle[g], go: () => play(g) })).concat(extra[n] || []))]), h('h3', 'Meet the real thing'), tiles(Object.keys(K.earth.title).map(id => ({ ...(K.emoji[id] ? { e: K.emoji[id] } : { img: 'eco-' + id }), t: K.earth.title[id], go: () => card(id) })), 'pics'));
    }
    function card(id) { const K = C(), g = K.earth.game[id], home = K.homes[id]; ctx.title(K.earth.title[id]); ctx.top(); el.replaceChildren(back('Look after the Earth', hub), K.emoji[id] ? h('div.pic.em', K.emoji[id]) : h('div.pic', img('eco-' + id, K.earth.title[id])), K.earth.risk[id] && h('span.risk', K.earth.risk[id]), h('div.saybox', h('p', K.earth.fact[id]), B.sayBtn(K.earth.fact[id])), home && h('p.soft', `Home: ${K.habitat[home]}, ${K.land[home]}`), g && h('button.btn', { onclick: () => play(g) }, `Play: ${K.earthTitle[g]}`)); speak(`${K.earth.title[id]}. ${K.earth.fact[id]}`); }
    function visitors() { ctx.title('Who visits the roses?'); ctx.top(); const im = { letters: 'letters', numbers: 'numbers', shapes: 'shapes', experimenter: 'experimenter', trace: 'trace', science: 'science' }; el.replaceChildren(back('Look after the Earth', hub), h('div.tiles.pics', Object.entries(C().visitors).map(([k, [n, f]]) => h('button.tl', { onclick: () => say(`${n}. ${f}`) }, h('img', { src: `${B.BASE}img/app/bug-${im[k]}.jpg`, alt: '' }), h('b', n), h('small', f))))); }
    function play(g) {
      timers.forEach(clearInterval); timers = []; ctx.title(C().earthTitle[g]); ctx.top(); const line = h('p.line1', { 'aria-live': 'polite' }), board = h('div.eboard'), end = h('div'); let won = false;
      const talk = { tell: w => { line.textContent = w; speak(w); }, say: speak, every: (ms, f) => { const t = setInterval(f, ms); timers.push(t); return t; }, win: w => { if (won) return; won = true; const s = B.star('earth'); line.textContent = '⭐️ ' + w; board.inert = true; end.replaceChildren(h('div.row', h('button.btn', { onclick: () => play(g) }, 'Play again'), h('button.btn.quiet', { onclick: hub }, 'More games')), s ? h('p', `${s.emoji} A new sticker: the ${s.name}`) : ''); speak(w); } };
      el.replaceChildren(h('div.row.top', back('More games', hub), B.vox(() => line.textContent.replace('⭐️ ', ''))), line, end, board); G[g](board, talk);
    }
    hub();
  });
  const dots = n => { const d = h('div.stepdots'); d.set = k => d.replaceChildren(...Array.from({ length: n }, (_, i) => h('i' + (i < k ? '.on' : '')))); d.set(0); return d; };
  const etile = (pic, title, go) => h('button.etile', { onclick: go }, pic, title && h('b', title));

  G.hello = (el, t) => {
    const stops = ['📱', '📡', '📡', '📡', '👵'], names = ['Your phone', 'Tower 1', 'Tower 2', 'Tower 3', 'Grandma']; let step = 0; const row = h('div.relay', stops.map((s, i) => h('button', { 'aria-label': names[i], onclick: () => { if (i !== step) return; step++; paint(); if (step === 5) t.win('Grandma heard your hello! The towers passed it along.'); } }, s)));
    const paint = () => [...row.children].forEach((b, i) => { b.className = i < step ? 'lit' : i === step ? 'next' : ''; }); paint(); el.append(h('div.pic', img('eco-tower', 'A cell tower')), row); t.tell('Help your hello reach Grandma. Tap the glowing one.');
  };
  G.wind = (el, t) => {
    let puffs = 0, angle = 0, speed = 0; const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 200 200'); s.innerHTML = '<path d="M97 88L94 200H106L103 88Z" fill="#fff" stroke="#C3CED8"/><g>' + [0, 120, 240].map(a => `<path transform="translate(100 84) rotate(${a})" d="M-3 0C-8 -26 -4 -54 1 -76C5 -52 6 -24 3 0Z" fill="#fff" stroke="#C3CED8" stroke-width=".8"/>`).join('') + '</g><circle cx="100" cy="84" r="6" fill="#E2E9EF"/>';
    const wheel = s.querySelector('g'), houses = h('div.houses', Array.from({ length: 5 }, () => h('i', '🏠'))); el.append(h('button.pic.mill', { 'aria-label': 'Blow on the windmill', onclick: () => { if (puffs >= 15) return; puffs++; speed = Math.min(speed + 1.6, 7); [...houses.children].forEach((x, i) => x.classList.toggle('lit', puffs >= (i + 1) * 3)); if (puffs === 15) t.win('Every house has light, and the wind did it all!'); } }, img('eco-meadow'), s), houses);
    t.every(33, () => { angle += speed; speed *= .985; wheel.setAttribute('transform', `rotate(${angle.toFixed(1)} 100 84)`); }); t.tell('Tap the windmill to blow on it. Can you light every house?');
  };
  G.dam = (el, t) => {
    let open = false; const at = [0, 0, 0], spot = n => { const s = at[n], x = s === 4 ? .36 - n * .1 : .9 - n * .09 - s * (.125 - n * .012); return `left:${x * 100}%;top:${(.88 - s * .155) * 100}%`; };
    const river = h('div.river', h('i.gear', '⚙️'), h('i.bulb', '💡'), [0, 1, 2, 3].map(n => h('span.step', { style: `left:${[80.5, 67.5, 56.5, 47.5][n]}%;top:${[79, 64, 49, 35][n]}%` }))), fish = [0, 1, 2].map(n => h('button.fish', { 'aria-label': `Fish ${n + 1}`, style: spot(n), onclick: () => { if (!open) return t.tell('Open the gate first.'); const f = at[n] < 4 ? n : at.findIndex(x => x < 4); if (f < 0) return; at[f]++; fish[f].style.cssText = spot(f); if (at.every(x => x === 4)) t.win('All the fish made it! These steps are called a fish ladder.'); } }, '🐟')); river.append(...fish);
    const gate = h('button.btn', { onclick: () => { open = true; river.classList.add('open'); gate.remove(); t.tell('The water makes light! Now tap each fish to help it up the steps.'); } }, 'Open the gate'); el.append(river, gate); t.tell('First, open the gate to let the water through.');
  };
  G.clean = (el, t) => {
    const all = shuffle([['Wind', 'eco-turbine', 1], ['Sunshine', 'eco-solar', 1], ['Moving water', 'eco-dam', 1], ['Burning coal', '🏭'], ['Gas for cars', '⛽️'], ['Smoky fire', '🔥']]); let ok = 0;
    el.append(h('div.egrid', all.map(([n, p, clean]) => etile(clean ? img(p) : h('i.big', p), n, e => { const b = e.currentTarget; b.disabled = true; b.classList.add(clean ? 'yes' : 'no'); if (!clean) return t.tell(`${n} makes smoke. Try another one.`); if (++ok === 3) t.win('Wind, sunshine and water make clean energy!'); else t.tell(`${n} is clean!`); })))); t.tell('Which three make power without smoke? Tap them.');
  };
  G.tidy = (el, t) => {
    const litter = shuffle(['🥤', '🍌', '📰', '🥫', '🧃', '🛍️', '🍬']).slice(0, 6), d = dots(6); let gone = 0; const field = h('div.pic.tidy', img('eco-meadow', 'A meadow'), litter.map((x, n) => h('button', { 'aria-label': 'Pick up litter', style: `left:${(.15 + n % 3 * .31 + Math.random() * .08) * 100}%;top:${((n < 3 ? .42 : .74) + Math.random() * .08) * 100}%`, onclick: e => { const b = e.currentTarget; b.disabled = true; b.classList.add('up'); d.set(++gone); if (gone === 6) { field.append(h('div.home3', ['bee', 'tortoise', 'stork'].map(a => img('eco-' + a, called(a))))); t.win('All clean! Now the animals can come home.'); } } }, x)));
    el.append(field, d); t.tell('Oh no, litter! Tap each piece to pick it up.');
  };
  const rare = homes => (el, t) => {
    const order = shuffle(ANIMALS).slice(0, 4), d = dots(4), body = h('div'), K = C(); let round = 0, wait; el.append(d, body);
    const place = a => K.homes[a] === 'meadow' ? 'eco-meadow' : 'land-' + K.homes[a];
    (function ask() {
      const a = order[round], choices = shuffle([a, ...shuffle(ANIMALS.filter(x => x !== a && !(homes && a === 'vulture' && x === 'tortoise'))).slice(0, 2)]); let found = false; d.set(round);
      const grid = h('div.elist', choices.map(c => etile(img(homes ? place(c) : 'eco-' + c), homes ? K.habitat[K.homes[c]] : null, e => { const b = e.currentTarget; if (found) return; if (c !== a) { b.classList.add('no'); b.disabled = true; return t.tell(homes ? 'Not there. Try another home.' : `That is the ${called(c)}. Try again.`); } found = true; b.classList.add('yes'); d.set(round + 1);
        if (round === 3) return t.win(homes ? 'Everyone is home! When we look after a place, we look after its animals.' : 'You know these rare animals! People everywhere are helping them.'); t.tell(homes ? `Yes, the ${K.habitat[K.homes[a]].toLowerCase()}!` : 'Yes!'); wait = setTimeout(() => { round++; if (el.isConnected) ask(); }, 1600); })));
      body.replaceChildren(...(homes ? [h('div.pic', img('eco-' + a, called(a)))] : []), grid); t.tell(homes ? `Where does the ${called(a)} live?` : `Which one is the ${called(a)}?`);
    })();
  };
  G.who = rare(false); G.homes = rare(true);
  const WX = { sunny: ['Sunny', '☀️'], rain: ['Rain', '🌧️'], snow: ['Snow', '❄️'], heatWave: ['Heat wave', '🥵'], thunderstorm: ['Thunderstorm', '⛈️'], fog: ['Fog', '🌫️'], blizzard: ['Blizzard', '🌨️'] };
  G.dress = (el, t) => {
    const K = C(), rounds = shuffle(Object.keys(WX)).slice(0, 5), d = dots(5), body = h('div'); let r = 0; el.append(body, d);
    (function deal() {
      const k = rounds[r], right = pick(K.wear[k]), others = Object.keys(K.wearName).filter(x => !K.wear[k].includes(x) && K.wearEmoji[x] !== K.wearEmoji[right]);
      body.replaceChildren(h('div.pic.em.wx-' + k, WX[k][1]), h('div.egrid', shuffle([right, ...shuffle(others).slice(0, 3)]).map(x => etile(h('i.big', K.wearEmoji[x]), K.wearName[x], e => { if (!K.wear[k].includes(x)) { e.currentTarget.disabled = true; e.currentTarget.classList.add('no'); return t.tell('Not for this weather. Try another one.'); } d.set(++r); if (r === 5) return t.win('You are ready for any weather!'); deal(); }))));
      t.tell(`${WX[k][0]}! What should we wear?`);
    })();
  };
  G.waterCycle = (el, t) => {
    const d = dots(4); let done = 0; el.append(h('div.egrid', shuffle(C().cycle).map(s => etile(h('i.big', s.emoji), s.words, e => { if (s.order !== done) return t.tell('Not yet. What happens before that?'); const b = e.currentTarget; b.classList.add('yes'); b.disabled = true; b.append(h('em', String(++done))); d.set(done); if (done === 4) t.win('That is the water cycle! The rain runs back to the rivers and the sea, and it all starts again.'); else t.say(s.words); }))), d); t.tell('Where does rain come from? Tap the pictures in order. What happens first?');
  };
  G.search = (el, t) => {
    const n = 8, words = shuffle(C().earthWords).slice(0, 5), grid = Array(64).fill(null);
    for (const w of words) for (let k = 0; k < 600; k++) { const L = [...w.word], across = rand(2), r = between(0, across ? n - 1 : n - L.length), c = between(0, across ? n - L.length : n - 1), cells = L.map((_, i) => r * n + c + i * (across ? 1 : n)); if (cells.every((x, i) => !grid[x] || grid[x] === L[i])) { cells.forEach((x, i) => grid[x] = L[i]); break; } }
    const letters = grid.map(x => x || pick([...'BDGHLMNPRTW'])), found = new Set(); let first = null, down = null;
    const list = h('div.wordlist', words.map(w => h('span', `${w.emoji} ${w.word}`))), g = h('div.lgrid', { style: `--n:${n}` }, letters.map((x, i) => h('span', { role: 'button', tabIndex: 0, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i); } } }, x)));
    const line = (a, b) => { const r = (b / n | 0) - (a / n | 0), c = b % n - a % n; if (r && c) return [a]; return Array.from({ length: Math.max(Math.abs(r), Math.abs(c)) + 1 }, (_, i) => a + i * (Math.sign(r) * n + Math.sign(c))); }, light = l => [...g.children].forEach((x, i) => x.classList.toggle('on', l.includes(i)));
    const check = l => { const w = l.map(i => letters[i]).join(''), b = [...w].reverse().join(''), hit = words.find(x => (x.word === w || x.word === b) && !found.has(x.word)); if (!hit) return false; found.add(hit.word); l.forEach(i => g.children[i].classList.add('found')); list.children[words.indexOf(hit)].className = 'got'; first = null; light([]); if (found.size === words.length) t.win('You found every word!'); else t.say(hit.word.toLowerCase()); return true; };
    const tap = i => { if (first != null && first !== i && check(line(first, i))) return; first = i; light([i]); };
    B.gridDrag(g, n, n, { down: i => down = i, move: i => down != null && i !== down && light(line(down, i)), up: i => { if (down == null) return; if (i == null || i === down) tap(down); else if (!check(line(down, i))) { first = null; light([]); } down = null; } });
    el.append(g, list); t.tell('Find the words. Slide your finger over one, or tap its first and last letters.');
  };
  // Which square of a letter grid a finger is on.
  B.gridDrag = (g, cols, rows, f) => { const at = e => { const r = g.getBoundingClientRect(), c = Math.floor((e.clientX - r.left) / r.width * cols), y = Math.floor((e.clientY - r.top) / r.height * rows); return c < 0 || y < 0 || c >= cols || y >= rows ? null : y * cols + c; }; g.style.touchAction = 'none'; g.onpointerdown = e => { g.setPointerCapture(e.pointerId); f.down && f.down(at(e)); }; g.onpointermove = e => { if (!e.buttons) return; const i = at(e); if (i != null) f.move && f.move(i); }; g.onpointerup = e => f.up && f.up(at(e)); g.onpointercancel = () => f.up && f.up(null); };
  G.cross = (el, t) => {
    let E, L; const key = (r, c) => r * 20 + c;
    const spots = (w, r, c, down) => [...w].map((_, i) => key(r + (down ? i : 0), c + (down ? 0 : i)));
    function fits(sp, w, down) { const near = (k, along, beside) => L.has(k + (down ? along * 20 + beside : beside * 20 + along)); if (near(sp[0], -1, 0) || near(sp.at(-1), 1, 0)) return false; let shared = 0; for (let i = 0; i < sp.length; i++) { const there = L.get(sp[i]); if (there) { if (there !== w[i]) return false; shared++; } else if (near(sp[i], 0, 1) || near(sp[i], 0, -1)) return false; } return shared > 0 && shared < w.length; }
    do { E = []; L = new Map(); for (const w of shuffle(C().earthWords).slice(0, 14)) { if (E.length === 5) break; let o = []; if (!E.length) o = [[spots(w.word, 5, 2, false), false]]; else for (let r = 1; r <= 8; r++) for (let c = 1; c <= 8; c++) for (const down of [false, true]) { if ((down ? r : c) + w.word.length > 9) continue; const s = spots(w.word, r, c, down); if (fits(s, w.word, down)) o.push([s, down]); } if (!o.length) continue; const [s, down] = pick(o); s.forEach((k, i) => L.set(k, w.word[i])); E.push({ w, cells: s, down }); } } while (E.length < 5);
    E.sort((a, b) => a.cells[0] - b.cells[0]); const num = new Map(); E.forEach(e => { if (!num.has(e.cells[0])) num.set(e.cells[0], num.size + 1); e.n = num.get(e.cells[0]); e.tray = shuffle([...e.w.word]); });
    const rows = [...L.keys()].map(k => k / 20 | 0), cols = [...L.keys()].map(k => k % 20), r0 = Math.min(...rows), r1 = Math.max(...rows), c0 = Math.min(...cols), c1 = Math.max(...cols), filled = new Set(); let cur = 0; const done = e => e.cells.every(k => filled.has(k)), body = h('div.eboard'); el.append(body);
    function draw(wrong) {
      const e = E[cur], fin = new Set(E.filter(done).flatMap(x => x.cells)), cells = []; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const k = key(r, c); cells.push(!L.has(k) ? h('span') : h('button', { className: (e.cells.includes(k) ? 'cur ' : '') + (fin.has(k) ? 'fin' : ''), onclick: () => { const here = E.map((x, i) => x.cells.includes(k) ? i : -1).filter(i => i >= 0); cur = here.includes(cur) ? here.find(i => i !== cur) ?? cur : here[0]; draw(); } }, num.has(k) && h('sup', String(num.get(k))), filled.has(k) ? L.get(k) : '')); }
      const clue = x => `${x.n} ${x.down ? 'down' : 'across'}`;
      body.replaceChildren(h('div.xgrid', { style: `--n:${c1 - c0 + 1}` }, cells), h('p.line1', `${e.w.emoji} ${clue(e)}: ${e.w.clue}`), h('div.keys', done(e) ? '' : e.tray.map((x, i) => h('button' + (wrong === i ? '.bad' : ''), { onclick: () => tap(i) }, x))), h('div.wordlist', E.map((x, i) => h('button' + (done(x) ? '.got' : i === cur ? '.cur' : ''), { onclick: () => { cur = i; draw(); t.say(x.w.clue); } }, `${x.w.emoji} ${clue(x)}`))));
    }
    function tap(i) { const e = E[cur], k = e.cells.find(x => !filled.has(x)); if (k == null) return; if (L.get(k) !== e.tray[i]) { draw(i); return; } filled.add(k); if (E.every(done)) { draw(); return t.win('You solved the whole crossword!'); } if (done(e)) { t.say(e.w.word.toLowerCase()); cur = E.findIndex(x => !done(x)); } draw(); }
    draw(); t.tell('Pick a clue, then tap the letters in order.');
  };
})();
