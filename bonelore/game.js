/* BoneLore Game: game night trivia for 1 to 99 players, plus solo games that grow with a child.
   Scores and progress stay in this browser or on this iPhone. Nothing is sent anywhere. */
(function () {
  'use strict';
  const G = window.BL_GAME, L = G.LEVELS;
  const $ = (s, el = document) => el.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v; else if (k === 'html') el.innerHTML = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((k) => { if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k)); });
    return el;
  };
  const tex = (t) => { const s = h('span'); try { katex.render(t, s, { throwOnError: false, displayMode: true }); } catch (e) { s.textContent = t; } return s; };
  const showAns = (s) => { if (!/^-?\d+\/\d+$/.test(s)) return s; const x = h('span'); try { katex.render(G.fracTex(s), x); } catch (e) { x.textContent = s; } return x; };
  const r = G.mk(Math.random);

  /* ---------- saved on this device ---------- */
  const KEY = 'bonelore-game';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  let S = Object.assign({ level: 2, best: {}, sprint: {}, daily: {}, players: null, plays: {} }, load());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  /* ---------- Game Night Pass ----------
     $2.99 a month or $19.99 a year (Yessi, 2026-12-17). The Daily challenge stays free for everyone, plus a few free games
     each day; the pass unlocks unlimited games. Only the iPhone app sells the pass, so only the app counts games;
     the website's games stay free. */
  const inApp = !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.bonelore);
  const PASS = { enforce: inApp, freePerDay: 3 };
  const hasPass = () => !!(window.BonelorePass && window.BonelorePass.active);
  function allowed() {
    if (!PASS.enforce || hasPass()) return true;
    const d = today(); const n = (S.plays[d] || 0);
    return n < PASS.freePerDay;
  }
  function countPlay() { const d = today(); S.plays = { [d]: (S.plays[d] || 0) + 1 }; save(); }
  function passCard() {
    const ios = !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.bonelore);
    return h('div', { class: 'card gpass' }, h('h2', { style: 'margin-top:0' }, '🎟️ Game Night Pass'),
      h('p', {}, `You've played your ${PASS.freePerDay} free games today. The Daily challenge is always free, and so is everything else in BoneLore: solving, practice, worksheets, videos and Wonders.`),
      h('p', {}, 'The pass unlocks unlimited game nights, Climb, Sprint and Target games for your whole family.'),
      h('p', {}, 'Share it with your family through Apple Family Sharing. Cancel any time in Settings.'),
      ios ? h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => window.webkit.messageHandlers.bonelore.postMessage({ action: 'pass' }) }, 'See the pass'), h('button', { class: 'btn ghost', type: 'button', onclick: () => window.webkit.messageHandlers.bonelore.postMessage({ action: 'restore' }) }, 'Restore'))
        : h('p', { class: 'small muted' }, 'The pass comes with the BoneLore iPhone app, which is in publishing now and coming soon to the App Store.'),
      h('button', { class: 'btn sm ghost', type: 'button', onclick: home }, '← Back'));
  }

  /* ---------- shared pieces ---------- */
  const box = () => $('#gameBox');
  function levelSelect(val, onchange, id, short) {
    const s = h('select', { id, 'aria-label': 'Level', onchange: (e) => onchange(+e.target.value) });
    L.forEach((l) => s.append(h('option', { value: l.id, selected: l.id === val }, short ? `${l.emoji} ${l.id ? 'Gr ' + l.short : 'K'}`.replace('Gr HS', 'High school').replace('Gr Calc', 'Calculus') : `${l.emoji} ${l.name}`)));
    return s;
  }
  function qView(q) {
    const el = h('div', { class: 'gq' });
    if (q.trivia) el.append(h('div', { class: 'tag-pill' }, 'Trivia'));
    el.append(h('div', { class: 'gqt' }, q.q));
    if (q.big) el.append(h('div', { class: 'gbig' }, q.big));
    if (q.tex) el.append(h('div', { class: 'gtex' }, tex(q.tex)));
    return el;
  }
  function choiceGrid(q, onPick) {
    const g = h('div', { class: 'gchoices' });
    q.choices.forEach((c) => g.append(h('button', { class: 'gch', type: 'button', onclick: (e) => {
      g.querySelectorAll('.gch').forEach((b) => { b.disabled = true; if (b.dataset.v === q.a) b.classList.add('right'); });
      const ok = c === q.a; if (!ok) e.currentTarget.classList.add('wrong');
      onPick(ok);
    }, 'data-v': c }, showAns(c))));
    return g;
  }
  const why = (q) => (q.why ? h('p', { class: 'small muted gwhy' }, '💡 ', q.why) : '');
  function stars(n) { return '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n)); }

  /* ---------- home ---------- */
  const MODES = [
    { id: 'party', emoji: '🎉', name: 'Game night', d: 'Trivia for 1 to 99 players or teams. Take turns, each at their own level, and keep score.' },
    { id: 'climb', emoji: '🧗', name: 'Climb', d: 'Get 3 right in a row to climb a level. Miss twice and slide down. How high can you go?' },
    { id: 'sprint', emoji: '⏱️', name: '60-second sprint', d: 'Answer as many as you can in one minute. Beat your best.' },
    { id: 'daily', emoji: '📅', name: 'Daily challenge', d: 'Five questions, the same for everyone today. Keep your streak going. Always free.' },
    { id: 'target', emoji: '🎯', name: 'Target number', d: 'Use every number once with + − × ÷ to hit the target.' },
  ];
  const open = { level: false, games: true, pass: true }; // sections stay as you left them when this page is drawn again
  const fold = (key, title, ...kids) => h('details', { class: 'card fold', open: open[key], ontoggle: (e) => { if (e.target === e.currentTarget) open[key] = e.target.open; } }, h('summary', {}, title), ...kids);
  function home() {
    stopTimer();
    const b = box(); b.innerHTML = '';
    const lv = L[S.level];
    b.append(fold('level', `Your level: ${lv.emoji} ${lv.name}`, h('label', { class: 'small muted', for: 'gLevel' }, 'Your level (grows with you, from kindergarten to calculus)'),
      levelSelect(S.level, (v) => { S.level = v; save(); home(); }, 'gLevel'),
      h('div', { class: 'gladder', 'aria-label': 'Levels' }, ...L.map((l) => h('span', { class: 'rung' + (l.id === S.level ? ' on' : '') + ((S.best[l.id] || 0) >= 10 ? ' done' : ''), title: l.name }, l.short))),
      h('p', { class: 'small muted', style: 'margin-top:6px;margin-bottom:0' }, `${lv.emoji} ${lv.name} · ${lv.who}. Best Climb streak here: ${S.best[S.level] || 0}. Best sprint: ${S.sprint[S.level] || 0}.`)));
    const modes = h('div', { class: 'gmodes' }), g = fold('games', '🎲 Pick a game', modes);
    MODES.forEach((m) => modes.append(h('button', { class: 'gmode', type: 'button', onclick: () => start(m.id) }, h('span', { class: 'ge' }, m.emoji), h('b', {}, m.name), h('span', { class: 'small muted' }, m.d))));
    b.append(g);
    const ds = S.daily.streak || 0;
    if (ds) b.append(h('p', { class: 'small muted' }, `🔥 Daily streak: ${ds} day${ds > 1 ? 's' : ''}.`));
    if (PASS.enforce) {
      const post = (action) => window.webkit.messageHandlers.bonelore.postMessage({ action });
      if (hasPass()) b.insertBefore(h('p', { class: 'small muted gpassline' }, '🎟️ Game Night Pass is on: unlimited games. Thank you!'), g);
      else {
        const left = Math.max(0, PASS.freePerDay - (S.plays[today()] || 0));
        const pass = fold('pass', `🎟️ ${left} of ${PASS.freePerDay} free games left today`,
          h('p', { class: 'small', style: 'margin-top:0;margin-bottom:8px' }, `The Daily challenge is always free. The Game Night Pass unlocks unlimited games for your whole family.`),
          h('div', { class: 'row' }, h('button', { class: 'btn sm', type: 'button', onclick: () => post('pass') }, '🎟️ Game Night Pass'), h('button', { class: 'btn sm ghost', type: 'button', onclick: () => post('restore') }, 'Restore purchases')));
        pass.classList.add('gpassline'); b.insertBefore(pass, g);
      }
    }
  }
  function start(id) {
    if (id !== 'daily' && !allowed()) { box().innerHTML = ''; box().append(passCard()); return; }
    if (id !== 'daily') countPlay();
    ({ party: partySetup, climb, sprint, daily, target })[id]();
    window.scrollTo(0, 0);
  }

  /* ---------- game night ---------- */
  let P = null;
  function partySetup() {
    const b = box(); b.innerHTML = '';
    const saved = S.players || [{ name: 'Player 1', level: S.level }, { name: 'Player 2', level: S.level }];
    let list = saved.map((p) => ({ ...p }));
    const opts = Object.assign({ rounds: 5, kind: 'both', mode: 'tap', timer: 0 }, S.partyOpts || {});
    const listEl = h('div', { class: 'plist' });
    const count = h('input', { type: 'number', min: 1, max: 99, value: list.length, class: 'f', style: 'max-width:110px', 'aria-label': 'Number of players' });
    function drawList() {
      listEl.innerHTML = '';
      list.forEach((p, i) => listEl.append(h('div', { class: 'prow' }, h('span', { class: 'pn' }, i + 1),
        h('input', { class: 'f', value: p.name, 'aria-label': `Name of player ${i + 1}`, oninput: (e) => { p.name = e.target.value; } }),
        levelSelect(p.level, (v) => { p.level = v; }, null, true),
        list.length > 1 ? h('button', { class: 'btn sm ghost', type: 'button', 'aria-label': 'Remove', onclick: () => { list.splice(i, 1); count.value = list.length; drawList(); } }, '✕') : null)));
    }
    function resize(n) { n = Math.max(1, Math.min(99, n | 0)); while (list.length < n) list.push({ name: `Player ${list.length + 1}`, level: list.at(-1) ? list.at(-1).level : S.level }); list.length = n; drawList(); }
    count.addEventListener('change', () => resize(+count.value));
    drawList();
    const sel = (label, key, options) => h('div', {}, h('label', { class: 'small muted' }, label), h('select', { onchange: (e) => { opts[key] = isNaN(+e.target.value) ? e.target.value : +e.target.value; } }, ...options.map(([v, t]) => h('option', { value: v, selected: opts[key] === v }, t))));
    b.append(h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, '🎉 Game night'),
      h('p', { class: 'small muted' }, 'Pass one phone around, or put it on a TV. Each player (or team) gets questions at their own level, so a 6-year-old and a parent can play fair. You can change any score by hand.'),
      h('div', { class: 'row' }, h('label', { class: 'small muted' }, 'Players or teams (1 to 99)'), count,
        h('button', { class: 'btn sm ghost', type: 'button', onclick: () => resize(list.length + 1) }, '+ Add')),
      listEl,
      h('div', { class: 'gopts' },
        sel('Rounds', 'rounds', [[3, '3 rounds'], [5, '5 rounds'], [10, '10 rounds'], [20, '20 rounds'], [0, 'Keep going until we stop']]),
        sel('Questions', 'kind', [['both', 'Problems and trivia'], ['problems', 'Math problems only'], ['trivia', 'Trivia only']]),
        sel('Answering', 'mode', [['tap', 'Pick one of four answers'], ['say', 'Say it out loud; the host judges']]),
        sel('Timer', 'timer', [[0, 'Off'], [15, '15 seconds'], [30, '30 seconds'], [60, '60 seconds']])),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn', type: 'button', onclick: () => {
        list.forEach((p, i) => { p.name = (p.name || '').trim() || `Player ${i + 1}`; });
        S.players = list; S.partyOpts = opts; save();
        P = { players: list.map((p) => ({ ...p, score: 0, right: 0 })), opts, turn: 0, round: 1 }; handoff();
      } }, 'Start the game'), h('button', { class: 'btn ghost', type: 'button', onclick: home }, 'Back'))));
  }
  function scoreboard(open) {
    const rows = P.players.map((p, i) => ({ p, i })).sort((a, b) => b.p.score - a.p.score);
    const t = h('div', { class: 'sb' });
    rows.forEach(({ p, i }, k) => t.append(h('div', { class: 'sbr' + (i === P.turn ? ' cur' : '') }, h('span', { class: 'sbk' }, k + 1), h('span', { class: 'sbn' }, p.name),
      h('button', { class: 'sbb', type: 'button', 'aria-label': `Take a point from ${p.name}`, onclick: () => { p.score--; refreshSB(); } }, '−'),
      h('b', { class: 'sbs' }, p.score),
      h('button', { class: 'sbb', type: 'button', 'aria-label': `Give a point to ${p.name}`, onclick: () => { p.score++; refreshSB(); } }, '+'))));
    const d = h('details', { class: 'card fold', id: 'gSB' }, h('summary', {}, '🏆 Scores ', h('span', { class: 'small muted' }, P.opts.rounds ? `round ${P.round} of ${P.opts.rounds}` : `round ${P.round}`)), t);
    if (open) d.open = true; return d;
  }
  function refreshSB() { const old = $('#gSB'); if (old) old.replaceWith(scoreboard(old.open)); }
  function handoff() {
    stopTimer(); const b = box(); b.innerHTML = ''; const p = P.players[P.turn];
    b.append(h('div', { class: 'card ghand' }, h('div', { class: 'small muted' }, P.opts.rounds ? `Round ${P.round} of ${P.opts.rounds}` : `Round ${P.round}`),
      h('h2', {}, `${p.name}'s turn`), h('p', { class: 'muted' }, `${L[p.level].emoji} ${L[p.level].name}`),
      h('button', { class: 'btn', type: 'button', onclick: ask }, 'Show my question'),
      h('div', { class: 'row', style: 'justify-content:center;margin-top:10px' }, h('button', { class: 'btn sm ghost', type: 'button', onclick: next }, 'Skip turn'), h('button', { class: 'btn sm ghost', type: 'button', onclick: finish }, 'End game'))));
    b.append(scoreboard(P.players.length <= 8));
  }
  function ask() {
    const b = box(); b.innerHTML = ''; const p = P.players[P.turn]; const q = G.question(p.level, r, P.opts.kind);
    const card = h('div', { class: 'card' }, h('div', { class: 'small muted' }, `${p.name} · ${L[p.level].name}`), qView(q));
    const after = h('div', { class: 'gafter' });
    const done = (ok) => {
      stopTimer();
      if (ok) { p.score++; p.right++; }
      after.innerHTML = '';
      after.append(h('p', { class: ok ? 'ok' : 'no' }, ok ? '✓ Right! +1' : '✗ Not this time.'), h('p', {}, 'Answer: ', showAns(q.a)), why(q));
      if (!ok && P.players.length > 1) {
        const steal = h('select', { 'aria-label': 'Give the point to another player' }, h('option', { value: '' }, 'Steal: give the point to…'), ...P.players.map((x, i) => (i === P.turn ? null : h('option', { value: i }, x.name))));
        steal.addEventListener('change', () => { if (steal.value !== '') { P.players[+steal.value].score++; steal.disabled = true; refreshSB(); } });
        after.append(steal);
      }
      after.append(h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'btn', type: 'button', onclick: next }, 'Next player →')));
      refreshSB();
    };
    if (P.opts.mode === 'tap') card.append(choiceGrid(q, done));
    else card.append(h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'btn', type: 'button', onclick: (e) => {
      e.currentTarget.parentNode.replaceWith(h('div', {}, h('p', {}, 'Answer: ', h('b', {}, showAns(q.a))), why(q), h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => done(true) }, '✓ They got it'), h('button', { class: 'btn ghost', type: 'button', onclick: () => done(false) }, '✗ Missed'))));
    } }, 'Show the answer')));
    if (P.opts.timer) card.prepend(timerBar(P.opts.timer, () => { card.querySelectorAll('.gch').forEach((x) => { x.disabled = true; }); done(false); }));
    card.append(after); b.append(card, scoreboard(false));
  }
  function next() {
    P.turn++;
    if (P.turn >= P.players.length) { P.turn = 0; P.round++; if (P.opts.rounds && P.round > P.opts.rounds) return finish(); }
    handoff();
  }
  function finish() {
    stopTimer(); const b = box(); b.innerHTML = '';
    const rank = P.players.slice().sort((a, b2) => b2.score - a.score);
    const top = rank[0].score, winners = rank.filter((x) => x.score === top);
    b.append(h('div', { class: 'card ghand' }, h('div', { class: 'gconf', 'aria-hidden': 'true' }, '🎉🏆🎉'),
      h('h2', {}, winners.length > 1 ? `Tie: ${winners.map((w) => w.name).join(' and ')}!` : `${winners[0].name} wins!`),
      h('ol', { class: 'podium' }, ...rank.slice(0, 10).map((p) => h('li', {}, h('b', {}, p.name), ` · ${p.score} point${p.score === 1 ? '' : 's'}`))),
      rank.length > 10 ? h('p', { class: 'small muted' }, `…and ${rank.length - 10} more.`) : null,
      h('div', { class: 'row', style: 'justify-content:center' }, h('button', { class: 'btn', type: 'button', onclick: () => { if (!allowed()) { box().innerHTML = ''; box().append(passCard()); return; } countPlay(); P.players.forEach((p) => { p.score = 0; p.right = 0; }); P.turn = 0; P.round = 1; handoff(); } }, 'Play again'), h('button', { class: 'btn ghost', type: 'button', onclick: home }, 'Games'))));
  }

  /* ---------- timer ---------- */
  let tId = null;
  function stopTimer() { if (tId) clearInterval(tId); tId = null; }
  function timerBar(sec, onEnd) {
    stopTimer(); const bar = h('div', { class: 'gtimer' }, h('i')); const t0 = Date.now();
    tId = setInterval(() => { const f = 1 - (Date.now() - t0) / (sec * 1000); bar.firstChild.style.width = Math.max(0, f * 100) + '%'; if (f <= 0) { stopTimer(); onEnd(); } }, 100);
    return bar;
  }

  /* ---------- climb ---------- */
  function climb() {
    let lv = S.level, run = 0, miss = 0, streak = 0;
    const b = box();
    function one() {
      b.innerHTML = ''; const q = G.question(lv, r, 'both');
      const card = h('div', { class: 'card' }, h('div', { class: 'row' }, h('span', { class: 'tag-pill' }, `${L[lv].emoji} ${L[lv].name}`), h('span', { class: 'small muted' }, `Streak ${streak} · ${'●'.repeat(run)}${'○'.repeat(3 - run)} to climb`)), qView(q));
      const after = h('div', { class: 'gafter' });
      card.append(choiceGrid(q, (ok) => {
        let note = '';
        if (ok) { streak++; run++; miss = 0; if (run >= 3) { run = 0; if (lv < L.length - 1) { lv++; note = `⬆️ Up to ${L[lv].name}!`; } else note = '🐉 Top level! Keep the streak going.'; } }
        else { streak = 0; run = 0; miss++; if (miss >= 2 && lv > 0) { lv--; miss = 0; note = `⬇️ Back to ${L[lv].name}. You've got this.`; } }
        if (streak > (S.best[S.level] || 0)) { S.best[S.level] = streak; save(); }
        after.append(h('p', { class: ok ? 'ok' : 'no' }, ok ? '✓ Right!' : '✗ Not quite.', ' ', note), ok ? '' : h('p', {}, 'Answer: ', showAns(q.a)), why(q),
          h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: one }, 'Next →'), h('button', { class: 'btn ghost', type: 'button', onclick: home }, 'Stop')));
      }));
      card.append(after); b.append(card);
    }
    one();
  }

  /* ---------- sprint ---------- */
  function sprint() {
    const lv = S.level; let score = 0, done = false; const b = box(); b.innerHTML = '';
    const scoreEl = h('b', {}, '0'); const area = h('div');
    const card = h('div', { class: 'card' }, h('div', { class: 'row' }, h('span', { class: 'tag-pill' }, `${L[lv].emoji} ${L[lv].name}`), h('span', {}, 'Score ', scoreEl), h('span', { class: 'small muted' }, `Best ${S.sprint[lv] || 0}`)), area);
    card.prepend(timerBar(60, end)); b.append(card);
    function one() {
      area.innerHTML = ''; const q = G.question(lv, r, 'problems');
      area.append(qView(q), choiceGrid(q, (ok) => { if (done) return; if (ok) { score++; scoreEl.textContent = score; } setTimeout(() => { if (!done) one(); }, ok ? 250 : 900); }));
    }
    function end() {
      done = true; const best = S.sprint[lv] || 0; if (score > best) { S.sprint[lv] = score; save(); }
      area.innerHTML = ''; area.append(h('div', { class: 'ghand' }, h('h2', {}, `⏱️ ${score} right!`), h('p', {}, score > best ? '🎉 New personal best!' : `Your best is ${best}.`),
        h('div', { class: 'row', style: 'justify-content:center' }, h('button', { class: 'btn', type: 'button', onclick: () => start('sprint') }, 'Again'), h('button', { class: 'btn ghost', type: 'button', onclick: home }, 'Games'))));
    }
    one();
  }

  /* ---------- daily ---------- */
  function daily() {
    const lv = S.level, d = today(), seed = [...(d + ':' + lv)].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7);
    const dr = G.mk(G.rng(seed)); const qs = Array.from({ length: 5 }, () => G.question(lv, dr, 'both'));
    const prev = S.daily[d + ':' + lv];
    let i = 0; const marks = []; const b = box();
    if (prev) return result(prev);
    function one() {
      b.innerHTML = ''; const q = qs[i];
      const card = h('div', { class: 'card' }, h('div', { class: 'row' }, h('span', { class: 'tag-pill' }, `📅 ${d}`), h('span', { class: 'small muted' }, `${L[lv].name} · ${i + 1} of 5 · ${marks.join('')}`)), qView(q));
      const after = h('div', { class: 'gafter' });
      card.append(choiceGrid(q, (ok) => {
        marks.push(ok ? '🟩' : '🟥');
        after.append(ok ? '' : h('p', {}, 'Answer: ', showAns(q.a)), why(q), h('button', { class: 'btn', type: 'button', onclick: () => { i++; if (i < 5) one(); else finishDaily(); } }, i < 4 ? 'Next →' : 'See my result'));
      }));
      card.append(after); b.append(card);
    }
    function finishDaily() {
      const res = { marks: marks.join(''), right: marks.filter((m) => m === '🟩').length };
      S.daily[d + ':' + lv] = res;
      const y = new Date(); y.setDate(y.getDate() - 1); const yd = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
      if (S.daily.last !== d) { S.daily.streak = S.daily.last === yd ? (S.daily.streak || 0) + 1 : 1; S.daily.last = d; }
      // keep only the last few weeks of daily results
      Object.keys(S.daily).filter((k) => k.includes(':') && k < (() => { const x = new Date(); x.setDate(x.getDate() - 40); return x.toISOString().slice(0, 10); })()).forEach((k) => delete S.daily[k]);
      save(); result(res);
    }
    function result(res) {
      b.innerHTML = ''; const text = `BoneLore daily ${d} · ${L[lv].name}\n${res.marks} ${res.right}/5`;
      b.append(h('div', { class: 'card ghand' }, h('h2', {}, `${res.right} of 5`), h('div', { class: 'gbig' }, res.marks), h('p', {}, `🔥 Streak: ${S.daily.streak || 1} day${(S.daily.streak || 1) > 1 ? 's' : ''}. Come back tomorrow for five new questions.`),
        h('div', { class: 'row', style: 'justify-content:center' }, h('button', { class: 'btn sm', type: 'button', onclick: (e) => { const btn = e.currentTarget; (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { btn.textContent = 'Copied ✓'; }, () => { btn.textContent = 'Copy failed'; }); } }, 'Copy my result'),
          h('button', { class: 'btn sm ghost', type: 'button', onclick: home }, 'Games')),
        h('p', { class: 'small muted' }, 'Copying puts the squares on your clipboard so you can paste them to family or friends. BoneLore does not send them anywhere.')));
    }
    one();
  }

  /* ---------- target number ---------- */
  function target() {
    const lv = S.level, t = G.target(lv, r), b = box(); b.innerHTML = '';
    const input = h('input', { class: 'f', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', placeholder: t.nums.join(' + '), 'aria-label': 'Your expression' });
    const msg = h('p', { class: 'small' });
    const opsTxt = t.ops.map((o) => ({ '+': '+', '-': '−', '*': '×', '/': '÷' }[o])).join(' ');
    function check() {
      const raw = input.value.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
      if (!/^[\d\s+\-*/()]+$/.test(raw)) { msg.className = 'small no'; msg.textContent = 'Use only the numbers, + − × ÷ and brackets.'; return; }
      const used = (raw.match(/\d+/g) || []).map(Number).sort((a, b2) => a - b2), need = t.nums.slice().sort((a, b2) => a - b2);
      if (used.join(',') !== need.join(',')) { msg.className = 'small no'; msg.textContent = `Use each number exactly once: ${t.nums.join(', ')}.`; return; }
      let v; try { v = window.math.evaluate(raw); } catch (e) { msg.className = 'small no'; msg.textContent = 'That expression is not complete.'; return; }
      if (Math.abs(v - t.target) < 1e-9) { msg.className = 'ok'; msg.textContent = `🎯 ${t.target}! You hit it.`; }
      else { msg.className = 'small no'; msg.textContent = `That makes ${+(+v).toFixed(4)}. Keep trying!`; }
    }
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    const keys = h('div', { class: 'keys' }, ...[...t.nums.map(String), ...t.ops.map((o) => ({ '+': '+', '-': '−', '*': '×', '/': '÷' }[o])), '(', ')', '⌫'].map((k) => h('button', { type: 'button', onclick: () => { if (k === '⌫') input.value = input.value.slice(0, -1); else input.value += (/\d/.test(k) ? k : ` ${k} `).replace(/ \( | \) /, (m) => m.trim()); input.focus(); } }, k)));
    b.append(h('div', { class: 'card' }, h('div', { class: 'row' }, h('span', { class: 'tag-pill' }, `${L[lv].emoji} ${L[lv].name}`), h('span', { class: 'small muted' }, `Use: ${opsTxt}`)),
      h('div', { class: 'gtarget' }, h('div', { class: 'small muted' }, 'Hit the target'), h('div', { class: 'gtn' }, t.target), h('div', { class: 'gnums' }, ...t.nums.map((n) => h('span', {}, n)))),
      h('div', { class: 'line' }, input, h('button', { class: 'btn sm', type: 'button', onclick: check }, 'Check')), keys, msg,
      h('div', { class: 'row' }, h('button', { class: 'btn sm ghost', type: 'button', onclick: (e) => { e.currentTarget.replaceWith(h('span', { class: 'small' }, 'One way: ', h('b', {}, t.solution, ` = ${t.target}`))); } }, 'Show one way'),
        h('button', { class: 'btn sm', type: 'button', onclick: () => start('target') }, 'New puzzle'), h('button', { class: 'btn sm ghost', type: 'button', onclick: home }, 'Games'))));
  }

  // When a purchase or restore finishes, leave the pass card.
  window.addEventListener('bonelorepass', () => { if ($('.gpass') ? hasPass() : $('.gpassline')) home(); });

  let shown = false;
  window.BoneloreGame = { show(arg) { if (!shown || arg === 'home') { shown = true; home(); } if (arg && ['party', 'climb', 'sprint', 'daily', 'target'].includes(arg)) start(arg); }, PASS };
})();
