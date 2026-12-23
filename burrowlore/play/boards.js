// Chess, checkers and mancala, against the computer or a friend beside you.
(() => {
  const B = Burrow, { h, shuffle, load, save, seg, room, pick } = B, older = () => load('big.age', 'younger') === 'older';
  /* The chess rules and the computer player. It runs in its own worker, so the page never waits. Squares count from a1 = 0; pieces are "wp", "bk" and so on. */
  function engine() {
    const KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], KI = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], ST = [[1, 0], [-1, 0], [0, 1], [0, -1]], DI = [[1, 1], [1, -1], [-1, 1], [-1, -1]], VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    const step = (s, f, r) => { const a = (s & 7) + f, b = (s >> 3) + r; return a < 0 || a > 7 || b < 0 || b > 7 ? -1 : b * 8 + a; };
    function fen(t) { const [rows, side, cast = '-', ep = '-'] = t.split(' '), sq = Array(64).fill(null); rows.split('/').forEach((row, i) => { let c = 0; for (const x of row) if (/\d/.test(x)) c += +x; else sq[(7 - i) * 8 + c++] = (x === x.toUpperCase() ? 'w' : 'b') + x.toLowerCase(); }); return { sq, white: side === 'w', cast: cast === '-' ? '' : cast, ep: ep === '-' ? -1 : (ep.charCodeAt(1) - 49) * 8 + ep.charCodeAt(0) - 97 }; }
    function hit(b, s, byWhite) {
      const q = b.sq, c = byWhite ? 'w' : 'b'; for (const f of [-1, 1]) { const a = step(s, f, byWhite ? -1 : 1); if (a >= 0 && q[a] === c + 'p') return true; }
      for (const [f, r] of KN) { const a = step(s, f, r); if (a >= 0 && q[a] === c + 'n') return true; } for (const [f, r] of KI) { const a = step(s, f, r); if (a >= 0 && q[a] === c + 'k') return true; }
      for (const [L, k] of [[ST, 'r'], [DI, 'b']]) for (const [f, r] of L) { let a = s; while ((a = step(a, f, r)) >= 0) { const p = q[a]; if (p) { if (p[0] === c && (p[1] === k || p[1] === 'q')) return true; break; } } } return false;
    }
    const check = (b, white) => { const k = b.sq.indexOf((white ? 'w' : 'b') + 'k'); return k >= 0 && hit(b, k, !white); };
    function rough(b) {
      const out = [], q = b.sq, me = b.white ? 'w' : 'b', up = b.white ? 1 : -1, last = b.white ? 7 : 0;
      for (let s = 0; s < 64; s++) { const p = q[s]; if (!p || p[0] !== me) continue; const k = p[1];
        if (k === 'p') { const add = to => { if (to >> 3 === last) for (const x of 'qrbn') out.push([s, to, x]); else out.push([s, to]); }; const one = step(s, 0, up); if (one >= 0 && !q[one]) { add(one); if (s >> 3 === (b.white ? 1 : 6)) { const two = step(s, 0, 2 * up); if (!q[two]) add(two); } } for (const f of [-1, 1]) { const to = step(s, f, up); if (to >= 0 && ((q[to] && q[to][0] !== me) || to === b.ep)) add(to); } }
        else if (k === 'n' || k === 'k') { for (const [f, r] of k === 'n' ? KN : KI) { const to = step(s, f, r); if (to >= 0 && (!q[to] || q[to][0] !== me)) out.push([s, to]); }
          const H = b.white ? 4 : 60; if (k === 'k' && s === H && !hit(b, H, !b.white)) { const R = me + 'r', free = x => !hit(b, x, !b.white); if (b.cast.includes(b.white ? 'K' : 'k') && q[H + 3] === R && !q[H + 1] && !q[H + 2] && free(H + 1) && free(H + 2)) out.push([H, H + 2]); if (b.cast.includes(b.white ? 'Q' : 'q') && q[H - 4] === R && !q[H - 1] && !q[H - 2] && !q[H - 3] && free(H - 1) && free(H - 2)) out.push([H, H - 2]); } }
        else for (const [f, r] of k === 'b' ? DI : k === 'r' ? ST : [...ST, ...DI]) { let to = s; while ((to = step(to, f, r)) >= 0) { if (q[to]) { if (q[to][0] !== me) out.push([s, to]); break; } out.push([s, to]); } } } return out;
    }
    function go(b, [f, t, pro]) {
      const sq = b.sq.slice(), p = sq[f]; let cast = b.cast; sq[f] = null; if (p[1] === 'p' && t === b.ep && !sq[t]) sq[t + (b.white ? -8 : 8)] = null; sq[t] = pro ? p[0] + pro : p;
      if (p[1] === 'k' && Math.abs(t - f) === 2) { const a = t > f ? f + 3 : f - 4, z = t > f ? f + 1 : f - 1; sq[z] = sq[a]; sq[a] = null; }
      const drop = { 4: 'KQ', 60: 'kq', 0: 'Q', 7: 'K', 56: 'q', 63: 'k' }; for (const s of [f, t]) if (drop[s]) for (const x of drop[s]) cast = cast.replace(x, ''); return { sq, white: !b.white, cast, ep: p[1] === 'p' && Math.abs(t - f) === 16 ? (f + t) / 2 : -1 };
    }
    const legal = b => rough(b).filter(m => !check(go(b, m), b.white));
    const order = (l, b) => { const v = m => (b.sq[m[1]] ? VAL[b.sq[m[1]][1]] : 0) + (m[2] ? 800 : 0); return l.sort((x, y) => v(y) - v(x)); };
    function score(b) { let n = 0; for (let s = 0; s < 64; s++) { const p = b.sq[s]; if (!p) continue; const f = s & 7, r = s >> 3; let v = VAL[p[1]] + (p[1] === 'k' ? 0 : (6 - Math.trunc((Math.abs(2 * f - 7) + Math.abs(2 * r - 7)) / 2)) * 4); if (p[1] === 'p') v += (p[0] === 'w' ? r : 7 - r) * 6; n += p[0] === 'w' ? v : -v; } return b.white ? n : -n; }
    function look(b, d, a, z) { const l = legal(b); if (!l.length) return check(b, b.white) ? -1e5 - d : 0; if (!d) return score(b); for (const m of order(l, b)) { const v = -look(go(b, m), d - 1, -z, -a); if (v >= z) return v; if (v > a) a = v; } return a; }
    function choose(b, level) { const l = order(legal(b), b); if (!l.length) return null; if (level <= 1 && Math.random() < 1 / 3) return l[Math.floor(Math.random() * l.length)]; const d = Math.max(1, Math.min(level, 3)); let best = [], top = -1e9; for (const m of l) { const v = -look(go(b, m), d - 1, -1e9, top === -1e9 ? 1e9 : -top + 1); if (v > top) { top = v; best = [m]; } else if (v === top) best.push(m); } return best[Math.floor(Math.random() * best.length)]; }
    return { fen, legal, go, check, choose };
  }
  const E = B.engine = engine(), START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', SYM = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, NAME = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
  room('chess', (el, ctx) => {
    let mode = 'computer', level = load('chess.level', 1), b, sel = null, last = null, busy = false, note = null, at = B.day, flip = false, worker = null, ask = 0; const line = h('p.line1', { 'aria-live': 'polite' }), grid = h('div.board8.chess'), tools = h('div.row'), foot = h('p.soft'), lev = h('div');
    const puz = () => { const l = B.c.chess; return l[at % l.length]; }, small = () => { const r = b.sq.filter(p => p && p[1] !== 'k'); return !r.length || (r.length === 1 && 'bn'.includes(r[0][1])); };
    function status() { if (note) return note; const l = E.legal(b), ck = E.check(b, b.white); if (!l.length) return ck ? `Checkmate! ${b.white ? 'Black' : 'White'} wins.` : 'Stalemate: it is a draw.'; if (small()) return 'Only kings are left (or nearly): it is a draw.'; if (mode === 'puzzle') return `Checkmate in one move. ${puz()[1]}`; if (busy) return 'The computer is thinking…'; const c = ck ? ' Check!' : ''; return mode === 'computer' ? (b.white ? 'Your move.' + c : 'Computer’s move.') : `${b.white ? 'White' : 'Black'} to move.${c}`; }
    const over = () => note || !E.legal(b).length || small();
    function draw() {
      const to = sel == null ? [] : E.legal(b).filter(m => m[0] === sel).map(m => m[1]); line.textContent = status();
      grid.replaceChildren(...Array.from({ length: 64 }, (_, i) => { const r = i >> 3, c = i & 7, s = flip ? r * 8 + 7 - c : (7 - r) * 8 + c, p = b.sq[s], light = ((s >> 3) + (s & 7)) % 2; return h('button', { className: (light ? 'l' : 'd') + (s === sel ? ' sel' : last && last.includes(s) ? ' last' : '') + (to.includes(s) ? ' to' : ''), 'aria-label': 'abcdefgh'[s & 7] + ((s >> 3) + 1) + (p ? `, ${p[0] === 'w' ? 'white' : 'black'} ${NAME[p[1]]}` : ''), onclick: () => tap(s) }, p && h('span.' + p[0], SYM[p[1]] + '\uFE0E')); }));
      tools.replaceChildren(mode === 'puzzle' ? h('button.btn', { onclick: () => { at++; reset(); } }, 'Next puzzle') : '', h('button.btn.quiet', { onclick: reset }, mode === 'puzzle' ? 'Try again' : 'New game')); foot.textContent = mode === 'puzzle' ? `${load('chess.puzzles', 0)} puzzles solved` : `Wins against the computer: ${load('chess.wins', 0)}`; lev.hidden = mode !== 'computer';
    }
    function tap(s) { if (busy || over() || (mode === 'computer' && !b.white)) return; if (sel != null) { const m = E.legal(b).filter(x => x[0] === sel && x[1] === s); if (m.length) return play(m.find(x => x[2] === 'q') || m[0]); } const p = b.sq[s]; sel = p && (p[0] === 'w') === b.white && sel !== s ? s : null; draw(); }
    function play(m) {
      b = E.go(b, m); last = m.slice(0, 2); sel = null; const mate = !E.legal(b).length && E.check(b, b.white);
      if (mode === 'puzzle') { if (mate) { note = 'Checkmate! Puzzle solved.'; save('chess.puzzles', load('chess.puzzles', 0) + 1); B.party(); } else note = 'Not checkmate this time. Try again!'; return draw(); }
      if (mode === 'computer') { if (mate) { save('chess.wins', load('chess.wins', 0) + 1); B.party(); return draw(); } if (over()) return draw(); busy = true; draw(); const id = ++ask; think(b, level, id); } else draw();
    }
    const reply = (m, id) => setTimeout(() => { if (id !== ask || !ctx.alive()) return; busy = false; if (m) { b = E.go(b, m); last = m.slice(0, 2); } draw(); }, 400);
    function think(b, l, id) { try { if (!worker) { worker = new Worker(URL.createObjectURL(new Blob([`const E=(${engine})();onmessage=e=>postMessage([E.choose(e.data[0],e.data[1]),e.data[2]])`], { type: 'text/javascript' }))); worker.onmessage = e => reply(...e.data); } worker.postMessage([b, l, id]); } catch (e) { reply(E.choose(b, Math.min(l, 2)), id); } }
    function reset() { ask++; busy = false; sel = last = note = null; b = E.fen(mode === 'puzzle' ? puz()[0] : START); flip = mode === 'puzzle' && !b.white; draw(); }
    ctx.off(() => worker && worker.terminate()); lev.append(seg('Level', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], level, l => { level = l; save('chess.level', l); })); el.append(h('div.row.top', seg('Play', [['computer', 'Computer'], ['friend', 'Friend'], ['puzzle', 'Puzzle']], mode, m => { mode = m; reset(); }), lev), line, grid, tools, foot); reset();
  });

  /* ---- checkers ---- */
  const cStart = () => ({ red: true, sq: Array.from({ length: 64 }, (_, s) => ((s >> 3) + (s & 7)) % 2 ? (s >> 3 < 3 ? 'b' : s >> 3 > 4 ? 'r' : null) : null) }), isRed = p => p === 'r' || p === 'R', isKing = p => p === 'R' || p === 'B', dirs = p => isKing(p) ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : p === 'r' ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]], at = (r, c) => r < 0 || c < 0 || r > 7 || c > 7 ? -1 : r * 8 + c;
  function chains(sq, s, p, path, taken) { const out = []; for (const [dr, dc] of dirs(p)) { const o = at((s >> 3) + dr, (s & 7) + dc), l = at((s >> 3) + 2 * dr, (s & 7) + 2 * dc); if (o < 0 || l < 0 || !sq[o] || isRed(sq[o]) === isRed(p) || taken.includes(o) || (sq[l] && l !== path[0])) continue; const n = sq.slice(); n[s] = null; n[l] = p; const crown = !isKing(p) && l >> 3 === (isRed(p) ? 0 : 7), more = crown ? [] : chains(n, l, p, [...path, l], [...taken, o]); out.push(...(more.length ? more : [{ path: [...path, l], taken: [...taken, o] }])); } return out; }
  const cMoves = b => { const j = [], s = []; b.sq.forEach((p, i) => { if (!p || isRed(p) !== b.red) return; j.push(...chains(b.sq, i, p, [i], [])); for (const [dr, dc] of dirs(p)) { const t = at((i >> 3) + dr, (i & 7) + dc); if (t >= 0 && !b.sq[t]) s.push({ path: [i, t], taken: [] }); } }); return j.length ? j : s; };
  const cGo = (b, m) => { const sq = b.sq.slice(), p = sq[m.path[0]], e = m.path.at(-1); sq[m.path[0]] = null; m.taken.forEach(t => sq[t] = null); sq[e] = e >> 3 === (isRed(p) ? 0 : 7) ? p.toUpperCase() : p; return { sq, red: !b.red }; };
  const cVal = (b, d, a = -1e9, z = 1e9) => { const l = cMoves(b); if (!l.length) return b.red ? -1000 : 1000; if (d <= 0) return b.sq.reduce((n, p) => n + (p ? (isRed(p) ? 1 : -1) * (isKing(p) ? 3 : 2) : 0), 0); let v = b.red ? -1e9 : 1e9; for (const m of l) { const x = cVal(cGo(b, m), d - 1, a, z); if (b.red) { v = Math.max(v, x); a = Math.max(a, v); } else { v = Math.min(v, x); z = Math.min(z, v); } if (a > z) break; } return v; };
  B.checkers = { start: cStart, moves: cMoves, go: cGo };
  room('checkers', (el, ctx) => {
    let b = cStart(), sel = null, friend = false, busy = false, game = 0; const line = h('p.line1', { 'aria-live': 'polite' }), grid = h('div.board8.check'), foot = h('p.soft');
    const st = () => { if (!cMoves(b).length) return friend ? (b.red ? 'Black wins!' : 'Red wins!') : b.red ? 'The computer wins this time.' : 'You win! 🎉'; if (busy) return 'The computer is thinking…'; return friend ? (b.red ? 'Red’s turn' : 'Black’s turn') : b.red ? 'Your turn (red)' : 'Computer’s turn'; };
    const to = () => { const m = {}; if (sel != null) cMoves(b).forEach(x => { if (x.path[0] === sel) m[x.path.at(-1)] = x; }); return m; };
    function draw() { const t = to(), can = new Set(cMoves(b).map(m => m.path[0])); line.textContent = st(); grid.replaceChildren(...b.sq.map((p, s) => h('button', { className: (((s >> 3) + (s & 7)) % 2 ? 'd' : 'l') + (s === sel ? ' sel' : '') + (t[s] ? ' to' : '') + (p && can.has(s) && (friend || b.red) && !busy ? ' can' : ''), 'aria-label': `row ${(s >> 3) + 1}, column ${(s & 7) + 1}` + (p ? (isRed(p) ? ', red' : ', black') + (isKing(p) ? ' king' : '') : ''), onclick: () => tap(s) }, p && h('span.man.' + (isRed(p) ? 'r' : 'b'), isKing(p) ? '♛\uFE0E' : '')))); foot.textContent = `When you can jump, you must. ${load('checkers.wins', 0)} wins against the computer.`; }
    function tap(s) { if (busy || !(friend || b.red)) return; const m = to()[s]; if (m) { b = cGo(b, m); sel = null; if (!friend && !cMoves(b).length) { save('checkers.wins', load('checkers.wins', 0) + 1); B.party(); } draw(); return turn(); } sel = b.sq[s] && isRed(b.sq[s]) === b.red && cMoves(b).some(x => x.path[0] === s) ? s : null; draw(); }
    function turn() { if (friend || b.red || !cMoves(b).length) return; busy = true; draw(); const g = game; setTimeout(() => { if (g !== game || !ctx.alive()) return; const d = older() ? 5 : 2; let best = null, v = 1e9; for (const m of shuffle(cMoves(b))) { const x = cVal(cGo(b, m), d - 1); if (x < v) { v = x; best = m; } } busy = false; b = cGo(b, best); draw(); }, 600); }
    const reset = () => { game++; b = cStart(); sel = null; busy = false; draw(); }; el.append(h('div.row.top', seg('Play', [[false, 'Computer'], [true, 'Friend']], friend, f => { friend = f; reset(); }), h('button.pill', { onclick: reset }, 'New game')), line, grid, foot); draw();
  });

  /* ---- mancala ---- */
  const mStart = () => ({ p: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], south: true }), side = s => s ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12], home = s => s ? 6 : 13, mMoves = b => side(b.south).filter(i => b.p[i]), mOver = b => [true, false].some(s => side(s).every(i => !b.p[i]));
  function mGo(b, i) { const p = b.p.slice(); let n = p[i], a = i; p[i] = 0; while (n) { a = (a + 1) % 14; if (a === home(!b.south)) continue; p[a]++; n--; } if (side(b.south).includes(a) && p[a] === 1 && p[12 - a]) { p[home(b.south)] += p[12 - a] + 1; p[a] = p[12 - a] = 0; } const r = { p, south: b.south }; if (mOver(r)) for (const s of [true, false]) side(s).forEach(j => { p[home(s)] += p[j]; p[j] = 0; }); if (a !== home(b.south)) r.south = !b.south; return r; }
  const mVal = (b, d) => { const v = b.p[13] - b.p[6]; if (d <= 0 || mOver(b)) return v; const l = mMoves(b).map(i => mVal(mGo(b, i), d - 1)); return l.length ? (b.south ? Math.min(...l) : Math.max(...l)) : v; };
  B.mancala = { start: mStart, go: mGo, moves: mMoves, over: mOver };
  room('mancala', (el, ctx) => {
    let b = mStart(), friend = false, busy = false, game = 0; const line = h('p.line1', { 'aria-live': 'polite' }), box = h('div.mancala');
    const st = () => { if (mOver(b)) { const l = b.p[6] - b.p[13], hi = Math.max(b.p[6], b.p[13]), lo = Math.min(b.p[6], b.p[13]); return !l ? `A tie, ${b.p[6]} each!` : friend ? `${l > 0 ? 'Bottom' : 'Top'} wins, ${hi} to ${lo}!` : l > 0 ? `You win, ${hi} to ${lo}! 🎉` : `The computer wins, ${hi} to ${lo}.`; } return busy ? 'The computer is thinking…' : friend ? (b.south ? 'Bottom row’s turn' : 'Top row’s turn') : b.south ? 'Your turn: tap a pit on the bottom row' : 'Computer’s turn'; };
    const seeds = n => h('span.seeds', { 'aria-hidden': 'true' }, Array.from({ length: Math.min(n, 12) }, (_, i) => h('i', { style: `--a:${i * 137.5}deg;--d:${Math.sqrt(i + .5) * 6}px` })));
    const pit = i => { const can = !mOver(b) && !busy && b.p[i] && side(b.south).includes(i) && (friend || b.south); return h('button.pit', { disabled: !can, 'aria-label': `${b.p[i]} seeds`, onclick: () => { b = mGo(b, i); if (mOver(b) && !friend && b.p[6] > b.p[13]) B.party(); draw(); turn(); } }, seeds(b.p[i]), h('b', String(b.p[i]))); };
    const store = i => h('div.store', seeds(b.p[i]), h('b', String(b.p[i])));
    const draw = () => { line.textContent = st(); box.replaceChildren(store(13), h('div.pits', [12, 11, 10, 9, 8, 7, 0, 1, 2, 3, 4, 5].map(pit)), store(6)); };
    function turn() { if (friend || b.south || mOver(b)) return; busy = true; draw(); const g = game; setTimeout(() => { if (g !== game || !ctx.alive()) return; const d = older() ? 5 : 2; let best = null, v = -1e9; for (const i of mMoves(b)) { const x = mVal(mGo(b, i), d - 1); if (x > v) { v = x; best = i; } } b = mGo(b, best); busy = false; draw(); turn(); }, 800); }
    const reset = () => { game++; b = mStart(); busy = false; draw(); }; el.append(h('div.row.top', seg('Play', [[false, 'Computer'], [true, 'Friend']], friend, f => { friend = f; reset(); }), h('button.pill', { onclick: reset }, 'New game')), line, box, h('p.soft', 'Sow seeds one per pit to the right. Land in your store for another turn. Land in an empty pit on your side to take the seeds across from it.')); draw();
  });
})();
