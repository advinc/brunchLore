// BodyLore in the browser: the small part every page loads. It keeps the story, paints the Sky and opens the rooms.
// A room is any element with data-play. Its script, the words and the marble figure are fetched the first time one opens.
// Everything a person enters is kept in this browser (localStorage), and nothing is sent anywhere.
(() => {
  const BASE = new URL('..', document.currentScript.src).href, V = '?v=6';
  const GUIDES = {   // name, what they say on the Sky, their Trial, minutes
    ares: ['Ares', 'The temple is open. Come to the Trial tonight.', 'Strength', 14], athena: ['Athena', "I have drawn up tonight's plan. Four labors, done well.", 'Form', 13],
    aphrodite: ['Aphrodite', 'Unroll your mat, darling. We move slowly tonight.', 'Mobility', 9], hermes: ['Hermes', 'I am early, as always. Catch up with me at the Trial.', 'Speed', 14],
    artemis: ['Artemis', 'The moon is up and the trail is clear. Run with me.', 'Endurance', 14], hygieia: ['Hygieia', 'A little tonight is plenty. Come and move with me.', 'Gentle', 10], siren: ['The Siren', 'Listen. The tide is turning, and it knows your name.', 'Dry-land swim', 11] };

  /* ---- small helpers ---- */
  function h(sel, props, ...kids) {
    const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
    if (props != null && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
    for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k in e && !k.includes('-') && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? (k.startsWith('aria-') ? 'true' : '') : v); }
    if (tag === 'button' && !(props && props.type)) e.type = 'button';
    e.append(...kids.flat(9).filter(x => x != null && x !== false).map(x => x.nodeType ? x : String(x))); return e;
  }
  // Drawing a room again must not lose the place: the same button keeps the focus, and rows that scroll sideways (and, with `down`, lists) stay where they were.
  const TAPS = 'button:not(:disabled),a[href],input,summary', called = e => e.getAttribute('aria-label') || e.placeholder || e.textContent, SIDE = '.chips1,.shelves';
  function hold(el, draw, down) {
    return (...a) => {
      const at = document.activeElement, was = at !== el && el.contains(at) && [...el.querySelectorAll(TAPS)].indexOf(at), name = was === false ? '' : called(at), side = [...el.querySelectorAll(SIDE)].map(x => x.scrollLeft), list = el.querySelector('.scroller'), y = down && list ? list.scrollTop : 0; draw(...a);
      el.querySelectorAll(SIDE).forEach((x, i) => { x.scrollLeft = side[i] || 0; }); const now = el.querySelector('.scroller'); if (y && now) now.scrollTop = y;
      if (was !== false && !el.contains(document.activeElement)) { const all = [...el.querySelectorAll(TAPS)], to = all.find(x => called(x) === name) || all[Math.min(Math.max(was, 0), all.length - 1)]; if (to) to.focus({ preventScroll: true }); }
    };
  }
  const load = (k, d) => { try { const v = localStorage.getItem('bodylore.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem('bodylore.' + k, JSON.stringify(v)); } catch (e) {} };
  const midnight = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }, daysFrom = (a, b = new Date()) => Math.round((midnight(b) - midnight(a)) / 864e5);
  const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, isToday = d => dayKey(new Date(d)) === dayKey(new Date());

  /* ---- the story so far ---- */
  // Nobody has to choose first: a new story starts with Hygieia, whose moves are gentle and need nothing but a floor.
  const fresh = () => ({ guide: 'hygieia', injury: 'none', stopped: 'never', worked: 'unsure', asked: false, began: Date.now(), trials: [], paused: {}, nights: {}, path: null, body: null, records: {} });
  const old = load('guide'), S = { ...fresh(), ...(old && GUIDES[old] ? { guide: old } : {}), ...load('saga', {}) }; if (!GUIDES[S.guide]) S.guide = 'ares';
  const MOONS = [0, 3, 8, 15, 25, 40], ROMANS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], CHAPTERS = ['The Return', 'The First Marks', 'The Habit', 'The Laurel', 'The Long Road', 'The Legend'];
  const moon = () => MOONS.reduce((m, n, i) => S.trials.length >= n ? i : m, 0), trainedToday = () => S.trials.some(t => isToday(t.at));
  const path = () => S.path && S.path.guide === S.guide && (!S.path.todayOnly || isToday(S.path.began)) ? S.path : null;   // a path for today ends by itself
  function spell(n) {
    const a = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), b = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
    return n < 20 ? a[n] : n < 100 ? b[n / 10 | 0] + (n % 10 ? '-' + a[n % 10] : '') : n < 1000 ? a[n / 100 | 0] + ' hundred' + (n % 100 ? ' ' + spell(n % 100) : '') : String(n);
  }
  const night = () => 'Night ' + spell(Math.max(1, daysFrom(S.began) + 1));
  const commit = () => { save('saga', S); paintSky(); dispatchEvent(new Event('bodylore')); };
  const pick = id => { S.guide = id; S.path = null; delete S.paused.coach; commit(); };

  /* ---- free amounts, exactly as in the app. Nobody is limited until BodyLore Plus is on sale on the web. ---- */
  const FREE = { trial: [2, 'Trials', 'Trials', 'A Trial counts once you log your first rep or finish a timed move. Looking and skipping are free.'], practice: [2, 'practices', 'guided practices', 'A practice counts once its first second of practice is done.'], coach: [5, 'questions', 'questions for your coach', 'Each question you send counts. Questions about pain, injury or safety never do.'],
    couple: [2, 'bae workouts', 'bae workouts', 'A bae workout counts at its first rep or held second.'], games: [3, 'Games', 'Games', 'A game counts when its first round starts.'], lore: [5, 'stories', 'Lore stories', 'A story counts when you open it. One you read today opens again for free.'] };   // the last words say when one is counted
  const FREE_DAY = 'Free every day: 2 Trials, 2 guided practices, 5 questions for your coach, 2 bae workouts, 3 Games and 5 Lore stories. They come back at midnight. Safety advice, injury swaps, the Body Log and your sources are always free.';
  let shop = null; const plus = () => shop || (window.LorePlus && LorePlus.apps.bodylore ? shop = LorePlus.app('bodylore') : null);
  const limited = () => { const p = plus(); return !!p && p.limited(); }, left = f => limited() ? plus().left(f, FREE[f][0]) : Infinity;
  const why = f => `You have used today's ${FREE[f][0]} ${FREE[f][2]}. ${FREE_DAY}`;
  const Free = {
    limited, left, member: () => { const p = plus(); return !!p && p.active(); }, selling: () => !!plus(), show: () => plus() && plus().open(), day: FREE_DAY, line: f => `${FREE[f][0]} ${FREE[f][2]}`,
    may: f => { if (left(f) > 0) return true; plus().open(why(f)); return false; },                              // may one start?
    spend: f => { if (limited() && left(f) > 0) { plus().use(f, FREE[f][0], why(f)); dispatchEvent(new Event('bodylore')); } },   // counted at the first real work
    take: f => { if (!Free.may(f)) return false; Free.spend(f); return true; },
    read: id => { if (!limited()) return true; const r = load('read', {}), k = dayKey(new Date()), seen = r.day === k ? r.ids : []; if (seen.includes(id)) return true; if (!Free.take('lore')) return false; save('read', { day: k, ids: [...seen, id] }); return true; },
    // The counter follows what is used, for as long as it is on the page.
    count: f => { const b = h('button.count', { onclick: () => Free.show() }), rule = h('small', FREE[f][3]), box = h('div.count1', b, rule), draw = () => { box.hidden = !limited() && !Free.member(); const n = box.hidden || Free.member() ? 0 : left(f); rule.hidden = !n; b.textContent = Free.member() ? 'BodyLore Plus' : n ? `${n} of ${FREE[f][0]} free ${FREE[f][1]} left today` : `Today's free ${FREE[f][1]} are used. See Plus`; }; draw(); const again = () => { if (box.isConnected) draw(); else { removeEventListener('bodylore', again); removeEventListener('loreplus', again); } }; setTimeout(() => { addEventListener('bodylore', again); addEventListener('loreplus', again); }); return box; }
  };

  /* ---- the moon ---- */
  const phase = d => { const p = ((d / 864e5 - 10962.7597) / 29.530588853) % 1; return p < 0 ? p + 1 : p; };
  const phaseName = p => ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round(p * 8) % 8];
  function litPath(p) { const r = 46 * Math.cos(2 * Math.PI * p), wax = p < .5; return `M50 4A46 46 0 0 ${wax ? 1 : 0} 50 96A${Math.abs(r).toFixed(1)} 46 0 0 ${(r > 0) === wax ? 0 : 1} 50 4`; }
  const RESTS = [['Stormy', 'gentle'], ['Cloudy', 'gentle'], ['Calm', 'steady'], ['Deep', 'strong']];

  /* ---- the Sky: any element with data-live shows the matching line ---- */
  function message() {
    const g = GUIDES[S.guide];
    if (!S.trials.length) { const mend = S.injury !== 'none' && Play.swaps && Play.swaps() ? ` I already changed it for your ${S.injury}.` : ''; return `Tap Start My Workout and just move with me. The questions can wait until after.${mend}`; }
    if (trainedToday()) return S.trials.length === 1 ? 'Your first Trial is won. Now visit the Studio and see your statue begin. Come back tomorrow for the next one.' : "Tonight's Trial is won. Rest now. Stone needs time to settle.";
    const gone = daysFrom(S.trials[S.trials.length - 1].at); return gone >= 4 ? `You were gone ${gone} nights. The stars kept your place. Begin again, gently.` : g[1];
  }
  function paintSky() {
    const g = GUIDES[S.guide], p = path(), first = !S.trials.length, key = p ? 'coach' : S.guide, m = moon(), rest = S.nights[dayKey(new Date())], mins = p ? p.min : g[3], name = p ? p.name : g[2];
    const start = S.paused[key] ? 'Keep Going' : trainedToday() ? 'Go Again' : 'Start My Workout', kind = first && !p && S.guide === 'hygieia' ? ' · nothing needed but a floor' : ' · ' + name;
    const say = { start, starts: S.paused[key] ? 'Your place is saved' : `${mins} min${kind}`, chapter: `Chapter ${ROMANS[m]} · ${CHAPTERS[m]}`, night: night(), guide: g[0] + ':', call: message(), pantheon: 'Guide: ' + g[0], trial: S.paused[key] ? 'Continue your Trial' : first ? `Start here · ${mins} min` : `${name} · ${mins} min`, studio: first ? 'Grows after Trials' : 'Your statue', book: first ? 'Your story so far' : 'Chapter ' + ROMANS[m], omen: 'Omen · ' + (rest == null ? 'quiet' : RESTS[rest][1]), slept: rest == null ? 'Log your night' : RESTS[rest][0] + ' sleep', phase: phaseName(phase(Date.now())) };
    document.querySelectorAll('[data-live]').forEach(e => { const k = e.dataset.live; if (k === 'portrait') { e.src = BASE + 'img/' + S.guide + '.webp'; e.alt = g[0]; } else if (k === 'lit') e.setAttribute('d', litPath(phase(Date.now()))); else if (k === 'answer') e.setAttribute('href', trainedToday() ? '#studio' : '#trial'); else if (say[k] != null) e.textContent = say[k]; });
    document.querySelectorAll('[data-take]').forEach(b => { const on = b.dataset.take === S.guide; b.textContent = on ? 'Your guide' : 'Choose'; b.setAttribute('aria-pressed', on); });
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-take]'); if (b) pick(b.dataset.take); });
  // One tap from the Sky or the welcome screen into the workout. Any [data-start] button does it, and nothing is asked first.
  let starting = false;
  async function start() {
    if (starting) return; starting = true; const all = [...document.querySelectorAll('[data-start]')]; all.forEach(b => b.setAttribute('aria-busy', 'true'));
    try { await ready(); Play.quick(); } catch (e) { console.error(e); all.forEach(b => { const s = b.querySelector('[data-live=starts]'); if (s) s.textContent = 'This did not load. Check your connection and tap again.'; }); }
    starting = false; all.forEach(b => b.removeAttribute('aria-busy'));
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-start]')) start(); });

  /* ---- rooms ---- */
  let kit = null;
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.append(s); });
  const sheet = src => new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = src; l.onload = l.onerror = ok; const last = document.querySelector('link[href*="access.css"]'); if (last) last.before(l); else document.head.append(l); });
  const get = src => fetch(BASE + src).then(r => { if (!r.ok) throw r.status; return r.json(); });
  function ready() {
    return kit || (kit = Promise.all([get('play/content.json' + V), script(BASE + 'play/figure.js' + V), sheet(BASE + 'play/play.css' + V)]).then(async ([c]) => { Play.C = c; await script(BASE + 'play/rooms.js' + V); paintSky(); }).catch(e => { kit = null; throw e; }));
  }
  async function mount(el) {
    const room = el.dataset.play; if (el._busy) return; el._busy = true;
    try { await ready(); el.classList.add('play'); Play.rooms[room](el); }
    catch (e) { console.error(e); el.replaceChildren(h('p', 'This did not load. Check your connection. '), h('button.pill', { onclick: () => mount(el) }, 'Try again')); }
    el._busy = false;
  }
  // A room is drawn when it comes into sight, and drawn again each time it is opened, so it always shows what is true now.
  function look() { document.querySelectorAll('[data-play]').forEach(el => { const on = el.offsetParent !== null && !el.closest('details:not([open])'); if (on && !el._shown) { el._shown = true; mount(el); } else if (!on) el._shown = false; }); }
  document.addEventListener('shown', look); document.addEventListener('toggle', () => setTimeout(look), true); new MutationObserver(look).observe(document.body, { attributes: true, attributeFilter: ['data-tab'] });
  const redraw = () => document.querySelectorAll('[data-play]').forEach(el => { if (el._shown) mount(el); });

  const Play = window.BodyPlay = { BASE, V, GUIDES, h, hold, load, save, S, fresh, commit, pick, path, moon, night, trainedToday, midnight, daysFrom, dayKey, isToday, MOONS, ROMANS, CHAPTERS, RESTS, Free, phase, phaseName, litPath, get, ready, start, redraw, rooms: {}, paintSky };
  paintSky(); addEventListener('load', () => { look(); setTimeout(() => (window.requestIdleCallback || setTimeout)(() => ready().catch(() => {})), 1200); });
  /* ---- adding BodyLore to the Home Screen. Chrome, Edge and Samsung Internet offer it themselves, so the button shows only when they do. ---- */
  let offer = null; const inApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, installs = () => { document.querySelectorAll('[data-install]').forEach(b => { b.hidden = !offer; }); document.querySelectorAll('[data-notinstalled]').forEach(b => { b.hidden = inApp(); }); document.querySelectorAll('[data-installed]').forEach(b => { b.hidden = !inApp(); }); };
  const stay = () => { try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {} };   // asks the browser not to clear the saved story when space runs low
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; installs(); }); addEventListener('appinstalled', () => { offer = null; installs(); stay(); });
  document.addEventListener('click', async e => { const b = e.target.closest('[data-install]'); if (!b || !offer) return; const o = offer; offer = null; o.prompt(); try { await o.userChoice; } catch (x) {} installs(); }); installs(); if (inApp()) stay();
  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register(BASE + 'sw.js').catch(() => {}));
})();
