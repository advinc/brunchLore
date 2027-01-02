// BodyLore in the browser: the rooms, and the full-screen stage where Trials, practices and Games happen.
// Both views (Classic and Compact) use this same file. The words and numbers come from the iPhone app, in content.json.
(() => {
  const P = window.BodyPlay, { h, hold, S, C, load, save, commit, Free, ROMANS, MOONS, BASE, dayKey, isToday, rooms } = P, F = window.BodyFigure;
  const sum = (a, f) => a.reduce((t, x) => t + f(x), 0), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, clock = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, cap = s => s[0].toUpperCase() + s.slice(1);
  const guideOf = id => C.guides.find(g => g.id === id) || C.guides[0], me = () => guideOf(S.guide), form = n => C.forms[n] || C.forms['Slow squat'], poses = f => f.frames.map(i => C.poses[i]), part = () => S.injury;
  const CALM = { frames: C.dance.map(i => C.poses[i]), beat: .5 };

  /* ---- pieces ---- */
  const face = (id, w, r = 12) => h('img.face', { src: `${BASE}img/${id}.webp`, alt: '', width: w, height: Math.round(w * 1.25), loading: 'lazy', style: `width:${w}px;height:${Math.round(w * 1.25)}px;border-radius:${r}px` });
  const eye = (t, c) => h('span.eye', { style: c && `color:${c}` }, t), pill = (t, fn, o) => h('button.pill', { onclick: fn, ...o }, t), gold = (t, fn) => h('button.gold', { onclick: fn }, t), quiet = (t, fn) => h('button.quiet', { onclick: fn }, t);
  const link = (t, u) => h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, t), fold = (t, ...k) => h('details.fold', h('summary', t), h('div', ...k));
  const choice = (t, on, fn) => h('button.pick', { 'aria-pressed': on, onclick: fn }, t), flow = (...k) => h('div.flow', ...k);
  const speech = (name, ...k) => h('div.speech', h('b.plate', name), ...k), meter = c => { const i = h('i', { style: c && `background:${c}` }), e = h('div.meter', { 'aria-hidden': 'true' }, i); e.at = f => { i.style.width = Math.max(0, Math.min(1, f)) * 100 + '%'; }; return e; };
  const figure = (name, o = {}) => { const f = form(name); return F({ frames: poses(f), beat: f.beat || 1.6, props: f.props || [], tunic: me().aura, ...o }); };
  const godly = (id, name, o) => figure(name, { god: C.gods[id], tunic: guideOf(id).aura, ...o }), dancing = (id, rays = true) => F({ ...CALM, god: C.gods[id], tunic: guideOf(id).aura, rays: rays && guideOf(id).aura });
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }, medical = 'BodyLore is for general fitness and is not medical advice. If a move hurts, stop. Ask a doctor before training with an injury or a health condition.';
  const goTo = id => { if (stage.open) stage.leave(() => goTo(id)); else if (location.hash === '#' + id) P.redraw(); else if (id === 'sky' && !document.getElementById('sky')) { history.pushState(null, '', location.pathname); dispatchEvent(new PopStateEvent('popstate')); } else { const a = h('a', { href: '#' + id, hidden: true }); document.body.append(a); a.click(); a.remove(); if (location.hash !== '#' + id) location.hash = id; } };

  // Words for screen readers only: clocks, counts and changes that the eye sees. They never move the focus.
  const ear = h('p.vh', { role: 'status' }), ear2 = h('p.vh', { role: 'status' }); document.body.append(ear); let speaking = 0;
  const announce = t => { const to = stage.open ? ear2 : ear; clearTimeout(speaking); to.textContent = ''; speaking = setTimeout(() => { to.textContent = t; speaking = setTimeout(() => { to.textContent = ''; }, 6000); }, 60); };   // cleared again, so nobody finds the same words twice
  const posed = (fig, name, who = 'Marble figure') => { fig.removeAttribute('aria-hidden'); fig.setAttribute('role', 'img'); fig.setAttribute('aria-label', `${who} doing ${name.toLowerCase()}`); return fig; };
  new MutationObserver(l => l.forEach(m => { const b = m.target; if (!b.classList || !b.classList.contains('lvb')) return; const on = b.classList.contains('on'); if (on !== (b.getAttribute('aria-pressed') === 'true')) { b.setAttribute('aria-pressed', on); announce(on ? 'Listening' : 'Stopped listening'); } })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });

  /* ---- the plan of a Trial ---- */
  const planned = labors => labors.map(l => { const swapped = !!(l.swap && (l.loads || []).includes(S.injury)); return { l, swapped, name: swapped ? l.swap.name : l.name, say: swapped ? l.swap.say : l.say, detail: [many(l.sets, 'set'), `${l.amount} ${l.timed ? 'seconds' : 'reps'}`, swapped ? null : l.gear].filter(Boolean).join(' · ') }; });
  const once = list => { const seen = new Set(); return list.filter(x => !seen.has(x.name) && seen.add(x.name)); }, minutes = labors => Math.max(5, Math.round(sum(labors, l => l.sets * ((l.timed ? l.amount : l.amount * 4) + 40)) / 60));
  const pool = {}; for (const l of C.guides.flatMap(g => g.labors)) pool[l.name] = pool[l.name] || l; for (const l of C.extra) pool[l.name] = l;
  const WEEKLY = { ares: 3, athena: 3, hermes: 3, artemis: 4, siren: 4, aphrodite: 4, hygieia: 5 }, MET = { ares: 3.5, athena: 3, aphrodite: 2.3, hermes: 5, artemis: 4.8, hygieia: 2.3, siren: 2.8 };
  const pathPlan = (goal, id) => { const g = C.goals[goal], rank = g.order.indexOf(id), names = (C.table[goal] || {})[id], labors = names ? names.map(n => pool[n]).filter(Boolean) : guideOf(id).labors, slow = rank < 2 ? 1 : rank < 5 ? 1.25 : 1.5; return { goal, g, guide: guideOf(id), rank, labors, min: minutes(labors), see: g.see.map(x => Math.round(x * slow)) }; };
  function tonight() { const p = P.path(), g = me(); if (!p) return { plan: planned(g.labors), key: g.id, name: g.trial, min: minutes(g.labors) }; const x = pathPlan(p.goal, p.guide); return { plan: once(planned(x.labors)), key: 'coach', name: x.g.name, min: x.min }; }
  P.swaps = () => tonight().plan.some(x => x.swapped);
  const record = r => { const before = P.moon(); S.trials.push({ at: Date.now(), guide: S.guide, reps: 0, seconds: 0, labors: 0, ...r }); commit(); return P.moon() > before; };

  /* ---- the stage: a full screen over either view. Back, Escape and Done all leave it, and the place is saved. ---- */
  const stage = (() => {
    const box = h('div.act'), cheers = h('div.cheer', { role: 'status' }), dlg = h('dialog.stage.play', { 'aria-label': 'BodyLore' }, box, cheers, ear2); let timers = [], onLeave = null, keys = null, after = null, wake = null, hush = 0;
    const clear = () => { timers.forEach(clearInterval); timers = []; };
    const awake = async () => { try { if (navigator.wakeLock && !document.hidden) wake = await navigator.wakeLock.request('screen'); } catch (e) {} };
    function shut() { if (!st.open) return; st.open = false; clear(); clearTimeout(hush); cheers.replaceChildren(); const f = onLeave; onLeave = null; f && f(); dlg.close(); box.replaceChildren(); ear2.textContent = ''; dlg.remove(); if (wake) { wake.release().catch(() => {}); wake = null; } P.redraw(); const a = after; after = null; a && a(); setTimeout(land, 60); }
    // Back on the page, the focus goes to the room that is open, so a screen reader or keyboard does not start over from the top.
    const land = () => { if (st.open || document.activeElement !== document.body) return; const r = [...document.querySelectorAll('[data-play]')].find(e => e._shown); if (r) { r.tabIndex = -1; r.focus({ preventScroll: true }); } };
    const called = e => e.getAttribute('aria-label') || e.textContent;
    // A new screen starts at its heading. With `keep`, the button in use stays in use.
    const begin = (keep, name) => { const same = keep && name && [...box.querySelectorAll('button')].find(b => called(b) === name && !b.disabled), to = same || box.querySelector('h2') || box.querySelector('button'); if (!to) return; if (!same && to.tagName === 'H2') to.tabIndex = -1; to.focus({ preventScroll: true }); };
    const st = {
      open: false,
      // show(screen, {tone, leave}) puts a screen on the stage. `leave` runs if the person goes away from it.
      show(node, o = {}) {
        const used = box.contains(document.activeElement) && document.activeElement.tagName === 'BUTTON' ? called(document.activeElement) : ''; clear(); clearTimeout(hush); cheers.replaceChildren(); onLeave = o.leave || null; keys = o.keys || null; dlg.dataset.tone = o.tone || 'night'; box.replaceChildren(...[node].flat()); box.scrollTop = 0; dlg.scrollTop = 0;
        if (!st.open) { st.open = true; document.body.append(dlg); dlg.showModal(); history.pushState({ ...(history.state || {}), stage: 1 }, ''); awake(); }
        begin(o.keep, used);
      },
      every(ms, fn) { const t = setInterval(fn, ms); timers.push(t); return t; },
      leave(then) { after = then || null; if ((history.state || {}).stage) history.back(); else shut(); },
      cheer(text, id = S.guide) { clearTimeout(hush); cheers.replaceChildren(h('div.pop1', dancing(id), h('div', h('b', guideOf(id).name), h('p', text)))); hush = setTimeout(() => cheers.replaceChildren(), 2800); },
      say(text) { clearTimeout(hush); cheers.replaceChildren(h('div.pop1.love', h('p', '♥ ' + text))); hush = setTimeout(() => cheers.replaceChildren(), 6000); }
    };
    addEventListener('popstate', () => { if (st.open && !(history.state || {}).stage) shut(); });
    dlg.addEventListener('cancel', e => { if (e.target === dlg) { e.preventDefault(); (st.back || st.leave)(); } });
    // As in the app: in a workout, Space counts a rep or starts the clock, and Return moves on. A button that has the focus keeps its own keys.
    dlg.addEventListener('keydown', e => { if (!keys || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('button,a,input,summary')) return; const f = e.key === ' ' ? keys.space : e.key === 'Enter' ? keys.enter : null; if (f) { e.preventDefault(); f(); } });
    document.addEventListener('visibilitychange', () => { if (st.open) awake(); });
    return st;
  })();
  if ((history.state || {}).stage) history.replaceState({ ...history.state, stage: 0 }, '');   // a reload in the middle of a Trial starts from the page; the place was saved
  const line = (id, moment, turn) => { const v = C.cheers[id] || C.cheers.ares, l = v[moment] || v.half; return l[Math.abs(turn) % l.length]; };

  /* ---- what we remember ---- */
  function questions() {
    const box = h('div.stack'), draw = hold(box, () => box.replaceChildren(...[['injury', 'Is anything still mending?', C.labels.injury], ['stopped', 'Why did you stop last time?', C.labels.stop.label], ['worked', 'What has worked for you before?', C.labels.worked.label]].map(([k, q, o]) => h('div', h('h2.h3', q), flow(...Object.keys(o).map(v => choice(o[v], S[k] === v, () => { S[k] = v; commit(); draw(); }))))))); draw(); return box;
  }
  // Nothing is asked before a workout. These come up on the winning screen until they are answered, and they are always in What we remember.
  function askNow(then) {
    stage.show([h('div.bar', pill('‹ Not now', then)), h('div.narrow.stack', eye(me().name + ' asks'), h('h2', 'What should we remember?'), questions(), h('p.small', medical), h('p.small', 'Your answers stay in this browser.'), gold('Save', () => { S.asked = true; commit(); then(); }))]);
  }
  // In the middle of a workout: say what is sore, and the risky moves are swapped at once.
  function sore() {
    return new Promise(done => {
      let picked = null; const d = h('dialog.how.sore.play', { 'aria-label': 'What is sore?' }), t = h('h2', { tabIndex: -1 }, 'What is sore?');
      d.append(h('div.bar', h('span'), pill('Back to workout', () => d.close())), h('div.stack', t, h('p', 'I will swap the moves that load it.'), flow(...Object.keys(C.labels.injury).map(v => choice(C.labels.injury[v], S.injury === v, () => { picked = v; d.close(); }))), h('p.small', 'If a move hurts, stop. Ask a doctor about pain or an injury.')));
      d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('cancel', e => e.stopPropagation()); d.addEventListener('close', () => { d.remove(); done(picked); }); document.body.append(d); d.showModal(); t.focus({ preventScroll: true });
    });
  }

  /* ---- how to do a move ---- */
  function howTo(x, back) {
    const f = form(x.name), tip = (t, s) => h('p', h('b.sea', t + ': '), s), d = h('dialog.how.play', { 'aria-label': 'How to: ' + x.name });
    d.append(h('div.bar', h('span'), pill(back, () => d.close())), h('div.pair', h('div.fig1', posed(figure(x.name, { cues: C.cues[x.name] || [] }), x.name)), h('div.stack', h('h2', x.name), h('p.small', x.detail), h('ol.steps', f.steps.map(s => h('li', s))), tip('Watch for', f.watch), tip('You should feel', f.feel), !x.swapped && x.l.swap ? tip('Easier', `${x.l.swap.name}. ${x.l.swap.say}`) : null, h('p.small', 'Stop if you feel sharp pain. Ask a doctor before you start if you have a health condition.'))));
    d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('cancel', e => e.stopPropagation()); return new Promise(done => { d.addEventListener('close', () => { d.remove(); done(); }); document.body.append(d); d.showModal(); const t = d.querySelector('h2'); t.tabIndex = -1; t.focus({ preventScroll: true }); d.scrollTop = 0; });
  }

  /* ---- The Trial ---- */
  const workOf = p => [p.totalReps ? many(p.totalReps, 'rep') : null, p.totalSeconds ? `${p.totalSeconds} seconds held` : null].filter(Boolean).join(' · ');
  const savedPlace = t => { const p = S.paused[t.key]; return p && t.plan[p.index] ? p : null; };
  rooms.trial = el => {
    const t = tonight(), g = me(), p = savedPlace(t), start = keep => { if (keep ? workOf(p) || Free.may('trial') : Free.may('trial')) { if (!keep) { delete S.paused[t.key]; commit(); } runTrial(tonight(), keep ? p : null); } }; let sure = false;
    const foot = h('div.foot'), feet = hold(foot, () => foot.replaceChildren(...(p ? [gold('Pick up where you left off', () => start(true)), flow(pill(sure ? 'Yes, start over' : 'Start over', () => { if (!workOf(p) || sure) start(false); else { sure = true; feet(); } }), workOf(p) ? pill('Finish here and save', () => { record({ reps: p.totalReps, seconds: p.totalSeconds, labors: p.laborsDone, path: t.key === 'coach' }); delete S.paused[t.key]; commit(); goTo('studio'); }) : null), sure ? h('p.small', `The ${workOf(p)} from this Trial will not be saved.`) : null] : [Free.count('trial'), gold('Start My Workout', () => start(false))]).filter(Boolean))); feet();
    el.replaceChildren(h('div.who1', face(g.id, 62, 14), h('div', eye(`${t.name} · ${t.min} min`), h('h2', p ? 'Your place is saved' : "Tonight's labors"), h('p.small', p ? `Labor ${ROMANS[p.index]} of ${ROMANS[t.plan.length - 1]}${workOf(p) ? ' · ' + workOf(p) : ''}` : 'Tap one to see how it is done.')), h('a.pill', { href: '#pantheon' }, 'Guides')),
      h('div.scroller.grid2', t.plan.map(x => h('button.labor', { onclick: () => howTo(x, 'Done') }, figure(x.name), h('span', h('b', x.name), h('small', x.detail), x.swapped ? h('small.sea', `Kind to your ${part()}`) : null)))), foot,
      h('p.small', 'Tap to count or turn on the camera coach right in this browser. Video stays on this device and is never saved or sent.'));
  };

  // Straight into tonight's workout, or back to the saved place in it.
  P.quick = () => { const t = tonight(), p = savedPlace(t); if (stage.open || !(p && workOf(p)) && !Free.may('trial')) return; if (!S.trials.length && !p) { S.began = Date.now(); commit(); } runTrial(t, p); };

  function runTrial(t, from) {
    const g = me(); let plan = t.plan, byRep = load('byrep', false), pressed = 0; const T = { index: 0, set: 1, reps: 0, setsDone: 0, totalReps: 0, totalSeconds: 0, laborsDone: 0, ...(from || {}) }; let paid = !!(from && workOf(from)), ends = 0, over = false, halfSaid = false, tenSaid = false;
    const x = () => plan[T.index], done = () => T.setsDone >= x().l.sets, last = () => T.index === plan.length - 1, any = () => T.totalReps + T.totalSeconds > 0;
    let stopCam = null;
    const camOff = () => { if (stopCam) { const fn = stopCam; stopCam = null; fn(); } };
    const park = () => { if (over || !(any() || T.index)) return; S.paused[t.key] = { ...T }; save('saga', S); }, hide = () => { if (document.hidden) { camOff(); park(); } }, leave = () => { camOff(); document.removeEventListener('visibilitychange', hide); removeEventListener('pagehide', park); park(); stage.back = null; P.paintSky(); };
    document.addEventListener('visibilitychange', hide); addEventListener('pagehide', park);
    const worked = () => { if (!paid) { paid = true; Free.spend('trial'); } };
    // The last set of a move opens the next move by itself. It waits there, so there is time to breathe.
    const endSet = () => { T.setsDone++; pressed = Date.now(); buzz(40); if (done()) { camOff(); T.laborsDone++; return onward(line(g.id, 'labor', T.setsDone + T.index)); } T.set++; stage.cheer(line(g.id, 'set', T.setsDone + T.index)); park(); };
    function onward(word) { camOff(); ends = 0; if (last()) { if (T.laborsDone) power(); else finish(0); return; } T.index++; T.set = 1; T.reps = 0; T.setsDone = 0; park(); labor(); stage.cheer(word || line(g.id, 'begin', T.index)); }
    let coachLoad = null;
    const loadCoach = () => coachLoad || (coachLoad = new Promise((ok, no) => { if (P.Coach) return ok(P.Coach); const s = document.createElement('script'); s.src = BASE + 'play/coach.js?v=1'; s.onload = () => ok(P.Coach); s.onerror = () => { coachLoad = null; s.remove(); no(new Error('load')); }; document.head.append(s); }));
    function labor() {
      camOff();
      if (done()) return onward();   // a place saved by the older screen, which stopped on a finished move
      const a = x(), f = form(a.name), l = a.l, fig = posed(figure(a.name, { cues: C.cues[a.name] || [] }), a.name), figWrap = h('div.fig1', fig), num = h('b'), unit = h('span'), note = h('p.setof'), main = h('button.gold.big1'), way = l.timed ? null : pill('', () => { byRep = !byRep; save('byrep', byRep); paint(); announce(byRep ? 'Each tap counts one rep.' : 'Each tap counts a whole set.'); });
      const camBtn = pill('Camera coach', async () => {
        if (stopCam) { camOff(); return; }
        camBtn.textContent = 'Starting camera…';
        try {
          const Coach = await loadCoach();
          if (!stage.open) return;
          if (!l.timed && !byRep) { byRep = true; save('byrep', true); paint(); }
          camBtn.textContent = 'Stop camera';
          stopCam = Coach.startCamera(figWrap, a.name, {
            onRep: () => {
              if (!stage.open || l.timed) return;
              T.reps++; T.totalReps++; buzz(12); worked(); announce(`${T.reps} of ${l.amount}`);
              if (T.reps >= l.amount) { T.reps = 0; endSet(); }
              else if (T.reps === (l.amount / 2 | 0)) stage.cheer(line(g.id, 'half', T.set + T.index));
              else if (T.reps === l.amount - 2 && l.amount > 6) stage.cheer(line(g.id, 'last', T.set + T.index));
              paint();
            },
            onHold: sec => {
              if (!stage.open || !l.timed) return;
              T.reps += sec; T.totalSeconds += sec; worked();
              if (T.reps >= l.amount) { T.reps = 0; announce('Time is up.'); endSet(); }
              paint();
            },
            onStop: msg => {
              stopCam = null;
              camBtn.textContent = 'Camera coach';
              figWrap.replaceChildren(fig);
              if (msg) announce(msg);
            }
          });
        } catch (e) {
          camBtn.textContent = 'Camera coach';
          figWrap.replaceChildren(fig);
          announce('Camera coach could not load. You can tap to count.');
        }
      });
      const paint = () => {
        const left = ends ? Math.max(0, Math.ceil((ends - Date.now()) / 1000)) : Math.max(0, l.amount - (l.timed && stopCam ? T.reps : 0)); num.textContent = l.timed ? left : byRep ? T.reps : l.amount; unit.textContent = l.timed ? 'seconds' : byRep ? `of ${l.amount} reps` : 'reps'; note.textContent = `Set ${T.set} of ${l.sets}${!a.swapped && l.gear ? ' · ' + l.gear : ''}`;
        main.textContent = l.timed ? ends ? 'Stop the Clock' : 'Start the Clock' : byRep ? 'Count a Rep' : T.set < l.sets ? 'Set Done' : last() ? 'Done, Finish' : 'Done, Next Move'; if (way) way.textContent = byRep ? 'Count whole sets' : 'Count each rep'; fig._f.o.mirrored !== !!(f.sides && T.set % 2 === 0) && fig.set({ mirrored: !!(f.sides && T.set % 2 === 0) });
      };
      main.onclick = () => {
        if (Date.now() - pressed < 500) return;   // a double tap never skips a set
        if (l.timed) { ends = ends ? 0 : Date.now() + l.amount * 1000; halfSaid = tenSaid = false; paint(); announce(ends ? `Go. ${l.amount} seconds.` : 'The clock is stopped.'); return; }
        if (!byRep) { T.totalReps += l.amount - T.reps; T.reps = 0; worked(); announce(`Set ${T.set} done.`); endSet(); return paint(); }
        T.reps++; T.totalReps++; buzz(12); worked(); announce(`${T.reps} of ${l.amount}`); if (T.reps === l.amount) { T.reps = 0; endSet(); } else if (T.reps === l.amount / 2 | 0) stage.cheer(line(g.id, 'half', T.set + T.index)); else if (T.reps === l.amount - 2 && l.amount > 6) stage.cheer(line(g.id, 'last', T.set + T.index)); paint();
      };
      const paused = async f => { park(); const rest = ends ? Math.max(1000, ends - Date.now()) : 0; ends = 0; paint(); const r = await f(); return [r, rest]; }, back = rest => { if (rest && stage.open) ends = Date.now() + rest; paint(); };
      const help = async () => { const [, rest] = await paused(() => howTo(a, 'Back to workout')); back(rest); };
      const hurts = async () => {
        const [v, rest] = await paused(sore); if (!stage.open) return; if (v == null || v === S.injury) return back(rest);
        S.injury = v; commit(); plan = tonight().plan; const at = plan.findIndex(y => y.l === l); T.index = at < 0 ? Math.min(T.index, plan.length - 1) : at;
        if (at >= 0 && x().name === a.name) { back(rest); if (v !== 'none') stage.cheer(`I will remember your ${v}. This move stays the same. If it hurts, skip it.`); return; }
        T.reps = 0; if (at < 0) { T.set = 1; T.setsDone = 0; } park(); labor(); stage.cheer(x().swapped ? `Swapped. ${x().name} is kinder to your ${v}.` : `Back to ${x().name}.`);
      };
      fig.onclick = help; paint();
      stage.show([h('div.bar', pill('‹ Back', () => stage.leave()), h('span.eye', `Move ${T.index + 1} of ${plan.length}`), pill('How to', help)),
        h('div.pair', figWrap, h('div.stack.mid.simple', h('h2', a.name), note, h('div.num', num, unit), h('p.tip1', a.say), a.swapped ? h('p.small.sea', `In place of ${l.name.toLowerCase()}, to be kind to your ${part()}.`) : null, main, h('div.flow.side2', camBtn, way, pill('Something sore?', hurts), pill(last() ? 'Finish' : 'Skip', () => onward())), !S.asked && !any() ? h('p.small', 'For general fitness, not medical advice. If a move hurts, stop.') : null))], { tone: 'temple', leave, keys: { space: () => main.click(), enter: () => onward() } });
      stage.every(200, () => { if (!ends) return; const left = Math.ceil((ends - Date.now()) / 1000); if (!tenSaid && l.amount > 15 && left <= 10 && left > 0) { tenSaid = true; announce('10 seconds left'); } if (!halfSaid && l.amount >= 20 && left <= l.amount / 2) { halfSaid = true; stage.cheer(line(g.id, 'half', T.set + T.index)); } if (left <= 0) { ends = 0; T.totalSeconds += l.amount; worked(); announce('Time is up.'); endSet(); } paint(); });
    }
    function finish(seconds) {
      over = true; T.totalSeconds += seconds; delete S.paused[t.key]; if (!any()) { commit(); stage.leave(() => goTo('sky')); return; }
      const newMoon = record({ reps: T.totalReps, seconds: T.totalSeconds, labors: T.laborsDone, path: t.key === 'coach' }); buzz([60, 60, 120]);
      stage.show(h('div.narrow.stack.mid.win', seconds >= 40 ? h('div.fig2', dancing(g.id)) : h('div.laurel', { 'aria-hidden': 'true' }, '🏆'), seconds >= 40 ? h('b.goldtext', `Power Round won with ${g.name}`) : null, eye('The Trial is won'), h('h2', newMoon ? 'A new moon rises' : S.trials.length === 1 ? 'The first strike of the chisel' : 'One more strike of the chisel'), h('p', [`${T.laborsDone} of ${plan.length} labors`, workOf(T)].filter(Boolean).join(' · ')), S.asked ? h('p.quote', `“${g.quote}”`) : h('div.askcard', h('p', h('b', 'Now the boring part.'), ' Three quick questions, so your next workout fits you.'), pill('Answer them now', () => askNow(() => goTo('studio'))), h('p.small', 'Or leave it. I will ask again next time.')), gold('See your statue', () => goTo('studio')), quiet('Return to the Sky', () => goTo('sky'))), { tone: 'temple', leave });
    }
    function power() {
      const a = plan[Math.min({ artemis: 1, siren: 1 }[g.id] || 0, plan.length - 1)], LEN = 40; let end = 0, told = ''; const said = new Set(), big = h('b.lead'), sec = h('b'), ring = h('div.ring1', { hidden: true, role: 'timer', 'aria-label': 'Seconds left' }, sec), info = h('p.small', `${a.name}. ${a.say}`), sub = h('p', `${LEN} seconds with ${g.name}, side by side`), foot = h('div.stack.mid');
      const secs = () => Math.max(0, Math.ceil((end - Date.now()) / 1000));
      foot.append(gold('Start the Power Round', () => { end = Date.now() + (LEN + 3) * 1000; sub.textContent = a.name; info.remove(); foot.replaceChildren(quiet('Stop here', () => { const s = secs(); finish(s > LEN ? 0 : LEN - s); })); }), quiet('Not tonight', () => finish(0)));
      stage.show(h('div.stack.mid.power', eye('Bonus', g.aura), h('h2.shine', 'Power Round'), sub, h('div.duel', { style: `--t:${g.aura}` }, h('div', posed(godly(g.id, a.name), a.name, g.name), h('b.goldtext', g.name)), h('div', posed(figure(a.name, { mirrored: true, tunic: '#6B5BA8' }), a.name), h('b', 'You')), big), ring, info, foot), { tone: 'temple', leave });
      stage.every(100, () => { if (!end) return; const s = secs(), lead = s - LEN; const word = lead > 0 ? String(lead) : 'Go!'; if (word !== told) { told = word; announce(word); } big.textContent = lead > 0 ? lead : ''; ring.hidden = lead > 0; if (lead > 0) return; ring.style.setProperty('--p', Math.max(0, (end - Date.now()) / 1000 / LEN)); sec.textContent = s; for (const [at, m] of [[LEN, 'power'], [LEN / 2, 'powerHalf'], [10, 'powerEnd']]) if (s <= at && s > at - 3 && !said.has(at)) { said.add(at); stage.cheer(line(g.id, m, 0)); } if (s <= 0) { end = 0; finish(LEN); } });
    }
    labor(); if (!from) stage.cheer(line(g.id, 'begin', 0));
  }

  /* ---- The Studio ---- */
  const SEAM = { knee: [95, 252], back: [100, 138], shoulder: [160, 108], ankle: [97, 314] };
  function statue(m) {
    const s = SEAM[S.injury]; let v = ''; if (s) { let [x, y] = s; v = `M${x} ${y}`; for (const [a, b] of [[4, -6], [-3, -5], [5, -7], [-2, -5]]) v += `L${x += a} ${y += b}`; }
    const box = h('div.statue', h('img', { src: `${BASE}img/moon${m}.webp`, alt: `Your marble statue at moon ${ROMANS[m]} of VI${m >= 3 ? ', wearing the laurel' : ''}${s ? `, with a seam of gold on the ${part()}` : ''}`, width: 220, height: 400 }));
    box.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 220 400" aria-hidden="true">${v ? `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${v}" stroke="#7A5518" stroke-opacity=".7" stroke-width="3.2"/><path d="${v}" stroke="#F0C869" stroke-width="2"/></g>` : ''}<g font-size="12" font-weight="700" letter-spacing="2" text-anchor="middle"><text x="114" y="356" fill="#fff" fill-opacity=".35">${m === 5 ? 'COMPLETE' : 'MOON ' + ROMANS[m]}</text><text x="113.500" y="355" fill="#3A332B">${m === 5 ? 'COMPLETE' : 'MOON ' + ROMANS[m]}</text></g></svg>`); return box;
  }
  rooms.studio = el => {
    const now = P.moon(), n = S.trials.length, reps = sum(S.trials, t => t.reps), held = sum(S.trials, t => t.seconds); let m = now;
    const draw = hold(el, () => {
      const hide = load('hide', false), out = m > now ? [[`Opens at ${MOONS[m]} Trials`, 'trial'], [`${MOONS[m] - n} to go`, 'trial'], m === 3 && ['Earns the laurel', 3]] : [...(hide ? [n ? ['Stone is falling away', 'book'] : ['The first strike awaits', 'trial']] : [[`Trials: ${n}`, 'book'], [`Reps: ${reps.toLocaleString()}`, 'book'], held && [`Time: ${held / 60 | 0}m ${held % 60}s`, 'book'], now < 5 && [`Next moon in ${MOONS[now + 1] - n}`, now + 1]]), now >= 3 && ['Laurel earned', 3]];
      const st = statue(m), slide = h('input', { type: 'range', min: 0, max: 5, step: 1, value: m, 'aria-label': 'Watch it take shape, moon by moon', 'aria-valuetext': `Moon ${ROMANS[m]} of VI${m > now ? ', not yet carved' : ''}`, oninput: e => { m = +e.target.value; draw(); } }); st.onclick = () => { m = (m + 1) % 6; draw(); };
      el.replaceChildren(h('div.pair.tight', st, h('div.stack', h('p.small', m === now ? `Moon ${ROMANS[m]} of VI` : `Moon ${ROMANS[m]}, ${m > now ? 'not yet carved' : 'already carved'}`), S.injury !== 'none' ? h('p.small.goldtext', `Your ${part()}, mended in gold`) : null, h('label.lab1', 'Watch it take shape, moon by moon', slide), flow(...out.filter(Boolean).map(([t, to]) => pill(t, () => { if (typeof to === 'number') { m = to; draw(); } else goTo(to); }))), pill(hide ? 'Show numbers' : 'Hide numbers', () => { save('hide', !hide); draw(); }), h('p.small', 'Carved by finished Trials, never by your weight. A statue, not a mirror.'))));
    }); draw();
  };

  /* ---- The Book: your story, and the Body Log ---- */
  const longDate = (t, o) => new Date(t).toLocaleDateString('en-US', o || { month: 'long', day: 'numeric', year: 'numeric' }), lower = s => s.startsWith('I ') ? s : s[0].toLowerCase() + s.slice(1), listed = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  function leaves() {
    const L = C.labels, m = P.moon(), n = S.trials.length, g = me(), last = S.trials[n - 1], out = [['Before', 'The old days', L.stop.story[S.stopped] + ' ' + L.worked.story[S.worked], lower(L.stop.label[S.stopped]) + '.']];
    if (S.injury !== 'none') out.push(['Before', 'The ' + part(), `Your ${part()} is still mending. Labors that load it are changed before you meet them, and your statue carries it as a seam of gold.`, `go gently with your ${part()}.`]);
    for (let i = 1; i <= m; i++) { const t = S.trials[MOONS[i] - 1]; out.push([longDate(t.at), P.CHAPTERS[i], `${guideOf(t.guide).name} stood with you as Trial ${MOONS[i]} was won, and the sculptor uncovered a little more of you.`, `moon ${ROMANS[i]} reached.`]); }
    out.push(last ? ['Now · ' + P.night(), 'The return', `${g.name} walks with you now. Your last Trial was with ${guideOf(last.guide).name} on ${longDate(last.at, { weekday: 'long', month: 'long', day: 'numeric' })}: ${last.practice ? `${Math.max(1, last.seconds / 60 | 0)} min of ${last.practice.toLowerCase()}` : `${many(last.labors, 'labor')}, ${many(last.reps, 'rep')}`}.`, `${many(n, 'Trial')} finished, ${sum(S.trials, t => t.reps).toLocaleString()} reps in all.`] : ['Now · ' + P.night(), 'The return', `${g.name} has answered your call. The temple is swept, the stone is waiting, and the first line of this page is yours to write.`, 'your first Trial is still ahead.']);
    out.push(m < 5 ? ['Not yet written', P.CHAPTERS[m + 1], `This page opens when you have finished ${MOONS[m + 1]} Trials. It writes itself.`, `${MOONS[m + 1] - n} more ${MOONS[m + 1] - n === 1 ? 'Trial' : 'Trials'} to go.`] : ['Still to come', 'Beyond the stone', 'Your statue is complete. From here, every Trial is for the love of it.', 'forty Trials, and counting.']); return out;
  }
  function answers() {
    const L = C.labels, g = me(), sw = planned(g.labors).filter(x => x.swapped);
    return [['What are you protecting?', S.injury === 'none' ? 'You told me nothing is mending. If that changes, tell me in What we remember and I will change your Trials.' : sw.length ? `I watch your ${part()}. With ${g.name} I swapped ${listed(sw.map(x => `${x.l.name.toLowerCase()} for ${x.name.toLowerCase()}`))}.` : `Your ${part()} is on my mind. I did not need to swap anything in ${g.name}'s Trial, but stop if something hurts.`], ['Why did I stop last time?', L.stop.story[S.stopped] + ' ' + L.stop.plan[S.stopped]], ['What worked before?', L.worked.story[S.worked]]];
  }
  rooms.book = el => {
    const all = leaves(), asks = answers(); let i = all.length - 2, q = 0;
    const draw = hold(el, () => { const [when, title, body, note] = all[i], turn = (t, d, l) => h('button.turn', { 'aria-label': l, disabled: !all[i + d], onclick: () => { i += d; draw(); announce(`Page ${i + 1} of ${all.length}: ${all[i][1]}`); } }, t); el.replaceChildren(h('div.scroller.stack', flow(h('a.pill', { href: '#log' }, 'Body Log'), h('a.pill', { href: '#night' }, 'Night Log')), h('div.leaf', eye(when), h('h2', title), h('p.drop', body), h('p.small', h('b', 'Remembered: '), note), h('div.turns', turn('‹', -1, 'Previous page'), h('i', `page ${i + 1} of ${all.length}`), turn('›', 1, 'Next page'))), h('div', h('b.lab1', 'Ask Hygieia'), flow(...asks.map((a, k) => choice(a[0], k === q, () => { q = k; draw(); })))), speech('Hygieia', h('p', asks[q][1])))); }, true); draw();
  };

  /* ---- The Night Log ---- */
  const moonFace = (d, w) => { const e = h('span.moonface', { style: `width:${w}px` }); e.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#2A2745"/><path fill="#F2E6B8" d="${P.litPath(P.phase(+d))}"/></svg>`; return e; };
  const REST = [['⛈️', '#FF8A5B', 'Poseidon was restless, and so were you. An easier night of training is allowed.'], ['☁️', '#B9B2C9', 'Sleep came and went. Start light, and see how it feels.'], ['🌙', '#5CC8C2', 'A quiet sea and a fair wind. The temple is ready when you are.'], ['✨', '#F2E6B8', "You slept like Endymion, under the moon's own watch."]];
  rooms.night = el => {
    const today = P.midnight(), week = [6, 5, 4, 3, 2, 1, 0].map(n => { const d = new Date(today); d.setDate(d.getDate() - n); return d; }); let day = week[6], keep = null;
    const draw = hold(el, () => {
      const k = dayKey(day), r = S.nights[k], on = S.trials.filter(t => dayKey(new Date(t.at)) === k), now = k === dayKey(today);
      el.replaceChildren(h('div.scroller.stack', h('div.mid', eye(P.phaseName(P.phase(Date.now())), '#F2E6B8'), h('div.bigmoon', moonFace(Date.now(), 92))), h('div.week', week.map(d => { const q = S.nights[dayKey(d)]; const full = (+d === +today ? 'Today, ' : '') + longDate(d, { weekday: 'long', month: 'long', day: 'numeric' }), slept = q == null ? 'Sleep not logged' : P.RESTS[q][0] + ' sleep', won = S.trials.some(t => dayKey(new Date(t.at)) === dayKey(d)); return h('button', { 'aria-pressed': d === day, 'aria-label': `${+d === +today ? full : longDate(d, { weekday: 'short', month: 'long', day: 'numeric' })}. ${slept}.${won ? ' You trained.' : ''}`, onclick: () => { day = d; draw(); } }, moonFace(+d + 432e5, 30), h('small.short', +d === +today ? 'Today' : longDate(d, { weekday: 'short' })), h('small.short', { 'aria-hidden': 'true' }, q == null ? '○' : REST[q][0]), h('small.short', { 'aria-hidden': 'true' }, won ? '🔥' : '\u00a0'), h('small.long', full), h('small.long', slept + (won ? ' · trained' : ''))); })),
        h('div.card1.stack', h('h2.h3', now ? 'Last night' : 'The night before ' + longDate(day, { weekday: 'long', month: 'long', day: 'numeric' })), h('p.quote', r == null ? 'How did you sleep? Tap one, and this night goes into your log.' : REST[r][2]), h('div.four', REST.map((x, n) => h('button', { 'aria-pressed': r === n, style: `--c:${x[1]}`, onclick: () => { if (r === n) delete S.nights[k]; else S.nights[k] = n; commit(); draw(); } }, h('span', { 'aria-hidden': 'true' }, x[0]), h('b.nm', P.RESTS[n][0])))), on.length ? on.map(t => h('p.small.ember', `🔥 ${t.practice ? t.practice : 'Trial'} with ${guideOf(t.guide).name}${t.practice ? '' : ', ' + many(t.reps, 'rep')}`)) : now ? h('a.pill', { href: '#trial' }, "Tonight's Trial is waiting") : null),
        keep || (keep = h('div.stack')), h('p.small', 'This is a keepsake, not medical advice. Everything here stays on this device.')));
    }, true); draw();
    library().then(L => { const all = L.deities.flatMap(d => d.entries.map(e => [e, d.id])); keep.replaceChildren(h('h2.h3', 'Keepers of the night'), ...['hypnos', 'nyx', 'morpheus', 'endymion'].map(id => all.find(x => x[0].id === id)).filter(Boolean).map(([e, d]) => h('button.row1', { onclick: () => tell(e, 'hygieia') }, h('span', h('b', e.title), h('small', e.hook))))); }).catch(() => {});
  };

  /* ---- The Body Log ---- */
  const LB = .45359237, us = /-(US|LR|MM)\b/i.test(navigator.language) || navigator.language === 'en', facts = () => S.body || { cm: null, born: null, sex: 'unsaid', goalKg: null, weights: {}, meals: [] };
  const B = {
    kg: f => { const k = Object.keys(f.weights).sort().pop(); return k ? f.weights[k] : null; }, age: f => f.born ? new Date().getFullYear() - f.born : null, adult: f => (B.age(f) || 0) > 18, bmi: f => { const k = B.kg(f); return k && f.cm ? k / (f.cm / 100) ** 2 : null; },
    band: b => b < 18.5 ? 'Underweight' : b < 25 ? 'Healthy weight' : b < 30 ? 'Overweight' : 'Obesity', resting: f => { const k = B.kg(f); return k && f.cm && B.adult(f) ? 10 * k + 6.25 * f.cm - 5 * B.age(f) + (f.sex === 'male' ? 5 : f.sex === 'female' ? -161 : -78) : null; },
    goalOK: f => B.adult(f) && f.goalKg && f.cm ? f.goalKg / (f.cm / 100) ** 2 >= 18.5 : false, toLose: f => { const k = B.kg(f); return B.goalOK(f) && k && k - f.goalKg > .4 ? k - f.goalKg : null; },
    note: f => { if (!f.goalKg) return null; if (!B.adult(f) || !f.cm) return 'Goal weights need your height and birth year, and are for adults.'; if (!B.goalOK(f)) return 'That goal would be below a healthy weight for your height, so BodyLore will not plan for it. A doctor can help you choose a kind one.'; const b = B.bmi(f); return b == null ? 'Your goal is saved. Add your weight to see about how long it could take.' : b < 18.5 ? 'Your goal is in the healthy range for your height. A doctor can help you reach it safely.' : null; },
    daily: f => { const r = B.resting(f); if (r == null) return null; const uses = r * 1.4; return Math.round((B.toLose(f) == null ? uses : Math.min(uses, Math.max(uses - 500, r, f.sex === 'female' ? 1200 : 1500))) / 10) * 10; },
    weeks: f => { const t = B.toLose(f); if (t == null) return null; const lb = Math.round(t / LB * 10) / 10, fast = Math.max(1, Math.ceil(lb / 2)); return [fast, Math.max(fast, Math.ceil(lb))]; },
    burned: (met, kg, min) => Math.round(met * kg * min / 60)
  };
  const kilos = kg => `${+(us ? kg / LB : kg).toFixed(1)} ${us ? 'lb' : 'kg'}`, tall = cm => us ? `${Math.round(cm / 2.54) / 12 | 0} ft ${Math.round(cm / 2.54) % 12} in` : Math.round(cm) + ' cm';
  function chart(f) {
    const p = Object.keys(f.weights).sort().slice(-60).map(k => [+new Date(k + 'T12:00'), us ? f.weights[k] / LB : f.weights[k]]); if (p.length < 2) return null;
    const x0 = p[0][0], x1 = p[p.length - 1][0], ys = p.map(a => a[1]), lo = Math.min(...ys), hi = Math.max(...ys), pad = Math.max(1, (hi - lo) * .15), X = x => 44 + (x - x0) / (x1 - x0) * 244, Y = y => 12 + (hi + pad - y) / (hi - lo + 2 * pad) * 84, e = h('div.chart', { role: 'img', 'aria-label': `Weight from ${ys[0].toFixed(1)} to ${ys[ys.length - 1].toFixed(1)}` });
    e.innerHTML = `<svg viewBox="0 0 300 118"><g stroke="#3A3560"><path d="M44 ${Y(hi)}H292M44 ${Y(lo)}H292"/></g><g fill="#B9B2C9" font-size="10"><text x="38" y="${Y(hi) + 3}" text-anchor="end">${hi.toFixed(1)}</text>${hi - lo > .2 ? `<text x="38" y="${Y(lo) + 3}" text-anchor="end">${lo.toFixed(1)}</text>` : ''}<text x="44" y="114">${longDate(x0, { month: 'short', day: 'numeric' })}</text><text x="292" y="114" text-anchor="end">${longDate(x1, { month: 'short', day: 'numeric' })}</text></g><polyline fill="none" stroke="#E9B949" stroke-width="2" points="${p.map(a => X(a[0]).toFixed(1) + ',' + Y(a[1]).toFixed(1)).join(' ')}"/>${p.map(a => `<circle cx="${X(a[0]).toFixed(1)}" cy="${Y(a[1]).toFixed(1)}" r="3" fill="#E9B949"/>`).join('')}</svg>`; return e;
  }
  rooms.log = el => {
    let asking = null, wrong = ''; const put = c => { S.body = { ...facts(), ...c }; commit(); draw(); };
    const ASK = { weight: ["Today's weight", us ? 'pounds' : 'kg', us ? 'In pounds.' : 'In kilograms.'], goal: ['Goal weight', us ? 'pounds' : 'kg', us ? 'In pounds.' : 'In kilograms.'], height: ['Your height', us ? 'inches' : 'cm', us ? 'In inches. 5 feet 6 inches is 66.' : 'In centimeters.'], born: ['Birth year', '1990', 'Used for the calorie math, and to keep weight goals for adults only.'] };
    // Saying "banana 105" fills both boxes.
    const heard = (a, n) => { const m = !n.value.trim() && /^(.*\S)\s(\d{1,4})(?: ?(?:k?cal|calories|kilocalories))?\.?$/i.exec(a.value.trim()); if (m) { a.value = m[1]; n.value = m[2]; } };
    const off = () => { wrong = 'That number looks off. Please check it and try again.'; draw(); };
    function take(k, v) { const n = parseFloat(String(v).replace(',', '.')); if (!isFinite(n)) return off(); wrong = ''; const kg = us ? n * LB : n, cm = us ? n * 2.54 : n, okKg = kg >= 25 && kg <= 350; if (k === 'weight' && okKg) { asking = null; put({ weights: { ...facts().weights, [dayKey(new Date())]: kg } }); } else if (k === 'goal' && okKg) { asking = null; put({ goalKg: kg }); } else if (k === 'height' && cm >= 100 && cm <= 240) { asking = null; put({ cm }); } else if (k === 'born' && n >= 1900 && n <= new Date().getFullYear()) { asking = null; put({ born: Math.floor(n) }); } else off(); }
    const form1 = (...ks) => ks.includes(asking) ? h('form.ask1', { onsubmit: e => { e.preventDefault(); take(asking, e.target.querySelector('input').value); } }, h('label.lab1', ASK[asking][0], h('input', { type: 'text', inputMode: 'decimal', placeholder: ASK[asking][1], autocomplete: 'off' })), h('button.pill', { type: 'submit' }, 'Save'), pill('Cancel', () => { asking = null; wrong = ''; draw(); }), h('p.small', { role: 'status' }, wrong || ASK[asking][2])) : null, ask = k => { asking = k; wrong = ''; draw(); const i = el.querySelector('.ask1 input'); i && i.focus(); };
    function paint1() {
      const f = facts(), kg = B.kg(f), meals = f.meals.filter(m => isToday(m.at)), eaten = sum(meals, m => m.kcal), aim = B.daily(f), burn = kg == null ? null : sum(S.trials.filter(t => isToday(t.at)), t => B.burned(t.practice ? 2.3 : MET[t.guide] || 3, kg, (t.reps * 4 + t.seconds) * 1.5 / 60)), b = B.bmi(f), w = B.weeks(f), stat = (t, v, c) => h('div', h('b', { style: `color:${c}` }, v), h('small', t)), bar = meter(); if (aim) bar.at(eaten / aim);
      const old = [...new Set(f.meals.map(m => m.name))].slice(-20);
      el.replaceChildren(h('div.scroller.stack', h('p.small', 'Everything here is optional and stays on this device. Your statue never depends on it.'),
        h('div.card1.stack', h('h2.h3', 'Today'), h('div.stats', stat('Eaten', eaten.toLocaleString(), '#E9B949'), stat('Burned in Trials', burn == null ? '–' : burn, '#FF8A5B'), stat('Daily guide', aim ? aim.toLocaleString() : '–', '#5CC8C2')), aim ? [bar, h('p.small', 'The daily guide is an estimate, not a limit. Eat more when you are hungry or train hard.')] : h('p.small', f.born && !B.adult(f) ? 'Daily calorie guides are for adults, so this one stays off. Food is fuel, and you are still growing.' : 'Add your weight, height and birth year to see a daily guide. Calories burned need your weight.'),
          meals.map(m => h('div.meal', h('span', m.name), h('small', m.kcal + ' kcal'), h('button', { 'aria-label': 'Remove ' + m.name, onclick: () => put({ meals: f.meals.filter(x => x !== m) }) }, '✕'))),
          h('form.food', { onsubmit: e => { e.preventDefault(); const [a, n] = e.target.querySelectorAll('input'); heard(a, n); const k = parseInt(n.value.replace(/[^\d.]/g, ''), 10); if (!(k >= 1 && k <= 5000)) { n.setCustomValidity('Use a number from 1 to 5000.'); n.reportValidity(); return; } put({ meals: [...f.meals.filter(m => Date.now() - m.at < 60 * 864e5), { at: Date.now(), name: a.value.trim().slice(0, 40) || 'Food', kcal: k }] }); announce(`Added. ${sum(facts().meals.filter(m => isToday(m.at)), m => m.kcal)} kcal today.`); } }, h('input', { type: 'text', 'aria-label': 'Food', placeholder: 'Food', list: 'bl-foods', maxLength: 60, onchange: e => heard(...e.target.form.querySelectorAll('input')) }), h('input', { type: 'text', inputMode: 'numeric', 'aria-label': 'kcal', placeholder: 'kcal', oninput: e => e.target.setCustomValidity('') }), h('button.pill', { type: 'submit' }, 'Add'), h('datalist', { id: 'bl-foods' }, old.map(o => h('option', { value: o }))))),
        h('div.card1.stack', h('div.split', h('h2.h3', 'Weight'), h('b.goldtext', kg == null ? 'Not set' : kilos(kg))), chart(f), b && B.adult(f) ? [h('p', h('b', `BMI ${b.toFixed(1)} · ${B.band(b)}`)), h('p.small', 'BMI compares weight with height. It cannot see muscle, age or health, so treat it as one small clue.')] : null, w ? h('p', `Goal: ${kilos(f.goalKg)}, about ${w[0]} to ${w[1]} weeks at 1 to 2 pounds a week.`) : B.note(f) ? h('p', B.note(f)) : null, flow(pill(kg == null ? 'Add weight' : "Log today's weight", () => ask('weight')), pill(f.goalKg ? 'Change goal' : 'Set a goal', () => ask('goal')), f.goalKg ? pill('Remove goal', () => put({ goalKg: null })) : null), form1('weight', 'goal')),
        h('div.card1.stack', h('h2.h3', 'About you'), h('button.split', { onclick: () => ask('height') }, 'Height', h('b.goldtext', f.cm ? tall(f.cm) : 'Add')), h('button.split', { onclick: () => ask('born') }, 'Birth year', h('b.goldtext', f.born || 'Add')), form1('height', 'born'), h('p.small', 'Sex, for the calorie math'), flow(...[['female', 'Female'], ['male', 'Male'], ['unsaid', 'Rather not say']].map(([v, t]) => choice(t, f.sex === v, () => put({ sex: v })))), S.body ? quiet('Erase the Body Log', () => { S.body = null; commit(); draw(); }) : null),
        fold('Where these numbers come from', h('p.small', 'Daily energy uses the Mifflin-St Jeor equation (1990) with light activity. Estimates can be off by a few hundred calories. If you are pregnant, have a health condition or have had an eating disorder, ask a doctor before using calorie or weight goals.'), h('p.links', link('BMI categories, CDC', 'https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html'), link('Losing weight at a steady pace, CDC', 'https://www.cdc.gov/healthy-weight-growth/losing-weight/index.html'), link('Energy used by exercise, 2024 Adult Compendium', 'https://pacompendium.com/conditioning-exercise'), link('The Mifflin-St Jeor equation', 'https://pubmed.ncbi.nlm.nih.gov/2305711/')))));
    } const draw = hold(el, paint1, true); draw();
  };

  /* ---- Ask your coach: the app's own word list, so what you type stays here ---- */
  const Ear = (() => {
    const flat = t => t.toLowerCase().replace(/\u2019/g, "'"), has = (t, l) => l.some(x => t.includes(x));
    const WORDS = [['abs', [' abs', ' ab ', 'six pack', 'six-pack', 'sixpack', 'core', 'stomach', 'belly', 'tummy']], ['arms', ['arms', 'bicep', 'tricep', 'chest', 'shoulders', 'upper body', 'push-up', 'pushup', 'push up']], ['legs', ['leg', 'glute', 'butt', 'booty', 'thigh', 'calves', 'squat', 'lower body']], ['lean', ['weight', 'pounds', ' lbs', ' kilos', ' fat', 'slim', 'skinny', 'thinner', 'diet', 'lean', 'cut ', 'tone']], ['endurance', ['run', 'cardio', 'endurance', 'stamina', '5k', 'marathon', 'swim']], ['stretch', ['stretch', 'flexib', 'splits', 'mobility', 'stiff', 'touch my toes', 'tight']], ['calm', ['calm', 'stress', 'sleep', 'anxi', 'relax', 'meditat', 'breathe', 'breath', 'unwind']], ['strong', ['strong', 'strength', 'muscle', 'lift', 'bulk', 'power', 'warrior', 'buff', 'jacked', 'bigger']], ['energy', ['energy', 'tired', 'move more', 'get moving', 'healthy', 'fit ', 'in shape', 'workout', 'work out']]];
    function wish(t) {   // weight can go either way, so the direction is worked out first
      const not = /\b(?:don't|dont|do not|not|without|never|stop|avoid|prevent)\s+(?:(?:want|wanna|trying|like|need)\s+)?(?:to\s+)?$/, find = (r, neg) => [...t.matchAll(r)].some(m => not.test(t.slice(0, m.index)) === neg);
      const lose = /\b(?:(?:lose|losing)(?!\s+(?:any\s+|my\s+)?(?:muscle|strength|flexibility|energy|stamina|endurance|mobility|sleep|focus|motivation)\b)|(?:shed|shedding|burn|burning|drop|dropping)\s+(?:[\w-]+\s+){0,3}?(?:weight|fat|calories|pounds|lbs?|kilos|kg|it)|slim|slimmer|thinner|weight loss|fat loss)\b/g, gain = /\b(?:gain|put on|add|build)\s+(?:[\w-]+\s+){0,3}?(?:weight|muscle|muscles|mass|size|pounds|lbs?|kilos|kg|it)\b/g, gaining = /\bgaining\s+(?:[\w-]+\s+){0,3}?(?:weight|pounds|lbs?|kilos|kg)\b/g;
      if (find(lose, false)) return 'lean'; if (find(gain, true) || find(gaining, true)) return 'lean'; if (/\bi\s+(?:(?:always|easily|keep)\s+gain|gain\s+(?:\w+\s+){0,2}?(?:easily|fast|quickly|too|when|every))\b/.test(t)) return 'lean';
      if (find(gain, false) || /\b(?:underweight|too thin|too skinny|weigh more|weight up|put (?:some |more |on )?(?:weight|pounds) on(?! my| the)|bulk|bulking|muscle|muscles)\b/.test(t)) return 'strong'; if (/\b(?:trouble|hard|struggle|struggling|difficulty|start|help|helps|with)\s+(?:with\s+|time\s+)?gaining\b/.test(t)) return 'strong'; if (find(lose, true)) return 'strong';
      if (/\bweights\b|\bweight[\s-]?(?:lifting|lifter|training|room)\b|\blift(?:ing)?\s+(?:[\w-]+\s+)?weight\b|\bbodyweight\b|\bbody weight (?:workout|exercise|training|move)/.test(t)) return 'strong'; if (/\b(?:maintain|maintaining|keep|stay at)\s+(?:my|this|the same)\s+(?:\w+\s+)?weight\b(?!\s+off)/.test(t)) return 'energy'; return null;
    }
    function weeks(t) {
      const N = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, couple: 2 };   // "3 times a week" says how often, not how long, so it is taken out first
      const often = /\b(?:(?:\d{1,3}x?|once|twice|one|two|three|four|five|six|seven|eight|nine|ten|twelve|couple|few|several)\s*(?:(?!(?:in|within|for|over|and|have|got|only|just|or|weeks?|months?|years?|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b)[a-z]+\s+){0,3}?an?\s+|(?:(?:\d{1,3}x?|once|twice|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\s*(?:(?:days?|times?|hours?|minutes?|mins?|nights?|workouts?|sessions?|pounds?)\s*)?)?(?:per\s+|each\s+|every\s+(?:\d+\s+)?|\/\s*))(?:day|week|wk|month|year)s?\b/g;
      const m = /\b(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|twelve|couple|a)[\s-]*(?:of\s+)?(day|we+k|wk|month|year)/.exec(t.replace(often, ' , ')), n = m && (+m[1] || N[m[1]]); if (!n) return null; return m[2] === 'day' ? n === 1 ? null : Math.max(1, Math.round(n / 7)) : m[2] === 'month' ? n * 4 : m[2] === 'year' ? n * 52 : n;
    }
    return {
      care(text) { const t = flat(text); return has(t, ['kill myself', 'suicid', 'end my life', 'want to die', 'hurt myself', 'harm myself', 'self harm', 'self-harm']) ? 'crisis' : has(t, ['chest pain', 'chest hurts', "can't breathe", 'cant breathe', 'passed out', 'fainted', 'pain in my chest']) ? 'emergency' : has(t, ['starve', 'starving myself', 'stop eating', 'not eat', 'without eating', 'skip every meal', 'purge', 'purging', 'throw up', 'laxative', 'anorexi', 'bulimi', 'eating disorder']) ? 'eating' : has(t, ['hurts', 'is killing me', 'in pain', 'painful', 'injured', 'sprain', 'pulled a', 'torn ', 'pregnan']) ? 'pain' : null; },
      read(text) { const t = ' ' + flat(text) + ' '; let goal = null; for (const [g, l] of WORDS) { const w = g === 'lean' && wish(t); if (w) { goal = w; break; } if (has(t, l)) { goal = g; break; } } return { goal, today: has(t, ['today', 'tonight', 'right now', 'this morning', 'this evening']), weeks: weeks(t) }; },
      // Questions are answered only from the sourced notes in content.json. The note named most often wins; ties go to the earlier one.
      asks(text) { const t = flat(text).trim(); return ['what', 'why', 'should', 'can i', 'is ', 'are ', 'when', 'which', 'do i', 'does'].some(x => t.startsWith(x)) || t.endsWith('?'); },
      note(text) { const t = flat(text); let best = null, most = 0; for (const n of C.notes) { const k = n.words.filter(w => t.includes(w)).length; if (k > most) { most = k; best = n; } } return best; },
      medical(text) { return has(flat(text), C.noteWords.medical); },
      verdict(goal, r) {
        const g = C.goals[goal]; if (r.today) return `Let's go today. Here is one session for ${g.name.toLowerCase()} from each guide. If you like one, keep it as your path.`; const feel = `${g.feel[0]} to ${g.feel[1]} weeks`, see = `${g.see[0]} to ${g.see[1]} weeks`;
        if (!r.weeks) return goal === 'abs' ? `Most people feel a stronger middle in ${feel}. Abs you can see usually take ${see} or longer, because food, sleep and body fat matter as much as the moves.` : `Most people feel a change in about ${feel}, and ${g.word === 'See it' ? 'see one' : 'have a clear one'} in ${see}.`;
        const n = many(r.weeks, 'week'); if (r.weeks >= g.see[0]) return `${cap(n)} is a realistic amount of time for this. Stay steady and it can happen.`; return goal === 'abs' ? `In ${n} you can feel a stronger middle and hold a longer plank. Abs you can see usually take ${see} or longer, because food, sleep and body fat matter too. Let's use your ${n} as the strong start.` : goal === 'lean' ? `${cap(n)} is a good start. A pace that tends to last is 1 to 2 pounds a week, so let's build the habit first.` : `${cap(n)} is enough to feel a difference. A change you can clearly notice usually takes ${see}.`;
      }
    };
  })();
  P.Ear = Ear;
  const CARE = { crisis: "I'm glad you told me. You matter more than any workout, and you deserve a real person right now. If you might hurt yourself, please call your local emergency number, or reach someone below at any hour.", emergency: 'Please stop exercising. If you have this now, call your local emergency number (911 in the US). If it has passed, see a doctor before you train again.', pain: "Let's be careful with that. Rest what hurts today, and ask a doctor or physio before you train it, above all if it is strong, new, or you are pregnant. For an old injury to a knee, back, shoulder or ankle, tell me in What we remember and I'll change the moves that load it.", eating: "Your body needs food to train and to heal, so I won't make a plan around eating very little. If food or weight is weighing on you, a doctor or someone you trust can really help. When you feel ready, we can do something gentle together." };
  const IDEAS = ['Kill my abs today', 'I want abs in three weeks', 'Lose 10 pounds', 'Stronger arms', 'Help me unwind'], talk = [];
  rooms.coach = el => {
    const g = me(), list = h('div.scroller.stack.talk'), box = h('input', { type: 'text', 'aria-label': 'Your goal', placeholder: 'I want...', list: 'bl-goals', autocomplete: 'off', enterKeyHint: 'send', maxLength: 300 });
    function card(p, today) {
      const x = p.guide, kg = B.kg(facts()), go = todayOnly => { delete S.paused.coach; S.guide = x.id; S.path = { goal: p.goal, guide: x.id, began: Date.now(), todayOnly, name: p.g.name, min: p.min }; commit(); goTo('trial'); };
      return h('div.path1', { style: `--aura:${x.aura}` }, h('div.who1', face(x.id, 46), h('div', p.rank ? null : eye('Best fit'), h('h2.h3', `${p.g.name} with ${x.name}`), h('p.small', C.style[x.id]))), h('p.small', once(planned(p.labors)).map(l => l.name).join(' · ')), h('p.small', [today ? `${p.min} min` : `${p.min} min, ${WEEKLY[x.id]} times a week`, kg ? `about ${B.burned(MET[x.id], kg, p.min)} kcal` : null].filter(Boolean).join(' · ')), today ? null : h('div.spans', ...[['Feel it', p.g.feel], [p.g.word, p.see]].map(([t, r]) => h('div', h('small', t), h('b', `${r[0]} to ${r[1]} weeks`)))), flow(h('button.pill.yes', { onclick: () => go(today) }, today ? 'Start now' : 'Take this path'), today ? pill('Make it my path', () => go(false)) : null));
    }
    const row = l => l.mine ? h('p.mine', l.text) : h('div.stack', speech(g.name, l.text.split('\n\n').map(t => h('p', t)), l.care === 'crisis' ? [h('a.gold', { href: 'tel:988' }, 'Call or text 988 (US)'), link('Find a helpline in another country', 'https://findahelpline.com')] : null), l.note ? h('p.small', 'Source: ', link(l.note.source.title, l.note.source.url)) : null, l.goal ? [h('div.paths1', C.goals[l.goal].order.map(id => card(pathPlan(l.goal, id), l.today))), h('p.small', 'Times are rough estimates for training regularly, not promises. This is general fitness, not medical advice.')] : null);
    const hello = () => [speech(g.name, h('p', "Tell me what you want, in your own words. I'll bring you a path from each of the seven guides, and an honest idea of how long it takes.")), flow(...IDEAS.map(i => pill(i, () => send(i))))];
    const mine = () => { const p = P.path(); if (!p) return null; const n = S.trials.filter(t => t.at >= p.began && t.guide === S.guide && !t.practice).length; return h('div.split.card1', h('div', h('b', `Your path: ${p.name} with ${g.name}`), h('small', p.todayOnly ? 'Just for today' : `Week ${(P.daysFrom(p.began) / 7 | 0) + 1} · ${many(n, 'Trial')} done`)), pill('End path', () => { P.pick(S.guide); draw(); })); };
    const draw = hold(list, () => { list.replaceChildren(...[mine(), ...(talk.length ? talk.map(row) : hello())].filter(Boolean)); });
    const say = l => { talk.push(l); if (talk.length > 30) talk.splice(0, 2); draw(); const e = list.lastElementChild; if (list.scrollHeight > list.clientHeight + 2) list.scrollTop = Math.max(0, e.offsetTop - list.offsetTop - (l.mine ? 0 : 50)); else if (!l.mine) e.scrollIntoView({ block: 'nearest' }); if (!l.mine) announce(`${g.name}: ${l.text}${l.note ? ' Source: ' + l.note.source.title : l.goal ? ' Seven paths are below.' : ''}`); };
    function send(raw) {
      const text = raw.trim(); if (!text) return; box.value = ''; say({ mine: true, text });
      const c = Ear.care(text); if (c) return say({ text: CARE[c], care: c });   // always answered, and never counted
      if (!Free.take('coach')) return say({ text: `You have used today's ${Free.line('coach')}. They come back at midnight, and BodyLore Plus lets you ask as often as you like. If something hurts or feels wrong, tell me any time: I always answer that, and your Trial is ready whenever you are.` });
      const r = Ear.read(text), note = Ear.note(text), med = Ear.medical(text), known = () => say(med ? { text: C.noteWords.doctor } : note ? { text: note.text, note } : { text: C.noteWords.notCovered });
      if (Ear.asks(text) && (!r.goal || (note && note.id !== 'often'))) return known(); if (!r.goal && (note || med)) return known();
      if (!r.goal) return say({ text: "I want to get this right. Tell me what you'd like to change, such as abs, arms, legs, weight, stamina, flexibility or stress, and how much time you have." });
      const out = [Ear.verdict(r.goal, r)], f = facts(); if ((r.goal === 'lean' || r.goal === 'abs') && !r.today) { const w = B.weeks(f); if (w) out.push(`Going by your Body Log, your goal weight is about ${w[0]} to ${w[1]} weeks away at 1 to 2 pounds a week.`); else if (B.kg(f) == null) out.push("Add your weight in the Body Log if you'd like a time that fits you."); }
      if (C.goals[r.goal].order.some(id => planned(pathPlan(r.goal, id).labors).some(x => x.swapped))) out.push(`I already changed the moves that load your ${part()}.`); say({ text: out.join('\n\n'), goal: r.goal, today: r.today });
    }
    draw(); el.replaceChildren(list, Free.count('coach'), h('form.send', { onsubmit: e => { e.preventDefault(); send(box.value); } }, h('div.boxed', box), h('datalist', { id: 'bl-goals' }, [...IDEAS, 'I want to touch my toes', 'Run a 5K in two months', 'Gain muscle', 'More energy'].map(i => h('option', { value: i }))), h('button.up', { type: 'submit', 'aria-label': 'Send' }, '↑')), h('p.small.split', 'What you type stays on this device.', h('a.linkish', { href: '#log' }, 'Body Log')));
  };

  /* ---- guided practice, and Hermes' walk ---- */
  const TINT = { garden: '#C9B6F2', shore: '#5CC8C2', gymnasium: '#E9B949' }, artTime = a => sum(a.moves, m => m.seconds), artMin = a => Math.max(1, Math.round(artTime(a) / 60)); let art = null;
  rooms.practices = el => {
    const arts = C.halls.flatMap(x => x.arts.map(a => [a, x])); art = art || arts[0][0].id;
    const draw = hold(el, () => {
      const [a, hall] = arts.find(x => x[0].id === art), tint = TINT[hall.id] || '#E9B949', begin = i => { if (Free.may('practice')) practise(a, hall, i, tint); };
      el.replaceChildren(h('div.chips1', arts.map(([x]) => choice(x.name, x.id === art, () => { art = x.id; draw(); })), h('button.pick', { onclick: walk }, "Hermes' walk")), h('div.scroller.stack', h('div.who1', face(hall.guideID, 46), h('div', h('h2.h3', hall.name), h('p.small', a.line))), h('div.grid2', a.moves.map((m, i) => h('button.labor', { onclick: () => begin(i) }, F({ frames: poses(m), playing: false, tunic: tint }), h('span', h('b', m.name), h('small', m.seconds >= 60 && m.seconds % 60 === 0 ? m.seconds / 60 + ' min' : m.seconds + ' seconds'), (m.loads || []).includes(S.injury) ? h('small.sea', `Easier way ready for your ${part()}`) : null)))), fold('Before you begin', h('p.small', a.caution + ' This is general fitness, not medical advice. If something hurts, stop.')), fold('Where this comes from', h('p.links', a.sources.map(s => link(s[0], s[1]))), h('p.small', "The words and drawings are BodyLore's own. These sources have not reviewed or endorsed the app."))), h('div.foot', Free.count('practice'), gold(`Begin ${a.name.toLowerCase()} · ${artMin(a)} min`, () => begin(0))));
    }); draw();
  };
  function practise(a, hall, index, tint) {
    const READY = 8, total = artTime(a); let lead = READY, done = 0, worked = 0, running = true, asking = false, stepped = false; const enough = () => worked * 2 >= total;
    const away = () => { if (document.hidden && running) { running = false; paint(); } }; let paint = () => {}; document.addEventListener('visibilitychange', away); const leave = () => { document.removeEventListener('visibilitychange', away); stage.back = null; };
    function step(by) { if (by > 0 && index === a.moves.length - 1) return finish(); index = Math.max(0, index + by); lead = READY; done = 0; buzz(40); move(); }
    function finish() {
      const ok = enough(), newMoon = ok && record({ guide: hall.guideID, seconds: worked, practice: a.name }); stage.back = null;
      stage.show(h('div.narrow.stack.mid.win', face(hall.guideID, 150, 24), eye(a.name, tint), h('h2', newMoon ? 'A new moon rises' : ok ? 'Well done' : 'A gentle start'), h('p', ok ? `${clock(worked)} of practice. It counts as a Trial, and your statue knows it.` : `You did ${clock(worked)}. A practice counts as a Trial once half of it is done.`), ok ? gold('See your statue', () => goTo('studio')) : null, quiet('Back to ' + hall.name, () => stage.leave())), { leave });
    }
    function out() {
      if (!worked || asking) return stage.leave(); asking = true; const was = running; running = false; paint(); const d = h('dialog.how.play.mini', { 'aria-label': 'Leave this practice?' }, h('h2', enough() ? 'Finish here?' : 'Leave this practice?'), h('p', enough() ? 'You have done enough for it to count.' : 'It counts as a Trial once half of it is done.'), h('div.stack.mid', enough() ? gold('Save it and finish', () => d.close('save')) : null, pill('Keep going', () => d.close()), quiet('Leave without saving', () => d.close('go'))));
      d.addEventListener('cancel', e => e.stopPropagation()); d.addEventListener('close', () => { d.remove(); asking = false; if (d.returnValue === 'save') finish(); else if (d.returnValue === 'go') stage.leave(); else { running = was; paint(); } }); document.body.append(d); d.showModal();
    }
    function move() {
      const m = a.moves[index], sides = m.steps.some(s => s.includes('halfway')), second = () => sides && done * 2 >= m.seconds, hurt = (m.loads || []).includes(S.injury), fig = F({ frames: poses(m), beat: m.beat || 2.5, tunic: tint, cues: C.cues[m.name] || [] }), time = h('b'), note = h('p.sea'), hold = h('button.gold'), easier = h('p.sea', h('b', hurt ? `For your ${part()}: ` : 'Easier: '), m.easier), arrow = (t, l, by, off) => h('button.arrow1', { 'aria-label': l, disabled: off, onclick: () => step(by) }, t);
      paint = () => { time.textContent = lead > 0 ? `Get ready · ${lead}` : clock(m.seconds - done); note.textContent = second() ? 'Now the other side' : ''; hold.textContent = running ? 'Pause' : 'Continue'; if (fig._f.o.playing !== running || fig._f.o.mirrored !== second()) fig.set({ playing: running, hold: true, mirrored: second() }); }; hold.onclick = () => { running = !running; paint(); }; stage.back = out;
      posed(fig, m.name); stage.show([h('div.bar', pill('‹ ' + hall.name, out), h('span.small', `${index + 1} of ${a.moves.length}`)), h('div.pair', h('div.fig1', fig), h('div.stack', h('h2', m.name), h('div.num', { style: `color:${tint}` }, time), note, h('div.controls', arrow('⏮', 'Previous move', -1, !index), hold, arrow('⏭', index === a.moves.length - 1 ? 'Finish' : 'Next move', 1)), hurt ? easier : null, h('ol.steps', m.steps.map(s => h('li', s))), h('p.moonlit', h('span', { 'aria-hidden': 'true' }, '🌬️ '), m.breath), hurt ? null : easier))], { leave, keep: true, keys: { space: () => hold.click() } }); paint(); announce(`${stepped ? 'Next: ' : ''}${m.name}. Get ready.`); stepped = true;
      stage.every(1000, () => { if (!running || asking) return; if (lead > 0) { if (!--lead) { buzz(40); announce('Go: ' + a.moves[index].name); } return paint(); } const was = second(); done++; if (++worked === 1) Free.spend('practice'); const m = a.moves[index]; if (second() && !was) { buzz(60); announce('Now the other side'); } else if (m.seconds > 20 && m.seconds - done === 10) announce('10 seconds left'); if (done >= m.seconds) step(1); else paint(); });
    }
    move();
  }
  function walk() {
    const end = Date.now() + 6e5, t = h('b'), q = h('p.quote'), foot = h('div'), draw = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); t.textContent = s ? clock(s) : 'Delivered'; q.textContent = s ? '“Every step is a message. Walk with me.”' : '“Ten minutes, and the message is safe.”'; if (!s && !foot.firstChild) { announce('Ten minutes. The walk is done.'); buzz([60, 60, 120]); foot.append(gold('Return to the Sky', () => goTo('sky'))); } };
    stage.show([h('div.bar', pill('‹ Back', () => stage.leave())), h('div.narrow.stack.mid.win', eye("Hermes' Road", '#5CC8C2'), h('div.bob', face('hermes', 170, 24)), h('div.num', t), q, h('p.small', 'Walk where you like. Step counts from Apple Health are in the iPhone app.'), foot)]); draw(); stage.every(500, draw);
  }

  /* ---- The Games ---- */
  const G = { id: 'squat', names: ['You', 'Friend'] }, score = (c, n) => c.held ? many(n, 'second') : many(n, 'rep'), others = () => C.guides.filter(g => g.id !== S.guide), godAt = i => i ? others()[i - 1] : me();
  rooms.games = el => {
    const draw = hold(el, () => {
      const c = C.contests.find(x => x.id === G.id);
      el.replaceChildren(h('div.scroller.stack', h('div.grid2', C.contests.map(x => h('button.labor', { 'aria-pressed': x.id === G.id, onclick: () => { G.id = x.id; draw(); } }, figure(x.move, { playing: x.id === G.id }), h('span', h('b', x.name), h('small', x.held ? 'Longest hold wins' : `Most in ${x.seconds} seconds wins`), S.records[x.id] ? h('small.goldtext', `Best here: ${score(x, S.records[x.id])}`) : null)))), h('h2.h3', 'Players'), h('div.grid2', G.names.map((n, i) => h('div.player', face(godAt(i).id, 32, 8), h('input', { type: 'text', value: n, maxLength: 14, placeholder: `Player ${i + 1}`, 'aria-label': `Name of player ${i + 1}`, autocomplete: i ? 'off' : 'given-name', oninput: e => { G.names[i] = e.target.value; } }), i ? h('button.x', { 'aria-label': 'Remove player ' + (i + 1), onclick: () => { G.names.splice(i, 1); draw(); } }, '✕') : null))), G.names.length < 4 ? h('div', pill('Add a player', () => { G.names.push(''); draw(); })) : null, h('p.small', 'Warm up first, and stop if something hurts. A move that loads an old injury is not worth a trophy.')), h('div.foot', Free.count('games'), gold('Open the Games', () => play(c))));
    }, true); draw();
  };
  function play(c) {
    if (!Free.may('games')) return; let scores = [], record1 = false, paid = false; const names = G.names.map((n, i) => n.trim() || `Player ${i + 1}`), cast = names.map((_, i) => godAt(i)), at = () => scores.length, fig = i => posed(godly(cast[i].id, c.move, { beat: c.id === 'punch' ? .3 : .9 }), c.move, cast[i].name);
    const wait = () => stage.show([h('div.bar', pill('Leave', () => stage.leave()), h('span.small', `Round ${at() + 1} of ${names.length}`)), h('div.pair', h('div.fig1', fig(at())), h('div.stack.mid', eye(c.name), h('h2.huge', names[at()]), h('p', c.rule), scores.length ? h('b.ember', `Score to beat: ${score(c, Math.max(...scores))}`) : null, gold('Start the round', round)))], { tone: 'arena' });
    function round() {
      if (!paid) { paid = true; Free.spend('games'); } const end = Date.now() + (c.seconds + 3) * 1000; let n = 0, over = false, told = '', ten = false; const big = h('b.huge'), sub = h('p'), bar = meter(), lead = h('b.lead'), tap = h('button.tap', { disabled: true }, c.held ? 'Knees down' : 'Tap for each one'), left = () => (end - Date.now()) / 1000, going = () => left() <= c.seconds && left() > 0;
      const stop = v => { if (over) return; over = true; scores.push(v); if (v > (S.records[c.id] || 0)) { S.records[c.id] = v; commit(); record1 = true; } buzz(80); if (scores.length === names.length) podium(); else wait(); };
      tap.addEventListener('pointerdown', e => { e.preventDefault(); hit(); }); tap.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hit(); } }); function hit() { if (!going()) return; if (c.held) stop(c.seconds - Math.ceil(left())); else { n++; buzz(10); draw(); } }
      function draw() { const s = left(), l = Math.ceil(s - c.seconds), k = Math.max(0, Math.min(c.seconds, Math.ceil(s))); const word = l > 0 ? String(l) : 'Go!'; if (word !== told) { told = word; announce(word); } if (!ten && l <= 0 && k <= 10) { ten = true; announce('10 seconds left'); } lead.textContent = l > 0 ? l : ''; big.textContent = l > 0 ? 'Get set' : c.held ? c.seconds - k : n; sub.textContent = c.held ? 'seconds held' : `${k} seconds left`; bar.at(k / c.seconds); if (tap.disabled !== l > 0) { tap.disabled = l > 0; if (l <= 0) tap.focus({ preventScroll: true }); } if (s <= 0) stop(c.held ? c.seconds : n); }
      stage.show([h('div.bar', pill('Stop this round', wait), h('b', names[at()])), h('div.pair', h('div.fig1', fig(at()), lead), h('div.stack.mid', big, bar, sub, tap))], { tone: 'arena' }); draw(); stage.every(100, draw);
    }
    function podium() {
      const best = Math.max(...scores), win = scores.map((s, i) => s === best ? i : -1).filter(i => i >= 0), order = scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a]), head = names.length === 1 ? score(c, best) : win.length > 1 ? 'A tie at the top' : `${names[win[0]]} ${names[win[0]].toLowerCase() === 'you' ? 'win' : 'wins'}`, text = `${c.name} in BodyLore: ${score(c, best)}. Can you beat it? https://brunchlore.com/bodylore/`;
      stage.show([h('div.bar', pill('Done', () => stage.leave())), h('div.pair', h('div.fig1', dancing(cast[win[0]].id)), h('div.stack.mid', eye(c.name), h('h2.huge.shine', head), record1 ? h('b.ember', 'New best on this device') : null, h('ol.podium', order.map(i => h('li', h('b', ROMANS[scores.filter(s => s > scores[i]).length]), face(cast[i].id, 30, 8), h('span', names[i]), h('small', score(c, scores[i]))))), flow(gold('Rematch', () => { if (!Free.may('games')) return; paid = false; scores = []; record1 = false; wait(); }), share('Challenge a friend', text))))], { tone: 'arena' });
    }
    wait();
  }
  function share(label, text) { const b = pill(label, async () => { try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); b.textContent = 'Copied. Paste it to a friend.'; setTimeout(() => { b.textContent = label; }, 2500); } } catch (e) {} }); return b; }

  /* ---- Eros & Psyche, with the app's practice partner ---- */
  rooms.couple = el => {
    const mine = S.guide; el.replaceChildren(h('div.scroller.stack', h('div.who1', face(mine, 54), face('aphrodite', 54), h('div', h('h2.h3', 'Train beside Psyche'), h('p.small', 'Named for the couple who went through trials for each other. Pick a workout, and a practice partner keeps pace with you.'))), h('div.grid2', C.routines.map(r => h('button.row1', { onclick: () => { if (Free.may('couple')) duet(r); } }, h('span', h('b', r.name), h('small', r.line))))), h('p.small', 'Training together on two devices, held close, is in the iPhone and iPad app. The practice partner works right here.')), Free.count('couple'));
  };
  function duet(r) {
    const name = 'Psyche', steps = once(planned(r.moves.map(m => pool[m]).filter(Boolean))).flatMap(x => [x, x]), pick = a => a[Math.random() * a.length | 0], said = new Set(), t0 = Date.now(); let at = 0, reps = 0, total = 0, held = 0, ends = 0, over = false, paid = false;
    const them = () => Math.min(1, Math.floor((Date.now() - t0) / 6000) / 40), theirMove = () => r.moves[Math.min(r.moves.length - 1, Math.round(them() * 40) * r.moves.length / 41 | 0)], step = () => steps[Math.min(at, steps.length - 1)], mine = () => over ? 1 : Math.min(1, (at + (step().l.timed ? 0 : reps / step().l.amount)) / steps.length), tell = (k, t) => { if (!said.has(k)) { said.add(k); stage.say(t); } };
    const side = (n, id, c) => { const fig = godly(id, 'Slow squat', { rays: guideOf(id).aura }), what = h('small'), bar = meter(c), pc = h('b', { style: `color:${c}` }); let now = ''; return { el: h('div.side1', { style: `--c:${c}` }, fig, h('b', n), what, bar, pc), at(m, f) { bar.at(f); pc.textContent = Math.floor(f * 100) + '%'; what.textContent = m || 'Done'; if (m !== now) { now = m; if (m) { const x = form(m); fig.set({ frames: poses(x), beat: x.beat || 1.6, props: x.props || [] }); posed(fig, m, n === 'You' ? guideOf(id).name : n); } else { fig.set({ ...CALM, props: [] }); fig.setAttribute('aria-label', `${n === 'You' ? guideOf(id).name : n}, resting`); } } } }; };
    const a = side('You', S.guide, '#E9B949'), b = side(name, 'aphrodite', '#FF8FB1'), work = h('div.stack.mid');
    function next() { if (!paid && total + held) { paid = true; Free.spend('couple'); } ends = 0; reps = 0; buzz(40); if (at + 1 < steps.length) { at++; draw(); return announce(`Next: ${step().name}, ${step().l.amount} ${step().l.timed ? 'seconds' : 'reps'}.`); } over = true; if (total + held) record({ reps: total, seconds: held, labors: steps.length / 2 }); draw(); }
    const draw = hold(work, () => {
      if (over) { const both = them() >= 1; work.replaceChildren(h('h2', both ? 'You did it together' : "You're done"), h('p', both ? 'Two Trials, one couch. You both earned it.' : `${name} is still going. Send a little encouragement.`), gold('Done', () => stage.leave())); return tick(); }
      const x = step(), l = x.l, num = h('b'), one = h('button.gold'); draw.num = () => { num.textContent = l.timed ? ends ? Math.max(0, Math.ceil((ends - Date.now()) / 1000)) : l.amount : reps; one.textContent = l.timed ? ends ? 'Stop the clock' : 'Start the clock' : 'Count a rep'; };
      one.onclick = () => { if (l.timed) ends = ends ? 0 : Date.now() + l.amount * 1000; else { reps++; total++; buzz(10); if (reps >= l.amount) return next(); announce(`${reps} of ${l.amount}`); } draw.num(); tick(); }; draw.num();
      work.replaceChildren(h('h2', x.name), h('p.small', x.say), h('div.num', num, h('span', l.timed ? 'seconds' : '/ ' + l.amount)), one, pill(l.timed ? 'Skip this one' : 'Set done', () => { if (!l.timed) total += l.amount - reps; next(); })); tick();
    });
    function tick() { a.at(over ? '' : step().name, mine()); const f = them(); b.at(f >= 1 ? '' : theirMove(), f); }
    stage.show([h('div.bar', pill('Leave', () => stage.leave()), h('b.moonlit', r.name)), h('div.pair', h('div.sides', a.el, b.el), h('div.stack', work, h('div.four.nudges1', C.nudges.map((n, i) => h('button', { onclick: () => stage.say(`${name} got it, and winked.`) }, h('span', { 'aria-hidden': 'true' }, ['😘', '🔥', '⚡', '💧'][i]), n[0])))))], { tone: 'velvet', keys: { space: () => { const b = work.querySelector('button.gold'); b && b.click(); }, enter: () => { const b = work.querySelector('button.pill,button.gold'); b && b.click(); } } }); draw(); let shown = them();
    stage.every(200, () => {
      if (ends) { if (Date.now() >= ends) { held += step().l.amount; next(); } else draw.num(); } const f = them(), m = mine(); if (f !== shown) { shown = f; if (over && f >= 1) draw(); else tick(); }
      if (f >= 1) tell('done', pick([`${name} finished. They are owed a hug, even a sweaty one.`, `${name} is done. Go collect your high five.`])); else if (f >= .5) tell('half', pick([`${name} is halfway, and looking good doing it.`, `Halfway for ${name}. Somebody is showing off for you.`]));
      if (f < 1 && m > 0 && m < 1) { if (f - m > .2) tell('behind', pick([`Psst. ${name} is winning. Are we allowing that?`, `${name} is ahead. Loser makes breakfast?`, `${name} is pulling away. Go get them.`])); else if (m - f > .2) tell('ahead', pick([`You're ahead. Blow ${name} a kiss and keep moving.`, `${name} is chasing you. Cute, isn't it?`])); }
    });
  }

  /* ---- Wonders and Inventions: real Greek and Roman places, art and machines, each with its source. Always free. ---- */
  let W = { art: {}, wonders: [], stories: {} }, seen = null; const marvels = () => seen || (seen = P.get('data/wonders.json' + P.V).then(x => W = x).catch(e => { seen = null; throw e; }));
  const shot = (id, small) => `${BASE}img/w/${small ? 't/' : ''}${id}.webp`, licence = l => l === 'CC BY 2.0' || l === 'CC BY 4.0' ? link(l, `https://creativecommons.org/licenses/by/${l.slice(6)}/`) : l;
  const credited = a => h('p.small', link(a.title, a.page), `, ${a.credit}. `, licence(a.license), '.');
  rooms.wonders = async el => {
    await marvels(); const was = [...el.querySelectorAll('.wrow')].map(d => d.open), rows = [...new Set(W.wonders.map(w => w.row))];
    el.replaceChildren(...rows.map((r, i) => { const list = W.wonders.filter(w => w.row === r); return h('details.fold1.wrow', { open: was.length ? was[i] : false }, h('summary', h('img', { src: shot(list[0].id, 1), alt: '' }), h('b', r), h('small', String(list.length))), h('div.wonders', list.map(w => h('button.wonder1', { onclick: () => marvel(w) }, h('img', { src: shot(w.id, 1), alt: '', loading: 'lazy' }), h('span', h('b', w.name), h('small', w.when), h('small', w.hook)))))); }), h('p.small', 'Tap a picture to see it large and read its story. Every fact has a source.'));
  };
  function marvel(w) {
    const a = W.art[w.id], same = W.wonders.filter(x => x.row === w.row), next = same[(same.indexOf(w) + 1) % same.length], done = () => stage.leave();
    stage.show(h('article.page1', h('div.bar', eye(w.row), pill('Done', done)), h('img.painting.whole', { src: shot(w.id), alt: a.title }), credited(a), eye(w.when), h('h2', w.name), h('p.hook', w.hook), h('p', w.fact), h('h2.h3', 'Read more'), h('p.links', link(w.source.label, w.source.url)), share('Share this fact', `${w.name}: ${w.fact} (from BodyLore)`), h('div.flow', pill('Next: ' + next.name, () => marvel(next)), pill('Done', done))), { tone: 'paper' });
  }
  // The picture for a story: its own painting, then a real place or object, then the god it is about.
  const picture = (e, shelf, small) => e.image ? `${BASE}img/lore/${e.image}.webp` : W.stories[e.id] ? shot(W.stories[e.id], small) : '';

  /* ---- The Lore Library ---- */
  let books = null; const library = () => books || (books = Promise.all([P.get('data/lore-library.json'), marvels().catch(() => 0)]).then(x => x[0]).catch(e => { books = null; throw e; }));
  const LATIN = { Mars: 'ares', Minerva: 'athena', Venus: 'aphrodite', Mercury: 'hermes', Diana: 'artemis' }, artOf = (e, shelf) => e.figures.map(f => LATIN[f] || (C.guides.find(g => g.name === f) || {}).id).find(x => x && x !== shelf) || shelf, fold1 = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const TONGUES = { All: () => true, Greek: e => e.sourceTexts.some(t => t.language.includes('Greek')), Latin: e => e.sourceTexts.some(t => t.language === 'Latin'), Lexicon: e => e.sourceTexts.some(t => t.author === 'The Suda'), Other: e => !e.sourceTexts.length || e.sourceTexts.some(t => !t.language.includes('Greek') && t.language !== 'Latin') };
  const L1 = { shelf: null, tongue: 'All', words: '' };
  rooms.library = async el => {
    const L = await library(), list = h('div.scroller.stack'), folded = new Set(), shelves = h('div.shelves'), tongues = h('div.flow'), total = sum(L.deities, d => d.entries.length); L1.shelf = L1.shelf || S.guide;
    const text = e => e._t || (e._t = fold1([e.title, e.hook, ...e.body, ...e.figures, ...e.sourceTexts.flatMap(t => [t.author, t.work, t.language])].join(' ')));
    const card = (e, shelf, named) => h('button.tale1', { onclick: () => { if (Free.read(e.id)) tell(e, shelf); } }, picture(e, shelf, 1) ? h('img', { src: picture(e, shelf, 1), alt: '', loading: 'lazy' }) : face(artOf(e, shelf), 48, 10), h('span', h('em', [named ? guideOf(shelf).name : null, L.kinds[e.kind]].filter(Boolean).join(' · ')), h('b', e.title), h('small', e.hook), h('small.sea', e.sourceTexts.length ? `${e.sourceTexts[0].author}, ${e.sourceTexts[0].work} · ${[...new Set(e.sourceTexts.map(t => t.language))].join(' and ')}` : 'Modern history')));
    const steady = [hold(shelves, () => drawShelves()), hold(tongues, () => tongues.replaceChildren(...Object.keys(TONGUES).map(t => choice(t, t === L1.tongue, () => { L1.tongue = t; draw(); }))))], many1 = n => many(n, 'story').replace('storys', 'stories');
    const drawShelves = () => shelves.replaceChildren(...L.deities.map(x => h('button', { 'aria-pressed': x.id === L1.shelf, onclick: () => { L1.shelf = x.id; L1.tongue = 'All'; draw(); } }, face(x.id, 44, 9), h('small', guideOf(x.id).name), h('small', x.entries.length, h('span.vh', ' stories')))));
    // Every shelf can match a search, so the results fold up by shelf instead of making one long list.
    function results(found) {
      const groups = L.deities.map(d => [d, found.filter(x => x[1] === d.id)]).filter(x => x[1].length), all = h('button.linkish', { onclick: () => { const any = folds.some(f => f.open); folds.forEach(f => { f.open = !any; }); } }), label = () => { all.textContent = folds.some(f => f.open) ? 'Close all' : 'Open all'; };
      const folds = groups.map(([d, x]) => h('details.fold1', { open: !folded.has(d.id), ontoggle: e => { if (e.target.open) folded.delete(d.id); else folded.add(d.id); label(); } }, h('summary', h('b', guideOf(d.id).name), h('small', many1(x.length))), h('div.grid2', x.map(([e, s]) => card(e, s, true))))); label();
      return [h('div.split', h('p.small', many1(found.length)), groups.length > 1 ? all : null), ...folds, found.length > 4 ? h('button.totop', { 'aria-label': 'Back to the top', onclick: () => { list.scrollTop = 0; el.scrollIntoView({ block: 'start' }); } }, '↑') : null];
    }
    function draw() {
      const q = fold1(L1.words.trim()), found = L.deities.filter(d => q || d.id === L1.shelf).flatMap(d => d.entries.filter(e => TONGUES[L1.tongue](e) && (!q || q.split(/\s+/).every(w => text(e).includes(w)))).map(e => [e, d.id])), d = L.deities.find(x => x.id === L1.shelf), n = guideOf(d.id).name;
      shelves.hidden = !!q; clear.hidden = !L1.words; if (!q) steady[0](); steady[1]();
      list.replaceChildren(...[q ? h('h2.h3', 'Every shelf') : h('div', h('h2.h3', d.id === 'siren' ? "The Siren's shelf" : n.endsWith('s') ? n + "' shelf" : n + "'s shelf"), h('p.small', d.intro)), ...(q ? results(found) : [h('p.small', many1(found.length)), h('div.grid2', found.map(([e, s]) => card(e, s, false)))]), found.length ? null : h('p', 'Nothing here yet. Try another name, or choose All.'), h('p.small', L.disclaimer)].filter(Boolean)); list.scrollTop = 0;
    }
    let wait; const clear = h('button.x', { hidden: true, 'aria-label': 'Clear the search', onclick: () => { L1.words = find.value = ''; folded.clear(); draw(); find.focus(); } }, '✕'), find = h('input', { type: 'text', value: L1.words, 'aria-label': 'Find a god, hero or author', placeholder: 'Find a god, hero or author', list: 'bl-names', oninput: e => { clearTimeout(wait); wait = setTimeout(() => { L1.words = e.target.value; folded.clear(); draw(); if (L1.words.trim()) announce(list.querySelector('.split p').textContent); }, 200); } });
    el.replaceChildren(h('div.finder', h('div.boxed', find), clear), [...document.querySelectorAll('.tale0')].some(x => !el.contains(x)) ? '' : h('div.tale0.play', { 'data-tale': '' }), h('datalist', { id: 'bl-names' }, [...new Set(L.deities.flatMap(d => d.entries.flatMap(e => e.figures)))].sort().map(n => h('option', { value: n }))), shelves, tongues, list, Free.count('lore')); draw(); el.dataset.total = total; tonightStory();
  };
  // One story a day from your guide's shelf, on the Sky and in the Library.
  async function tonightStory() {
    const at = document.querySelectorAll('[data-tale]'); if (!at.length) return; let L; try { L = await library(); } catch (e) { return; }
    const shelf = L.deities.find(d => d.id === S.guide) || L.deities[0], now = new Date(), e = shelf.entries[Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5) % shelf.entries.length];
    at.forEach(x => { if (x._id === e.id) return; x._id = e.id; x.replaceChildren(h('button.tale2', { onclick: () => { if (Free.read(e.id)) tell(e, shelf.id); } }, h('img', { src: picture(e, shelf.id) || `${BASE}img/${artOf(e, shelf.id)}.webp`, alt: '', loading: 'lazy' }), h('span', eye("Tonight's story"), h('b', e.title), h('small', e.hook)))); });
  }
  addEventListener('bodylore', tonightStory); tonightStory();
  async function tell(e, shelf) {
    const L = await library(), pic = e.image && L.images[e.image], who = guideOf(artOf(e, shelf)), note = (t, s) => h('p.note1', h('b', t), h('br'), s), done = () => stage.leave();
    stage.show(h('article.page1', h('div.bar', eye(L.kinds[e.kind]), pill('Done', done)), pic ? [h('img.painting', { src: `${BASE}img/lore/${e.image}.webp`, alt: pic.title }), h('p.small', link(pic.title, pic.commons), `, ${pic.artist}, ${pic.date}${pic.where && pic.where !== 'Private collection' ? ', ' + pic.where : ''}. Detail. Public domain.`)] : W.stories[e.id] ? [h('img.painting', { src: picture(e, shelf), alt: W.art[W.stories[e.id]].title }), credited(W.art[W.stories[e.id]])] : h('div.who1', face(who.id, 84), h('p.small', link(who.credit, who.art), '. Detail. Public domain.')), eye(e.era), h('h2', e.title), h('p.hook', e.hook), e.body.map(t => h('p', t)), note('Myth or history?', e.verdict), e.figures.length ? note('Who is in it', e.figures.join(', ')) : null, h('h2.h3', 'Where it was written'), e.sourceTexts.length ? e.sourceTexts.map(t => h('p.src', h('b', t.author + ', ', h('i', t.work), t.passage ? ' ' + t.passage : ''), h('br'), h('small', `${t.language} · ${t.date}`))) : h('p', 'Modern history. The reading links are below.'), note('Tell a friend', e.guruLine), share('Share this fact', e.guruLine + ' (from BodyLore)'), h('h2.h3', 'Read more'), h('p.links', e.sources.map(s => s.url ? link(s.label, s.url) : h('span', s.label))), h('p.small', L.disclaimer), pill('Done', done)), { tone: 'paper' });
  }

  /* ---- What we remember: the answers, the sources, Plus and a clean start ---- */
  rooms.remember = el => {
    let sure = false; const wipe = h('div.stack'), draw = hold(wipe, () => wipe.replaceChildren(...(sure ? [h('p', h('b', 'Erase every Trial, page and answer? '), 'This cannot be undone.'), flow(pill('Erase everything', () => { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, P.fresh()); for (const k of ['saga', 'guide', 'hide', 'read']) try { localStorage.removeItem('bodylore.' + k); } catch (e) {} talk.length = 0; sure = false; commit(); goTo('sky'); }), pill('Keep my story', () => { sure = false; draw(); }))] : [quiet('Erase my story and start over', () => { sure = true; draw(); })]))); draw();
    const entry = (n, t, u) => h('p.small', h('b', n), h('br'), t, u ? [' ', link(new URL(u).host.replace('www.', ''), u)] : null), seen = new Set(), all = C.halls.flatMap(x => x.arts).flatMap(a => a.sources).filter(s => !seen.has(s[1]) && seen.add(s[1]));
    el.replaceChildren(h('div.scroller.stack', questions(),
      fold('Crossroads: where this knowledge comes from', entry('Wikipedia', 'Further reading at the end of most Lore Library stories. Text under CC BY-SA 4.0.', 'https://en.wikipedia.org'), entry('Theoi Greek Mythology', 'Further reading for some of the gods and their cults in the Lore Library.', 'https://www.theoi.com'), entry('UNESCO Intangible Cultural Heritage', 'Further reading on the zurkhaneh rituals and the Mediterranean diet.', 'https://ich.unesco.org'), entry('Your browser', 'If you use a microphone button, your browser turns what you say into words. Some browsers send the sound to their own service, such as Google or Apple, to do that. BodyLore only gets the words.'), entry('Ancient and classic texts', 'Homer, Pausanias, Plutarch, Ovid and other old writers. Each Lore Library story names the book and passage it comes from.'), entry('2024 Adult Compendium of Physical Activities', 'The energy each kind of exercise uses, for the Body Log.', 'https://pacompendium.com/conditioning-exercise'), entry('The Mifflin-St Jeor equation', 'The resting calorie estimate in the Body Log (Mifflin and St Jeor, 1990).', 'https://pubmed.ncbi.nlm.nih.gov/2305711/'), entry('Wikimedia Commons', 'The seven coach portraits and the Lore Library paintings and photographs. Public domain (PD-Art and PD-old).', 'https://commons.wikimedia.org'), entry('MediaPipe Pose Landmarker (Google)', 'On-device pose landmarks for the browser camera coach, under the Apache License 2.0.', 'https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker'), entry("The coach's notes", 'Your coach answers questions only from these pages.'), h('p.links', [...new Map(C.notes.map(n => [n.source.url, n.source])).values()].map(s => link(s.title, s.url))), h('p.small', h('b', 'Practice guides'), h('br'), 'The breathing, yoga, tai chi and qigong practices follow these guides from the VA, NIH, NHS, MedlinePlus, Wikipedia and others.'), h('p.links', all.map(s => link(s[0], s[1])))),
      fold('About the artwork', C.guides.map(g => h('div.who1', face(g.id, 36, 8), h('p.small', h('b', `${g.name} · ${g.domain}`), h('br'), link(g.credit, g.art)))), h('p.small', 'All seven are public-domain works, from Wikimedia Commons.'), h('div.artlist', Object.values(W.art).map(credited))),
      Free.selling() ? fold('BodyLore Plus', h('p.small', Free.member() ? "You're a member. Thank you for keeping BodyLore going." : Free.day + ' Plus lifts every limit.'), Free.member() ? link('Manage or cancel', LorePlus.manage) : pill('See BodyLore Plus', Free.show)) : null, h('p.small', medical), wipe));
  };
  P.tell = tell; P.stage = stage; P.announce = announce;
})();
