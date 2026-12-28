// Ask BowerLore, where everything comes from, the safety notes, adding BowerLore to a Home Screen, the first welcome and the walkthrough.
(() => {
  const B = window.Bower, { h, rooms, card, link, fold } = B;

  /* ---- Ask: finds the notes that fit a question. The same rules as the app's AskLore.swift. Nothing typed here is saved or sent. ---- */
  const SMALL = new Set(`a about after come came often today all also am an and any are as at be because been before best but by can could did do doe does each for from get give
    go goe had ha have he her here him hi how i if in into is it its just know let like look made make many may me mean more most much my
    need of on or our out please say she should so some tell than that the their them then there these they thi those to up us
    use wa want was we were what when where which who why will with would you your explain happen thing kind`.split(/\s+/));
  function root(w) {
    if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y'; if (w.length > 4 && w.endsWith('ves')) return w.slice(0, -3) + 'f';
    if (w.length > 4 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2); if (w.length > 2 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
    const full = w.length; if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3); else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
    if (w.length === 3 && full > 3 && /^[^aeiou][aeiou][^aeiouwxy]$/.test(w)) return w + 'e'; // "caring" is "care", not "car"
    return w.length > 4 && w.endsWith('e') ? w.slice(0, -1) : w;
  }
  const words = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’]s?\b/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(root).filter(w => !SMALL.has(w) && (w.length > 1 || /\d/.test(w)));
  const sentences = t => window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(t)].map(s => s.segment) : t.match(/[^.!?]+[.!?]*\s*/g) || [t];
  function passages(title, text, source, url, most = 650) {
    const parts = []; let part = ''; for (const s of sentences(text.replace(/(?<!\.)\.\.(?!\.)/g, '.'))) { if (part && part.length + s.length > most) { parts.push(part); part = ''; } part += s; } parts.push(part);
    return parts.map(p => p.trim()).filter(Boolean).map(p => ({ title, text: p, source, url }));
  }
  function finder(notes) {
    const all = notes.map(n => { const t = words(n.title), b = words(n.text), c = new Map(); for (const w of [...t, ...b]) c.set(w, (c.get(w) || 0) + 1); return { n, t: new Set(t), c, len: t.length + b.length }; }), usual = Math.max(1, all.reduce((a, e) => a + e.len, 0) / Math.max(1, all.length)), seen = new Map();
    for (const e of all) for (const w of e.c.keys()) seen.set(w, (seen.get(w) || 0) + 1); const rare = w => Math.log(1 + all.length / (seen.get(w) || 1));
    return (q, { most = 4, share = .4, floor = .45 } = {}) => {
      const asked = [...new Set(words(q))]; if (!asked.length) return []; const whole = asked.reduce((a, w) => a + rare(w), 0), hit = [];
      all.forEach((e, at) => { let score = 0, got = 0; for (const w of asked) { const n = e.c.get(w); if (!n) continue; const r = rare(w); got += r; score += r * n * 2.2 / (n + .3 + .9 * e.len / usual); if (e.t.has(w)) score += r * 1.5; } if (got && got >= whole * share) hit.push({ n: e.n, at, score }); });
      hit.sort((a, b) => b.score - a.score || a.at - b.at); if (!hit.length) return []; const best = hit.slice(0, most).filter(x => x.score >= hit[0].score * floor);
      return [...new Set(best.map(x => x.n.title))].flatMap(t => best.filter(x => x.n.title === t).sort((a, b) => a.at - b.at)).map(x => x.n);
    };
  }
  const CC = 'https://www.thecorestandards.org/', NGSS = 'https://www.nextgenscience.org/standards';
  // Every grade, the family's own first so theirs wins a tie, then the lore. Each note names its grade.
  async function notes() {
    const own = B.d.children.length ? [B.current()] : B.currents(), ids = B.c.grades.map(g => g.id), order = [...ids.filter(i => own.includes(i)), ...ids.filter(i => !own.includes(i))], out = [];
    for (const g of await Promise.all(order.map(i => B.json(`play/data/grade-${i}.json`)))) for (const q of g.quarters) { const place = `${g.title}, quarter ${q.number}`; for (const s of q.subjects) {
      const from = `${s.heading}, ${place}`, sci = s.kind === 'science'; for (const i of s.items || []) if (i.type === 'standard') out.push({ title: 'Skill ' + i.code, text: i.text, source: `${sci ? 'Next Generation Science Standards' : 'Common Core State Standards'}, ${place}`, url: sci ? NGSS : CC });
      if (s.summary) { const f = (s.fields || []).find(x => x.label === 'OER Project'), l = f ? [...f.value.matchAll(/<(https?:[^>]+)>/g)].map(m => m[1]) : [], u = l.find(x => x.includes('World-History')) || l[0]; out.push(...passages(s.heading, s.summary, `BowerLore’s own summary, ${place}.${u ? ' Read more at the OER Project' : ''}`, u)); }
      for (const r of s.regions || []) for (const y of r.questions) out.push({ title: `${y.society}, ${r.name}`, text: y.text, source: `BowerLore’s own question to look into. ${from}` });
      for (const w of s.words || []) out.push({ title: `${w.term} (${w.part})`, text: `${w.term} means: ${w.meaning}`, source: `BowerLore’s own word list. ${from}` }); } }
    for (const l of B.c.lore) out.push(...passages(l.title, l.text, l.source ? l.source[0] : 'BowerLore’s lore', l.source && l.source[1]));
    const once = new Set(); return out.filter(n => { const k = n.title + '\n' + n.text; return !once.has(k) && once.add(k); });
  }
  const HEALTH = new Set(words('poison poisonous toxic venom venomous bite bitten sting stung medicine medicinal medical dose pregnant allergy allergic rash edible symptom cure swallow'));
  const EXAMPLES = ['Equivalent fractions', 'What does reluctant mean?', 'Questions about the printing press'], SORRY = 'Sorry, that is not in BowerLore’s notes yet.';
  let find = null, made = '', q = '', got = null;
  rooms.ask = ctx => {
    const say = t => B.tell(t), box = h('input', { type: 'text', value: q, name: 'question', enterKeyHint: 'search', autocomplete: 'off', maxLength: 400, placeholder: 'Type or say a question', oninput: e => { q = e.target.value; } });
    const ask = async text => {
      q = text.trim(); if (!q) { box.focus(); return; } const plain = q.toLowerCase(); got = { q, found: [], tip: '', others: null };
      if (['kill myself', 'suicid', 'hurt myself', 'want to die', 'end my life'].some(w => plain.includes(w))) { got.urgent = true; got.tip = 'You matter, and you do not have to handle this alone. In the United States, call or text 988 any time. In danger right now, call 911. Tell a person you trust today.'; ctx.redraw(); say(got.tip); return; }
      const mine = got; got.busy = true; ctx.redraw(); const who = B.currents().join() + '|' + B.current();
      try { if (!find || made !== who) { find = finder(await notes()); made = who; } } catch (e) { mine.busy = false; mine.tip = 'BowerLore’s notes could not load. Check the internet and try again.'; ctx.redraw(); say(mine.tip); return; }
      if (got !== mine) return; got.busy = false; got.found = find(q, { share: .2 }); got.unsure = got.found.length && !find(q, { share: .6 }).length;
      if (words(q).some(w => HEALTH.has(w))) got.tip = 'These notes are for learning, not medical advice. In the United States, Poison Control is free at 1-800-222-1222. In an emergency, call 911.';
      ctx.redraw(); say(got.tip || (!got.found.length ? SORRY : got.found.length === 1 ? '1 note found.' : got.found.length + ' notes found.'));
    };
    const note = n => h('section.v', { style: '--c:var(--b-navy)' }, h('h4', n.title), h('p', n.text), h('p.fine', n.url ? h('a', { href: n.url, target: '_blank', rel: 'noopener' }, n.source) : 'Source: ' + n.source));
    const form = h('form', { onsubmit: e => { e.preventDefault(); ask(box.value); } }, h('label.lab', 'Your question', box), h('button.btn', { type: 'submit' }, 'Ask'));
    const missed = () => got.others ? [h('h3', got.others.length ? 'Sorry about that. Was it one of these?' : 'Sorry about that. There is not a closer note, but other words may find one.'), got.others.map(note), h('button.pill', { onclick: () => { const i = document.querySelector('[name=question]'); if (i) { i.focus(); i.select(); } } }, 'Ask it another way')]
      : h('button.lk', { onclick: () => { const near = find ? find(got.q, { most: 8, share: .15, floor: .1 }) : []; got.others = near.filter(n => !got.found.includes(n)).slice(0, 3); ctx.redraw(); say(got.others.length ? 'Closer notes are shown below.' : 'There is not a closer note.'); } }, 'Not what you meant?');
    return [h('p', 'Ask about a school skill, a word or a time in history. Or name something your family did and see which skills fit.'), form,
      !got ? [h('h3', 'Try one'), h('div.row', EXAMPLES.map(x => h('button.pill', { onclick: () => { box.value = x; ask(x); } }, x)))]
        : [h('h3', got.q), got.tip && h('p', h('b', got.tip)), got.busy ? h('p.soft', 'Looking through the notes…') : got.found.length ? [h('p', h('b', got.unsure ? 'That may not be in BowerLore’s notes. These are the closest ones:' : 'From BowerLore’s notes')), got.found.map(note)] : !got.tip && h('p', h('b', SORRY), ' Try other words, or one main word.'), got.busy || got.urgent ? null : missed()],
      h('p.fine', 'Answers come straight from the notes built into BowerLore. Your question is not saved or sent.')];
  };

  /* ---- Crossroads: every outside source, with the notices ---- */
  const src = (name, use, url, note) => h('div.src', url ? h('a', { href: url, target: '_blank', rel: 'noopener' }, name) : h('b', name), h('p', use), note && h('p.fine', note));
  rooms.sources = () => [h('p', 'Where this knowledge comes from.'), B.brokenRow(),
    fold('src-facts', 'Content and facts', null, [src('Common Core State Standards', 'Maths and English codes the lessons line up with.', CC, '© NGA Center and CCSSO'), src('Next Generation Science Standards', 'Science codes the lessons line up with.', NGSS, 'NGSS is a registered trademark of WestEd'), h('a.lk', { href: '#states' }, 'Standards by state'),
      src('Free textbooks', 'Illustrative Mathematics, CK-12, OpenStax, OpenSciEd and Core Knowledge are linked on each practice test as books to study from. Practice test questions are written by BowerLore.', null, 'Licences are noted beside each book'), src('MacTutor History of Mathematics', 'Biographies and portraits behind Maths wonders. The pattern drawings are made by BowerLore.', 'https://mathshistory.st-andrews.ac.uk/'), src('Encyclopaedia Britannica', 'Background reading, opened by search.', 'https://www.britannica.com/'), src('OER Project', 'Background reading for history.', 'https://www.oerproject.com/'), src('British Museum, Smithsonian and PBS LearningMedia', 'Search words for pictures and objects to look at together.'), src('Reading Like a Historian', 'A way of reading sources, by the Stanford History Education Group / Digital Inquiry Group.')], { one: 'src', open: true }),
    fold('src-lore', 'Lore', null, B.c.lore.filter(l => l.source).map(l => src(l.title, `Checked against ${l.source[0]}.`, l.source[1])), { one: 'src' }),
    fold('src-sky', 'Weather, towns and the sun', null, [src('U.S. National Weather Service', 'The weather on this website.', 'https://www.weather.gov/'), src('NOAA JetStream weather school', 'The “Why?” facts and the storm, heat and cold safety notes on the Outside today card.', 'https://www.noaa.gov/jetstream'), src('NOAA solar equations', 'Where the sun sits in the sky for the sundial, worked out on this device.', 'https://gml.noaa.gov/grad/solcalc/'), src('zipcodes', 'Town and ZIP code positions, © Dav Glass and contributors.', B.BASE + 'play/places/LICENSE.txt', 'BSD License')], { one: 'src' }),
    fold('src-pics', 'Pictures', null, [src('iNaturalist', 'The icon and the forest header: a satin bowerbird by Abby Darrah and a bower by Sockrosma, cropped, recolored and combined.', 'https://www.inaturalist.org/', 'CC BY 4.0')], { one: 'src' }),
    fold('src-notes', 'Notices', null, B.c.notices.map(n => h('p.fine', n)), { one: 'src' })];

  rooms.safety = () => [card('red', 'Safety', h('p', 'BowerLore is an educational planning aid, not an official state curriculum and not professional advice. Plant and animal names are for learning only: never touch or eat anything based on a guide alone. Adults supervise all knife and heat work in the kitchen.')),
    card('brown', 'How this was made', h('p', 'Made by a family with help from Claude, an AI assistant made by Anthropic. Because parts were AI-assisted, errors are possible. Please check anything important against the original sources.')), h('a.lk', { href: '#sources' }, 'Every source'), B.brokenRow()];

  /* ---- on the Home Screen ---- */
  rooms.install = ctx => {
    const apple = B.apple, ask = B.canInstall(); if (B.installed) return [h('p', 'BowerLore is on this device’s Home Screen, and you are using it from there.'), h('p.fine', 'It works without the internet too. Only the weather and links to other websites need a connection.')];
    return [h('p', 'BowerLore can sit on your Home Screen like any other app. It opens in its own window, and it works without the internet after the first visit. You do not need an app store, and this does not cost anything.'), ask && h('button.btn', { onclick: () => B.install().then(ctx.redraw) }, 'Add BowerLore now'),
      fold('in-a', 'Android phone or tablet', 'Chrome, Edge, Samsung Internet or Firefox', h('ol.steps', h('li', 'Open the browser’s menu. In Chrome it is the three dots at the top right.'), h('li', 'Choose ', h('b', 'Add to Home screen'), ' or ', h('b', 'Install app'), '.'), h('li', 'Tap ', h('b', 'Install'), ' or ', h('b', 'Add'), '. BowerLore’s bird shows up with your other apps.')), { one: 'in', open: !apple }),
      fold('in-i', 'iPhone or iPad', 'Safari', [h('ol.steps', h('li', 'Tap the ', h('b', 'Share'), ' button. It may be inside the three dots.'), h('li', 'Scroll down and tap ', h('b', 'Add to Home Screen'), ', then ', h('b', 'Add'), '.')), h('p.fine', 'The Home Screen copy may start empty, apart from what you wrote in Safari. If you have written something already, save a copy first and bring it back there.')], { one: 'in', open: apple }),
      fold('in-c', 'Chromebook or computer', 'Chrome or Edge', h('p', 'Look for the install picture at the right end of the address bar, or open the browser’s menu and choose the line that installs BowerLore.'), { one: 'in' }),
      h('p.fine', 'Already writing in this browser? ', h('a', { href: '#yours' }, 'Save a copy'), ' now and then, wherever you use BowerLore.')];
  };

  /* ---- the first visit: what this is, then a walkthrough or straight in ---- */
  const shut = () => { const ok = document.querySelector('.sheet[open] .ok'); if (ok) ok.click(); };
  rooms.welcome = () => { const hi = h('h3', { tabIndex: -1 }, 'More time with your kids'); setTimeout(() => hi.isConnected && hi.focus({ preventScroll: true }), 60); return [h('div.hello', h('img', { src: B.BASE + 'icon-192.png', alt: '', width: 72, height: 72 }), h('div', hi, h('p', 'BowerLore is your family’s learning passport, from kindergarten to grade 12.'))),
    h('ul.does', ['Stamp what your child has learned.', 'Notice the weather, a plant and an animal outside.', 'Plan dinners, and let a child lead a recipe.', 'Keep the funny and lovely things everyone says.'].map(t => h('li', t))),
    h('p', 'You do not need an account. What you write stays in this browser.'),
    h('button.btn.full', { onclick: () => { shut(); setTimeout(() => tour(0), calm ? 60 : 320); } }, 'Show me around'), h('button.btn.full.quiet', { onclick: shut }, 'Skip'),
    h('p.fine', 'The walkthrough is six short stops. To see this again, ', window.BOWER_ROOMS ? 'open For parents and teachers and choose Welcome and walkthrough.' : 'tap the info button and choose Welcome and walkthrough.')]; };

  /* ---- the walkthrough: a small card that visits the real pages. It never blocks the page behind it. ---- */
  const calm = B.calm, STOPS = [
    ['today', 'Bower: start here', 'A table question, a short piece of lore and a dad joke are new every day. Read one out loud and see where it goes.', '.home .stack'],
    ['passport', 'Passport: stamp what they learn', 'Tap a grade to see its objectives. When your child has one, tap it, and it gets today’s date.', '.grades'],
    ['yardlore', 'YardLore: five minutes outside', 'Write four lines: the weather, the sky, one plant and one animal. The field guide keeps a list of every living thing you find.', '[href="#page"]'],
    ['table', 'Table: plan dinners', 'Write a dinner beside each day. Further down, make a recipe card that a child can lead.', '.dinners'],
    ['lorebook', 'Lore book: keep the good lines', 'Write what you noticed, cooked, said or made. You can also tap the microphone and say it, if your browser has one.', 'textarea'],
    ['today', 'Ask and the Toolbox', 'Ask BowerLore finds the school skill behind something you did. The Toolbox has a clock, a timer, a compass and more. That is everything. Have fun!', '[href="#ask"]']];
  let box = null, at = 0, lit = null, seek = 0;
  const dim = () => { clearTimeout(seek); if (lit) lit.classList.remove('lit'); lit = null; };
  // The card sits above the tab bar, however tall the words make it.
  const place = () => { if (!box) return; const bar = document.querySelector('.tabbar,.tabs'), r = bar && bar.getBoundingClientRect(), low = r && r.height && r.top > innerHeight / 2 && r.width > r.height; box.style.bottom = (low ? innerHeight - r.top + 8 : 14) + 'px'; document.documentElement.style.setProperty('--tour', box.offsetHeight + 'px'); };
  const point = (tab, sel, tries = 0) => { const page = document.getElementById(tab), e = page && [...page.querySelectorAll(sel)].find(x => x.getClientRects().length); if (!e) { if (tries < 20) seek = setTimeout(point, 100, tab, sel, tries + 1); return; } lit = e; e.classList.add('lit'); e.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); };
  function end() { if (!box) return; dim(); box.remove(); box = null; document.body.classList.remove('touring'); const a = document.querySelector('.tabbar [aria-current]') || document.querySelector('.r[open]>summary') || document.querySelector('.bl-home'); if (a) a.focus({ preventScroll: true }); }
  function draw() {
    const [tab, title, words, sel] = STOPS[at], last = at === STOPS.length - 1, head = h('h2', { id: 'tour-h', tabIndex: -1 }, title);
    dim(); box.replaceChildren(h('p.fine', { id: 'tour-n' }, `Stop ${at + 1} of ${STOPS.length}`), head, h('p', { id: 'tour-w' }, words),
      h('div.row', at ? h('button.pill', { onclick: () => step(at - 1) }, 'Back') : null, h('button.btn', { onclick: () => last ? end() : step(at + 1) }, last ? 'Start using BowerLore' : 'Next'), last ? null : h('button.lk', { onclick: end }, 'End walkthrough')));
    place(); box.scrollTop = 0; head.focus({ preventScroll: true }); seek = setTimeout(point, 120, tab, sel);
  }
  function step(n) { at = n; if (location.hash !== '#' + STOPS[at][0]) B.go(STOPS[at][0]); draw(); }
  function tour(n) {
    if (!box) { box = h('dialog.tour.bw', { 'aria-labelledby': 'tour-h', 'aria-describedby': 'tour-n tour-w', onkeydown: e => { if (e.key === 'Escape') { e.preventDefault(); end(); } } }); document.body.append(box); document.body.classList.add('touring'); box.show(); }
    step(n);
  }
  addEventListener('resize', place);
  // The phone's own back button goes one stop back too.
  addEventListener('popstate', () => { if (!box) return; const k = location.hash.slice(1); if (k !== STOPS[at][0] && at && STOPS[at - 1][0] === k) { at--; draw(); } });
  B.asker = { finder, words, notes };
})();
