// BowerLore's own pages: Bower (home), Passport, YardLore, Around Our Table and the Lore book, following the app's screens.
(() => {
  const B = window.Bower, { h, icon, card, seg, fold, field, tick, link, x, select, ui, short, text, line, rooms } = B;
  const KINDS = ['Noticed', 'Cooked', 'Said', 'Made'], DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], PLATE = ['Protein', 'Vegetable', 'Carbohydrate', 'Dairy', 'Healthy fat', 'Fruit to finish'];
  const TINT = { math: 'red', science: 'teal', history: 'navy', writing: 'brown', vocabulary: 'brown' };
  const CC = 'https://www.thecorestandards.org/', NGSS = 'https://www.nextgenscience.org/standards';
  const states = () => B.json('data/state-standards.json'), species = () => B.json('data/florida-species.json');
  // A box whose unsent words survive a redraw, a closed sheet and a reload.
  const draft = (k, props) => ({ value: ui['draft.' + k] || '', oninput: e => { ui['draft.' + k] = e.target.value; }, ...props }), sent = (...ks) => ks.forEach(k => { ui['draft.' + k] = ''; });
  const say = k => ui['draft.' + k] || '';
  // Addresses in <angle brackets> become links that can be tapped.
  const linked = t => t.split(/<(https?:[^>]+)>/).map((p, i) => i % 2 ? h('a', { href: p, target: '_blank', rel: 'noopener' }, 'Open the page') : p);
  const hints = (id, list) => h('datalist', { id }, [...new Set(list)].map(v => h('option', { value: v })));
  const form = (go, ...kids) => h('form', { autocomplete: 'on', onsubmit: e => { e.preventDefault(); go(e.target); } }, kids);
  const passport = g => { ui.grade = g; ui.quarter = 1; };

  /* ---- Bower: today ---- */
  function joke(j, told, tell) { return h('button.joke', { 'aria-live': 'polite', onclick: tell }, h('span.story', j[0]), told ? h('b', j[1]) : h('small', 'Tap for the answer')); }
  rooms.home = ctx => {
    const d = B.d, piece = B.c.lore[B.dayOfYear % B.c.lore.length], empty = !Object.keys(d.stamps).length && !d.journal.length && !d.lore.length && !d.recipes.length && !d.wishes.length;
    const anchors = [['outdoors', 'Notice outdoors', 'A bird, a plant, the moon', ['A bird', 'A new flower', 'The moon', 'Animal tracks', 'Clouds']], ['story', 'Story to tell', 'One story from history', B.c.lore.map(l => l.title)], ['sport', 'Sport of the week', 'Soccer, swimming, something new', ['Soccer', 'Swimming', 'Basketball', 'A long walk', 'Bike ride', 'Jump rope']]];
    const done = () => anchors.filter(a => line(d.week[a[0]])).length, dn = h('small', done() + ' of 3');
    const deck = [B.example ? card('gold', 'Example family', h('p', 'A made-up family. Look around; nothing here is saved.'), h('button.btn', { onclick: B.hideExample }, 'Back to our own passport'))
      : empty && card('gold', 'New here?', h('p', 'See BowerLore after a few weeks of use, or open the Passport and stamp your first objective.'), h('div.row', h('button.btn', { onclick: () => B.showExample(example()) }, 'Show a filled-in example'))),
      card('red', 'Tonight’s table question', h('p.story', B.c.questions[B.dayOfYear % B.c.questions.length])),
      card('brown', 'Today’s piece of lore', h('h3', piece.title), h('p', { className: ctx.more ? '' : 'clip' }, piece.text), h('button.lk', { 'aria-expanded': !!ctx.more, onclick: e => { const p = e.target.previousSibling, shut = p.classList.toggle('clip'); e.target.textContent = shut ? 'Read more' : 'Show less'; e.target.setAttribute('aria-expanded', !shut); const s = e.target.nextSibling; if (s) s.hidden = shut; } }, 'Read more'), piece.source && h('p.fine', { hidden: true }, 'Source: ', h('a', { href: piece.source[1], target: '_blank', rel: 'noopener' }, piece.source[0]))),
      card('gold', 'Dad joke of the day', joke(B.c.jokes[B.dayOfYear % B.c.jokes.length], ui.told === B.dayKey(), () => { ui.told = B.dayKey(); ctx.redraw(); }), h('a.lk', { href: '#jokes' }, 'More dad jokes'))];
    const ids = d.children.length ? [B.current()] : B.currents();
    return h('div.home', h('div.stack.deck', deck), h('div.under',
      h('a.v.go', { href: '#ask', style: '--c:var(--b-navy)' }, h('i.e', { 'aria-hidden': 'true' }, '💬'), h('span', h('b', 'Ask BowerLore'), h('small', 'Find the school skill behind something you did, a word, or a time in history'))),
      h('a.v.go', { href: '#outside', style: '--c:var(--b-teal)' }, h('i.e', { 'aria-hidden': 'true' }, '🌤️'), h('span', h('b', 'Outside today'), h('small', 'The weather, and how warm it will get'))),
      h('a.v.go', { href: '#toolbox', style: '--c:var(--b-navy)' }, h('i.e', { 'aria-hidden': 'true' }, '🧰'), h('span', h('b', 'Toolbox'), h('small', 'Clock, timer, compass, ruler and more'))),
      ids.map(B.grade).filter(Boolean).map(g => h('a.v.go', { href: '#grade', style: '--c:var(--b-navy)', onclick: () => passport(g.id) }, h('i.e', { 'aria-hidden': 'true' }, '🛂'), h('span', h('b', (B.child() ? B.child().name + ': ' : '') + g.title), h('progress', { max: g.codes.length, value: B.count(g.id), 'aria-label': 'Stamped' }), h('small', `${B.count(g.id)} of ${g.codes.length} stamped`)))),
      h('details.v.anchors', { 'data-k': 'anchors', style: '--c:var(--b-teal)' }, h('summary', h('span', h('span.eye', 'This week’s anchors'), dn)), anchors.map(([k, l, ph, ideas]) => [listed('an-' + k, field(l, { value: d.week[k] || '', placeholder: ph, maxLength: 120, name: 'week-' + k, oninput: e => { d.week[k] = e.target.value; dn.textContent = done() + ' of 3'; B.keep(); } })), hints('an-' + k, ideas)])),
      !B.installed && matchMedia('(pointer:coarse)').matches ? h('a.v.go', { href: '#install', style: '--c:var(--b-brown)' }, h('i.e', { 'aria-hidden': 'true' }, '📲'), h('span', h('b', 'Put BowerLore on your Home Screen'), h('small', 'It opens like any app, and works offline'))) : null));
  };
  const listed = (id, el) => { el.querySelector('input').setAttribute('list', id); return el; };

  /* ---- dad jokes ---- */
  let order = null, at = 0, told = false;
  rooms.jokes = ctx => {
    const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; order = order || mix(B.c.jokes); const j = order[at];
    return [card('red', 'Read it out loud', joke(j, told, () => { told = true; ctx.redraw(); })), h('button.btn.full', { onclick: () => { if (!B.use('dadJoke')) return; told = false; if (++at === order.length) { order = mix(B.c.jokes); if (order[0] === j) order.push(order.shift()); at = 0; } ctx.redraw(); } }, 'Another one'),
      h('div.row', navigator.share && h('button.pill', { onclick: () => navigator.share({ text: j[0] + '\n\n' + j[1] }).catch(() => {}) }, 'Send it to somebody'), h('button.pill', { onclick: () => navigator.clipboard.writeText(j[0] + '\n\n' + j[1]).then(() => B.toast('Copied.'), () => B.toast('This browser did not allow copying.')) }, 'Copy it')), h('p.soft', 'Groaning is allowed. So is telling it again tomorrow.'), B.footer('dadJoke')];
  };

  /* ---- Passport ---- */
  const tested = (s, g) => s && s.tests && s.tests.tested ? ['English language arts', 'maths', 'science', 'social studies', 'physical fitness', 'reading screening'].filter(k => (s.tests.tested[k] || []).includes(g)) : [];
  const stateRows = s => [s.history && h('p', s.history), s.links.map(l => link(l.url, l.title, l.note)), s.tests && [h('p', h('b', 'State tests '), s.tests.summary), s.tests.measures && h('p.soft', 'Measured against: ' + s.tests.measures), s.tests.url && link(s.tests.url, s.state + '’s testing page')]];
  rooms.passport = async ctx => {
    const d = B.d, all = await states(), st = all.find(s => s.state === d.homeState), now = B.currents();
    return h('div.cols', h('div', h('div.v', { style: '--c:var(--b-brown)' }, h('div.split', h('h2.eye', 'Travellers'), h('a.lk', { href: '#children' }, d.children.length ? 'Add or remove' : 'Add a child')),
        d.children.length ? select('Whose passport', d.children.map(c => [c.id, c.name]), B.child().id, v => { d.activeChildID = v; B.changed(); }, { bare: true }) : h('p.soft', 'One passport for the whole family, or one for each child.')),
      h('h2.eye.gap', 'Kindergarten to grade 12'), h('div.grades', B.c.grades.map(g => { const n = B.count(g.id), cur = now.includes(g.id); return h('a.gr' + (cur ? '.cur' : ''), { href: '#grade', onclick: () => passport(g.id) }, h('b', g.title.replace('Kindergarten', 'K').replace('Grade ', '')), h('span', g.id === 'k' ? 'Kindergarten' : 'Grade ' + g.id), h('small', `${n} of ${g.codes.length}`), cur && h('span', 'Current grade'), h('progress', { max: g.codes.length, value: n, 'aria-hidden': 'true' })); }))),
    h('div', h('div.links', h('a.li', { href: '#practice', onclick: () => { ui.grade = ui.grade || B.current(); } }, h('i.e', { 'aria-hidden': 'true' }, '✏️'), h('span', h('b', 'Maths practice tests'), h('small', 'Ten fresh questions for any grade'))), h('a.li', { href: '#wonders' }, h('i.e', { 'aria-hidden': 'true' }, '🌀'), h('span', h('b', 'Maths wonders'), h('small', 'Ten patterns and sixteen mathematicians')))),
      fold('state', 'Our state’s standards', d.homeState || 'Not chosen', [select('Our state', [['', 'Not chosen'], ...all.map(s => [s.state, s.state])], d.homeState, v => { d.homeState = v; B.changed(); }), st ? [stateRows(st), h('p.fine', `${st.standardsName}, ${st.agency}. Each grade page now links here, so you can check an objective against your state’s own wording. The agency did not review or endorse this app.`)] : h('p.fine', 'Choose your state and every grade page links to its standards.'), h('a.lk', { href: '#states' }, 'All states')], { one: 'p', c: 'teal' }),
      fold('source', 'Read the standards at the source', 'Common Core and NGSS', [link(CC, 'Common Core State Standards'), link(NGSS, 'Next Generation Science Standards'), h('p.fine', 'Math and writing: Common Core. Science: for use with NGSS*. Full notices are under About.')], { one: 'p' }),
      fold('records', 'Share our records', 'Stamps and journal as plain text', B.shareRow('BowerLore records', records), { one: 'p' })));
  };
  function records() {
    const d = B.d, out = ['BowerLore records', ''];
    for (const p of d.children.length ? d.children : [{ id: 'family', name: 'Our family' }]) {
      out.push(p.name); const mine = Object.entries(d.stamps).filter(([k]) => k.startsWith(p.id + '|')).sort((a, b) => a[1] < b[1] ? -1 : 1); if (!mine.length) out.push('  Nothing stamped yet.');
      for (const [k, when] of mine) { const [, g, code] = k.split('|'); out.push(`  ${short(when)}  ${(B.grade(g) || { title: g }).title}  ${code}`); } out.push('');
    }
    if (d.journal.length) { out.push('Nature journal'); d.journal.forEach(e => out.push(`  ${short(e.date)}: weather ${e.weather}; sky ${e.sky}; plant ${e.plant}; animal ${e.animal}`)); }
    return out.join('\n');
  }
  rooms.children = ctx => [form(() => { const n = say('child'); if (!line(n)) return; sent('child'); B.addChild(n, ui.childGrade || 'k'); }, field('Name or nickname', draft('child', { maxLength: 30, autocomplete: 'off', name: 'child' })), select('Grade', B.c.grades.map(g => [g.id, g.title]), ui.childGrade || 'k', v => { ui.childGrade = v; }), h('button.btn', { type: 'submit' }, 'Add')),
    h('p.fine', 'A name and a grade, nothing else. One letter is enough. You might use a nickname or an initial instead of a real name. Names stay in this browser.'),
    B.d.children.length ? [h('h2.eye', 'Children'), h('ul.rows2', B.d.children.map(c => h('li', h('span', h('b', c.name), h('small', B.grade(c.gradeID).title)), x(c.name, () => B.removeChild(c))))), h('p.fine', 'Removing a child removes their stamps too.')] : null];

  const pull = g => B.json(`play/data/grade-${g}.json`), standards = G => G.quarters.flatMap(q => q.subjects.flatMap(s => s.items.filter(i => i.type === 'standard')));
  const strand = c => c.split(/[.-]/).find(t => t && t.toUpperCase() !== 'K' && /\p{L}/u.test(t)) || '';
  rooms.grade = async ctx => {
    const d = B.d, id = ui.grade || B.current(), g = B.grade(id) || B.c.grades[0], G = await pull(g.id), q = G.quarters.find(x => x.number === +ui.quarter) || G.quarters[0], st = d.homeState && (await states()).find(s => s.state === d.homeState), mine = B.child(); ctx.title(g.title);
    const inQ = q.subjects.flatMap(s => s.items.filter(i => i.type === 'standard')), got = inQ.filter(i => d.stamps[B.key(g.id, i.code)]).length, subs = tested(st, g.id), cur = B.currents().includes(g.id);
    const subject = s => {
      const c = TINT[s.kind], k = s.kind, o = { one: 'sub', c, open: (ui.sub == null ? 'math' : ui.sub) === k, on: e => { if (e.target !== e.currentTarget) return; if (e.target.open) ui.sub = k; else if ((ui.sub == null ? 'math' : ui.sub) === k && e.target.isConnected) ui.sub = ''; } };
      if (s.kind === 'history') { const main = s.fields.filter(f => f.label === 'Central question'), rest = s.fields.filter(f => f.label !== 'Central question');
        return fold(k, s.heading, null, [s.summary && h('p', s.summary), main.map(f => [h('span.eye', { style: '--c:var(--b-navy)' }, f.label), h('p.story', f.value)]), s.regions.map(r => fold(k + r.name, r.name, null, r.questions.map(y => h('p', h('b', y.society + ' '), y.text)), { one: 'reg' })), fold(k + 'more', 'Topics, standards and where to read more', null, rest.map(f => h('p', h('b', f.label + ' '), linked(f.value))), { one: 'reg' })], o); }
      if (s.kind === 'vocabulary') return fold(k, s.heading, `${s.words.length} words`, [s.prompt && [h('span.eye', 'Story prompt'), h('p.story', s.prompt)], h('dl', s.words.map(w => [h('dt', `${w.term} (${w.part})`), h('dd', w.meaning)])), s.items.map(i => h('p', i.text))], o);
      const real = s.items.filter(i => i.type === 'standard'), n = real.filter(i => d.stamps[B.key(g.id, i.code)]).length;
      return fold(k, s.heading, `${n} of ${real.length} stamped`, s.items.map(i => {
        if (i.type !== 'standard') return h('p.grp', i.text); const when = d.stamps[B.key(g.id, i.code)], seen = d.threeRule ? B.sightings(g.id, i.code) : 0, notes = B.evidence(g.id, i.code).filter(e => e.text).length;
        return h('div.std', h('button.st', { 'aria-pressed': !!when, onclick: () => B.tapObjective(g.id, i.code) }, h('span', h('small.code', i.code), i.text, seen && !when ? h('small', `Seen on ${seen} of 3 days`) : null), when ? h('span.stamp', h('i', 'Mastered'), new Date(when).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })) : h('span.ring')), h('a.nb' + (notes ? '.has' : ''), { href: '#objective', 'aria-label': `Notes for ${i.code}${notes ? ', ' + notes + ' written' : ''}`, onclick: () => { ui.code = i.code; } }, icon('note'), notes || null));
      }), o);
    };
    return [h('p.fine', g.era.replace(/ · question level.*/, '')), seg('Quarter', G.quarters.map(y => [y.number, 'Quarter ' + y.number]), q.number, v => { ui.quarter = v; ctx.redraw(); }), h('p', h('b', `${got} of ${inQ.length}`), ' objectives stamped this quarter'),
      q.subjects.map(subject),
      h('div.row', cur && !(mine && mine.gradeID !== g.id) ? (d.children.length ? null : B.currents().length > 1 && h('button.pill', { onclick: () => { if (d.selectedGrade === g.id) d.selectedGrade = d.moreGrades.shift(); else d.moreGrades = d.moreGrades.filter(y => y !== g.id); B.changed(); } }, 'Remove from our current grades')) : h('button.pill', { onclick: () => { if (mine) mine.gradeID = g.id; else d.moreGrades.push(g.id); B.changed(); } }, mine ? `Make this ${mine.name}’s current grade` : 'Add to our current grades'),
        !mine && cur && d.selectedGrade !== g.id && h('button.pill', { onclick: () => { d.moreGrades = [d.selectedGrade, ...d.moreGrades.filter(y => y !== g.id)]; d.selectedGrade = g.id; B.changed(); } }, 'Make this our main grade'), h('a.pill', { href: '#practice' }, 'Maths practice test'), h('a.pill', { href: '#wonders' }, 'Maths wonders')),
      tick('Stamp after three sightings on different days', d.threeRule, v => { d.threeRule = v; B.changed(); }),
      st && h('div.v', { style: '--c:var(--b-teal)' }, st.links[0] && link(st.links[0].url, `Check against ${st.standardsName.startsWith(st.state + '’s') || st.standardsName.startsWith(st.state + "'s") ? '' : st.standardsName.includes(st.state) ? 'the ' : st.state + '’s '}${st.standardsName}`), h('p.fine', subs.length ? `${st.state} tests this grade in: ${subs.join(', ')}.` : st.tests ? st.tests.summary : '', +g.id >= 9 && st.tests && st.tests.highSchool ? ' ' + st.tests.highSchool : '')),
      fold('conf', 'Conference sheet', 'For a teacher meeting, or your own files', B.shareRow('Conference sheet ' + g.title, () => conference(g, G, st)))];
  };
  function conference(g, G, st) {
    const d = B.d, out = [`Conference sheet: ${B.child() ? B.child().name : 'Our family'}, ${g.title}`, `Prepared ${new Date().toLocaleDateString(undefined, { dateStyle: 'long' })} with BowerLore. A parent's own record, not a school report.`];
    if (st) { out.push(`State: ${st.state}. Standards: ${st.standardsName}, ${st.agency}.`); const t = tested(st, g.id); if (t.length) out.push(`${st.state} tests this grade in: ${t.join(', ')}.`); } out.push('');
    for (const q of G.quarters) { const all = q.subjects.flatMap(s => s.items.filter(i => i.type === 'standard')), done = all.filter(i => d.stamps[B.key(g.id, i.code)]); out.push(`Quarter ${q.number}: ${done.length} of ${all.length} objectives stamped`);
      for (const i of done) { out.push(`  ${i.code}  stamped ${short(d.stamps[B.key(g.id, i.code)])}`, `      ${i.text}`); B.evidence(g.id, i.code).filter(e => e.text).forEach(e => out.push(`      Seen ${short(e.date)}: ${e.text}`)); } out.push(''); }
    const work = standards(G).filter(i => !d.stamps[B.key(g.id, i.code)] && B.evidence(g.id, i.code).length); if (work.length) { out.push('In progress'); work.forEach(i => out.push(`  ${i.code}  seen on ${B.sightings(g.id, i.code)} separate day(s)`)); out.push(''); }
    return [...out, ...B.c.notices.slice(0, 3)].join('\n');
  }
  rooms.objective = async ctx => {
    const d = B.d, gi = B.c.grades.findIndex(g => g.id === (ui.grade || B.current())), g = B.c.grades[gi], G = await pull(g.id), i = standards(G).find(y => y.code === ui.code); if (!i) return h('p', 'Choose an objective from a grade first.'); ctx.title(i.code);
    const near = async n => { const o = B.c.grades[gi + n], s = strand(i.code); return o && s ? standards(await pull(o.id)).filter(y => strand(y.code) === s) : []; }, [before, after] = await Promise.all([near(-1), near(1)]);
    const when = d.stamps[B.key(g.id, i.code)], notes = B.evidence(g.id, i.code), list = l => l.map(y => h('p', h('small.code', y.code), y.text));
    return [h('p', i.text), when ? h('p', h('b', 'Stamped ' + short(when))) : d.threeRule ? h('p', `Seen on ${B.sightings(g.id, i.code)} of 3 separate days`) : null, h('button.pill', { onclick: () => B.tapObjective(g.id, i.code) }, when ? 'Take the stamp back' : d.threeRule ? 'Seen today' : 'Stamp it'),
      form(() => { const t = line(say('note'), 200); if (!t) return; sent('note'); B.addEvidence(g.id, i.code, t); B.changed(); }, field('What did you see? One line.', draft('note', { maxLength: 200, name: 'note' })), h('button.btn', { type: 'submit' }, 'Add')),
      h('ul.rows2', notes.map(n => h('li', h('span', h('small', short(n.date)), n.text || 'Seen'), x('this note', () => { const k = B.key(g.id, i.code); d.evidence[k] = notes.filter(y => y !== n); if (!d.evidence[k].length) delete d.evidence[k]; B.changed(); })))),
      h('p.fine', 'Write what the child did, not a score: “counted to 100 by tens on the porch”. Each line is dated and goes on the conference sheet.'),
      before.length ? fold('b', 'Same strand, the grade before', 'If this objective is hard, look here first', list(before)) : null, after.length ? fold('a', 'Same strand, the grade after', null, list(after)) : null];
  };
  rooms.states = async ctx => { const all = await states(), s = all.find(y => y.state === (ui.state || B.d.homeState)); return [h('p', 'Each state writes its own standards and tests children against them. See for yourself what your state’s schooling is built on: these links open the state’s own website, where the current text lives.'), select('State', [...(s ? [] : [['', 'Choose a state']]), ...all.map(y => [y.state, y.state])], s ? s.state : '', v => { ui.state = v; ctx.redraw(); }), s && h('div.v', { style: '--c:var(--b-teal)' }, h('h3', s.standardsName), stateRows(s), h('p.fine', s.agency)), link(CC, 'Common Core State Standards'), link(NGSS, 'Next Generation Science Standards'), h('p.fine', 'The first link under each state is the best place to start. The agencies did not review or endorse this app. ', h('a', { href: B.BASE + 'states/' }, 'See them all in one chart.')), B.brokenRow()]; };

  /* ---- maths practice tests ---- */
  const tests = {};
  rooms.practice = async ctx => {
    await B.script('test'); const g = B.grade(ui.grade || B.current()) || B.c.grades[0], lv = window.BowerTest.level(g.id), T = tests[g.id] = tests[g.id] || { q: window.BowerTest(g.id), show: false }, course = ['algebra', 'geometry', 'Algebra 2', 'precalculus'][lv - 9], books = B.c.books.filter(b => b.lo <= lv && lv <= b.hi);
    const sheet = () => [`Maths practice test: ${g.title}`, 'Made with BowerLore. Practice only: the questions are written by the app, not taken from a textbook or a state test.', '', 'Name: ____________________    Date: ____________', '', ...T.q.flatMap((q, i) => [`${i + 1}. ${q.prompt}`, '']), 'ANSWER KEY (fold under or cut off)', ...T.q.map((q, i) => `${i + 1}. ${q.answer}   [${q.skill}, ${q.code}]`), '', 'Free textbooks to study from:', ...books.map(b => `- ${b.title}, ${b.by}: ${b.url}`)].join('\n');
    return [select('Grade', B.c.grades.map(y => [y.id, y.title]), g.id, v => { ui.grade = v; ctx.redraw(); }), h('p.soft', course ? `Ten ${course} questions, matching the maths BowerLore places in ${g.title}, made fresh each time.` : `Ten maths questions on the skills the Common Core names for ${g.title}, made fresh each time.`),
      h('div.row', h('button.btn', { onclick: () => { if (!B.use('practiceTest')) return; tests[g.id] = null; ctx.redraw(); } }, 'Make a new test'), tick('Show the answers', T.show, v => { T.show = v; ctx.redraw(); })), B.footer('practiceTest'),
      h('ol.quiz', T.q.map(q => h('li', h('p', q.prompt), h('small', `${q.skill} · ${q.code}`), T.show ? h('b', 'Answer: ' + q.answer) : null))), h('p.fine', 'Practice only. BowerLore writes these questions itself; none is taken from a textbook or a state test, and a score here does not predict a state test result.'),
      fold('share', 'Print or share this test', 'With the answer key at the bottom', B.shareRow('Maths practice test ' + g.title, sheet)),
      fold('books', 'Free textbooks to study from', `${books.length} open textbooks`, [books.map(b => link(b.url, b.title, `${b.by}. ${b.note}`)), h('p.fine', 'These open textbooks teach the same skills and are free to read. The links open each publisher’s own site; their text is not copied here, and none of the publishers reviewed or endorses this app.')])];
  };

  /* ---- YardLore ---- */
  rooms.yardlore = async ctx => {
    const d = B.d, guide = ui.yard === 'guide', F = c => `${Math.round(c * 9 / 5 + 32)}°`;
    if (!guide) return [seg('YardLore', [['journal', 'Nature journal'], ['guide', 'Field guide']], 'journal', v => { ui.yard = v; ctx.redraw(); }), h('a.btn.full', { href: '#page', onclick: e => { if (!B.may('journalPage')) { e.preventDefault(); e.stopPropagation(); } } }, 'Write today’s page'),
      d.journal.length ? B.recent('older', d.journal, 'Earlier pages', e => h('article.v', { style: '--c:var(--b-teal)' }, h('div.split', h('h3.eye', short(e.date)), x('this page', () => B.remove('journal', e, 'Page'))), h('dl.four', [['Weather', e.weather], ['Sky', e.sky], ['Plant', e.plant], ['Animal', e.animal], ['High', e.guessHighC != null && `guessed ${F(e.guessHighC)}${e.realHighC != null ? ', real ' + F(e.realHighC) : ''}`]].filter(r => r[1]).map(([a, b]) => [h('dt', a), h('dd', b)]))), l => h('div.pages', l)) : h('p.soft', 'Five minutes outside, four lines: the weather, the sky, one plant, one animal.'), B.footer('journalPage')];
    const starters = d.species.length ? [] : await species();
    return [seg('YardLore', [['journal', 'Nature journal'], ['guide', 'Field guide']], 'guide', v => { ui.yard = v; ctx.redraw(); }), card('red', 'Safety first', h('p', 'Look first; touch only when a grown-up says yes. Nothing found outdoors is eaten. A name in this list is never permission to touch or taste.')), h('a.btn.full', { href: '#species', onclick: e => { if (!B.may('species')) { e.preventDefault(); e.stopPropagation(); } } }, 'Add a living thing'),
      d.species.length ? lettered(d.species, s => h('li', h('span', h('b', s.name), s.scientific && h('em', s.scientific), s.caution && h('small.warn', s.caution), s.seen.length ? h('small', `Seen ${s.seen.length} time${s.seen.length === 1 ? '' : 's'}, last on ${short(s.seen[s.seen.length - 1])}`) : null), h('button.pill', { 'aria-label': 'Seen ' + s.name, onclick: () => { s.seen.push(new Date().toISOString()); B.changed(); } }, 'Seen'), x(s.name, () => B.remove('species', s, s.name)))) : [h('p.soft', 'Start with twenty living things you are likely to see this month.'), h('button.pill', { onclick: () => { starters.forEach(s => add(s.name, s.scientific, '')); B.changed(); } }, `Add the Florida starter list (${starters.length} species)`)],
      B.plus() ? null : h('p.fine', 'Marking a living thing as seen is always free.'), B.footer('species')];
  };
  // A short life list shows as it is; a long one folds under its first letters.
  function lettered(list, row) { const ul = l => h('ul.rows2', l.map(row)); if (list.length <= 15) return ul(list); const by = {}; list.forEach(s => { const c = (s.name.normalize('NFD')[0] || '').toUpperCase(), k = /\p{L}/u.test(c) ? c : '#'; (by[k] = by[k] || []).push(s); }); return h('div.letters', Object.keys(by).sort().map(k => fold('L' + k, k, `${by[k].length}`, ul(by[k])))); }
  function add(name, sci, caution) { const d = B.d, n = line(name); if (!n || d.species.some(s => s.name.toLowerCase() === n.toLowerCase())) return false; d.species.push({ id: B.id(), name: n, scientific: line(sci), caution: line(caution, 200), seen: [] }); d.species.sort((a, b) => a.name.localeCompare(b.name)); return true; }
  rooms.page = async ctx => {
    await B.script('weather'); const d = B.d, W = B.weather, now = W.today(), names = (await species()).map(s => s.name), last = k => d.journal.map(e => e[k]).filter(Boolean).slice(0, 10), box = (k, l, ph, el) => { const f = field(l, draft('j.' + k, { placeholder: ph, name: k, maxLength: 600 }), el); f.querySelector(el || 'input').setAttribute('list', 'jl-' + k); return f; };
    const date = h('input', { type: 'date', max: B.dayKey(), value: B.dayKey(), required: true });
    return [h('label.lab', 'Date', date), now && [h('button.pill', { onclick: () => { ui['draft.j.weather'] = W.words(now); ui['draft.j.sky'] = W.skyWords(now); ctx.real = now.highC; ctx.redraw(); } }, '🌤️ Fill in from today'), h('p.fine', 'Fills the weather and sky lines from the Outside today card. You can still change them. The plant and the animal are yours to write.')],
      form(() => { const v = Object.fromEntries(['weather', 'sky', 'plant', 'animal'].map(k => [k, text(say('j.' + k), k === 'weather' || k === 'sky' ? 200 : 600)])); if (!Object.values(v).join('')) return B.toast('Write at least one line first.'); if (!B.use('journalPage')) return;
        const day = date.value || B.dayKey(), g = d.highGuesses[day]; d.journal.push({ id: B.id(), date: new Date(day + 'T12:00').toISOString(), ...v, ...(g ? { guessHighC: g.guessC } : {}), ...(g && g.realC != null ? { realHighC: g.realC } : now && day === B.dayKey() && now.highC != null ? { realHighC: now.highC } : {}) }); d.journal.sort((a, b) => a.date < b.date ? 1 : -1); sent('j.weather', 'j.sky', 'j.plant', 'j.animal'); B.changed(); B.toast('Today’s page is in the journal.'); B.back(); },
        box('weather', 'Weather', 'Sunny, windy, how warm'), box('sky', 'Sky', 'Where is the sun, shape of the moon'), box('plant', 'One plant', 'What does it look like today?'), box('animal', 'One animal', 'What is it doing?'),
        hints('jl-weather', [...last('weather'), 'Sunny and warm', 'Sunny and cold', 'Cloudy', 'Windy', 'Light rain', 'Storm', 'Snow', 'Fog']), hints('jl-sky', [...last('sky'), 'Clear blue', 'High thin clouds', 'Gray all over', 'New moon', 'Half moon', 'Full moon']), hints('jl-plant', [...last('plant'), 'Oak leaves turning', 'Dandelion in bloom', 'New buds', 'Moss on a stone', 'Bare branches']), hints('jl-animal', [...last('animal'), ...names]), h('button.btn', { type: 'submit' }, 'Save'))];
  };
  rooms.species = async () => { const list = await species(), f = field('Common name', draft('s.name', { name: 'species' })), s = field('Scientific name (optional)', draft('s.sci', { name: 'scientific', autocapitalize: 'off', spellcheck: false })); f.querySelector('input').setAttribute('list', 'sp-n'); f.querySelector('input').addEventListener('change', e => { const m = list.find(y => y.name.toLowerCase() === e.target.value.trim().toLowerCase()), i = s.querySelector('input'); if (m && !i.value) { i.value = m.scientific; ui['draft.s.sci'] = m.scientific; } });
    return form(() => { if (!line(say('s.name'))) return; if (B.d.species.some(y => y.name.toLowerCase() === line(say('s.name')).toLowerCase())) return B.toast('That one is already on your life list.'); if (!B.use('species')) return; add(say('s.name'), say('s.sci'), say('s.care')); sent('s.name', 's.sci', 's.care'); B.changed(); B.back(); }, f, s, field('Safety note', draft('s.care', { name: 'caution', placeholder: 'For example: do not touch' })), hints('sp-n', list.map(y => y.name)), h('button.btn', { type: 'submit' }, 'Save')); };

  /* ---- Around Our Table ---- */
  rooms.table = ctx => {
    const d = B.d, ideas = ['Roast chicken, green beans, rice', 'Spaghetti with meat sauce, salad', 'Quesadillas from leftovers, carrots', 'Salmon, potatoes, peas', 'Bean chili, cornbread, slaw', 'Homemade pizza, salad', 'Soup and sandwiches', 'Leftovers'], today = (new Date().getDay() + 6) % 7;
    return h('div.cols', h('div', h('h2.eye', 'This week’s dinners'), h('div.dinners', DAYS.map((n, i) => { const f = field(n, { value: d.dinners[i] || '', placeholder: 'Dinner', maxLength: 200, name: 'dinner-' + n.toLowerCase(), oninput: e => { d.dinners[i] = e.target.value; B.keep(); } }); f.querySelector('input').setAttribute('list', 'dn'); if (i === today) f.classList.add('tonight'); return f; })), hints('dn', [...d.recipes.map(r => r.title), ...ideas]), h('p.fine', 'Cook once, eat twice: plan tonight’s leftovers into tomorrow.')),
      h('div', fold('plate', 'Our plate rule', 'Six things on every dinner plate', h('ul.plate', PLATE.map(p => h('li', icon('check'), p))), { c: 'brown' }), h('h2.eye.gap', 'Recipe cards a child can lead'), d.recipes.length ? d.recipes.map(r => fold('r' + r.id, r.title, `${r.steps.length} step${r.steps.length === 1 ? '' : 's'}`, [h('ol.steps', r.steps.map(s => h('li', s.text, s.grownUp ? h('span.star', { role: 'img', 'aria-label': 'Needs a grown-up' }, icon('star')) : null))), h('div.row', h('button.pill', { onclick: () => B.print(h('div', h('h1', r.title), h('ol', r.steps.map(s => h('li', s.text + (s.grownUp ? ' ★ grown-up' : '')))))) }, 'Print'), h('button.pill', { onclick: () => B.remove('recipes', r, r.title) }, 'Remove'))], { one: 'rec', c: 'brown' })) : h('p.soft', 'Write a recipe a child can lead: six steps or fewer, one short line each.'),
        h('a.btn.full', { href: '#recipe', onclick: e => { if (!B.may('recipe')) { e.preventDefault(); e.stopPropagation(); } } }, 'Add a recipe card'), h('p.fine', 'A star marks a step that needs a grown-up. Adapt every recipe for your own family’s allergies and needs.'), B.footer('recipe')));
  };
  rooms.recipe = ctx => {
    const steps = ui.steps && ui.steps.length ? ui.steps : [{ text: '', grownUp: false }], keep = () => { ui.steps = steps; }, dishes = ['Chicken quesadillas', 'Fruit salad', 'Scrambled eggs', 'Homemade pizza', 'Vegetable soup'];
    const t = field('Name of the dish', draft('dish', { name: 'dish' })); t.querySelector('input').setAttribute('list', 'ds');
    return form(() => { const title = line(say('dish')); if (!title) return B.toast('Give the dish a name first.'); if (!B.use('recipe')) return; B.d.recipes.push({ id: B.id(), title, steps: steps.map(s => ({ id: B.id(), text: line(s.text, 200), grownUp: !!s.grownUp })).filter(s => s.text) }); sent('dish'); ui.steps = []; B.changed(); B.back(); }, t, hints('ds', dishes), h('h2.eye', 'Steps'),
      steps.map((s, i) => h('div.step', field('Step ' + (i + 1), { value: s.text, placeholder: 'Start with a verb: wash, tear, stir', maxLength: 200, oninput: e => { s.text = e.target.value; keep(); } }), h('div.split', tick('Needs a grown-up', s.grownUp, v => { s.grownUp = v; keep(); }), steps.length > 1 && x('step ' + (i + 1), () => { steps.splice(i, 1); keep(); ctx.redraw(); })))),
      steps.length < 12 && h('button.pill', { onclick: () => { steps.push({ text: '', grownUp: false }); keep(); ctx.redraw(); } }, 'Add a step'), h('button.btn', { type: 'submit' }, 'Save'));
  };

  /* ---- Lore book ---- */
  rooms.lorebook = ctx => {
    const d = B.d, kind = ui.kind || KINDS[0];
    return h('div.cols', h('div', h('div.v', { style: '--c:var(--b-brown)' }, h('h2.eye', 'New entry'), seg('Kind', KINDS.map(k => [k, k]), kind, v => { ui.kind = v; ctx.redraw(); }),
        form(() => { const t = text(say('lore')); if (!t || !B.use('loreEntry')) return; d.lore.unshift({ id: B.id(), date: new Date().toISOString(), kind, text: t, lines: [] }); sent('lore'); B.changed(); }, field('What happened?', draft('lore', { rows: 3, placeholder: 'Write it the way it was said.', name: 'lore', maxLength: 600 }), 'textarea'), h('button.btn', { type: 'submit' }, 'Add to our lore book')), B.footer('loreEntry')),
      fold('wish', 'Wish list', d.wishes.length ? `${d.wishes.filter(w => w.granted).length} of ${d.wishes.length} came true` : 'What does everyone wish for?', [h('ul.rows2', d.wishes.map(w => h('li', h('button.wish', { 'aria-pressed': !!w.granted, onclick: () => { w.granted = !w.granted; B.changed(); } }, icon('star'), h('span', w.granted ? h('s', w.text) : w.text, w.who && h('small', w.who))), x('this wish', () => B.remove('wishes', w, 'Wish'))))),
        form(() => { const t = line(say('wish'), 160); if (!t || !B.use('wish')) return; d.wishes.push({ id: B.id(), who: line(say('wisher'), 30), text: t, granted: false }); sent('wish'); B.changed(); }, field('Whose wish?', draft('wisher', { maxLength: 30, autocomplete: 'off', name: 'wisher' })), field('I wish…', draft('wish', { maxLength: 160, name: 'wish' })), h('button.btn', { type: 'submit' }, 'Add to the wish list')), h('p.fine', 'Tap a star when a wish comes true.'), B.footer('wish')], { c: 'gold' })),
    h('div', h('h2.eye', 'Our lore'), d.lore.length ? B.recent('older', d.lore, 'Earlier lore', e => h('article.v', { style: '--c:var(--b-brown)' }, h('div.split', h('h3.eye', `${e.kind} · ${short(e.date)}`), x('this entry', () => B.remove('lore', e, 'Entry'))), h('p.story', e.text), (e.lines || []).map(l => h('p.said', h('b', l.who || 'Someone'), l.text)), h('a.lk', { href: '#said', onclick: ev => { if (!B.may('dialogueLine')) { ev.preventDefault(); ev.stopPropagation(); return; } ui.entry = e.id; } }, 'Add what someone said')), l => h('div.pages', l)) : h('p.soft', 'Your family’s own lore: what you noticed, cooked, said and made. It starts with one line.'), B.footer('dialogueLine'),
      d.lore.length ? fold('share', 'Share our lore book', 'As plain text', B.shareRow('Our family lore book', () => ['Our family lore book', ...d.lore.flatMap(e => [`${short(e.date)} - ${e.kind}: ${e.text}`, ...(e.lines || []).map(l => `    ${l.who || 'Someone'}: ${l.text}`)])].join('\n'))) : null));
  };
  rooms.said = () => { const e = B.d.lore.find(y => y.id === ui.entry); if (!e) return h('p', 'Choose an entry in the Lore book first.'); const who = field('Name', draft('who', { maxLength: 30, autocomplete: 'off', name: 'who' })); who.querySelector('input').setAttribute('list', 'wh');
    return [h('p.story', e.text), form(() => { const t = text(say('said'), 300); if (!t) return; e.lines = e.lines || []; if (e.lines.length >= 30) return B.toast('Thirty lines is the most for one entry.'); if (!B.use('dialogueLine')) return; e.lines.push({ id: B.id(), who: line(say('who'), 30), text: t }); sent('said', 'who'); B.changed(); B.back(); }, who, hints('wh', [...B.d.children.map(c => c.name), ...B.d.lore.flatMap(y => (y.lines || []).map(l => l.who))].filter(Boolean)), field('What they said', draft('said', { rows: 2, maxLength: 300, name: 'said' }), 'textarea'), h('button.btn', { type: 'submit' }, 'Save'))]; };

  /* ---- what is kept here: a copy, the example, a clean start ---- */
  rooms.yours = ctx => {
    if (B.example) return [h('p', 'You are looking at the example family. Your own records are untouched.'), h('button.btn', { onclick: B.hideExample }, 'Back to our own passport')];
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => { try { const v = JSON.parse(await e.target.files[0].text()); if (!v || typeof v.stamps !== 'object' || !Array.isArray(v.journal) || !Array.isArray(v.lore)) throw 0; Object.assign(B.d, v); B.changed(); B.toast('Your copy is back.'); } catch (x) { B.toast('That file is not a BowerLore copy.'); } } });
    return [h('p', 'Everything you write is kept in this browser, on this device. It does not travel to your other devices, and clearing the browser’s data erases it, so save a copy now and then.'), h('div.row', h('button.pill', { onclick: () => B.saveFile('BowerLore-family.json', JSON.stringify(B.d, null, 1), 'application/json') }, 'Save a copy'), h('button.pill', { onclick: () => file.click() }, 'Bring back a copy'), file, h('button.pill', { onclick: () => { B.showExample(example()); B.toast('This is a made-up family. Nothing you change here is saved.'); } }, 'Show a filled-in example family')),
      !ui.sure && h('button.lk.warn', { onclick: () => { ui.sure = 1; ctx.redraw(); } }, 'Erase everything we have written'),
      ui.sure ? h('div.v', { style: '--c:var(--b-red)' }, h('p', h('b', 'Erase everything? '), 'All stamps, journals, recipes, lore and the family clock picture in this browser will be removed. This cannot be undone.'), h('div.row', h('button.btn.red', { onclick: () => { ui.sure = 0; B.erase(); B.toast('Everything is erased.'); } }, 'Erase everything'), h('button.pill', { onclick: () => { ui.sure = 0; ctx.redraw(); } }, 'Cancel'))) : null];
  };

  /* ---- the app's made-up family, a few weeks in ---- */
  function example() {
    const ago = n => { const t = new Date(); t.setDate(t.getDate() - n); return t.toISOString(); }, id = B.id, june = { id: 'june', name: 'June', gradeID: '3' }, ethan = { id: 'ethan', name: 'Ethan', gradeID: 'k' }, stamps = {};
    for (const [c, n] of [[june, 9], [ethan, 12]]) B.grade(c.gradeID).codes.slice(0, n).forEach((code, i) => { stamps[`${c.id}|${c.gradeID}|${code}`] = ago(42 - i * 3); });
    const note = (n, t) => ({ id: id(), date: ago(n), text: t });
    return { selectedGrade: '3', week: { outdoors: 'The moon, every night this week', story: 'King Sejong and the alphabet for everyone', sport: 'Swimming' }, children: [june, ethan], activeChildID: 'june', stamps,
      evidence: { 'june|3|3.OA.1': [note(44, 'Laid out 5 rows of 7 beans and said "that is 5 sevens".'), note(42, 'Shared 35 strawberries into 5 bowls of 7 at breakfast.')], 'june|3|3.OA.2': [note(39, 'Split 56 stickers between 8 cousins without help.')] },
      journal: [[0, "Clear and cool, a light wind", "Half moon rising before dark", "Our tomato plant has two green tomatoes now. One leaf has a hole in it.", "A cardinal sat on the fence and sang the same three notes over and over."],
      [1, "Cloudy, rain after lunch", "The moon is not out tonight", "Raindrops sat on the tomato leaves like beads.", "Ants carried crumbs in a line along the step."],
      [2, "Sunny and warm", "Thin crescent moon, very low", "The first tomato flower dropped off and a tiny green ball is there instead.", "A bee went in and out of the same flower four times."],
      [3, "Windy, leaves blowing", "Could not find the moon", "The tomato plant leaned over, so we tied it to a stick.", "Two doves on the wire, sitting close together."],
      [5, "Hot and still", "Sun very high at noon, short shadows", "Measured the tomato plant: 31 centimetres.", "A small lizard did push-ups on the wall."]].map(([n, weather, sky, plant, animal]) => ({ id: id(), date: ago(n), weather, sky, plant, animal })),
      species: [["Blue Jay", "Cyanocitta cristata", "", [12, 4]],
      ["Dandelion", "Taraxacum officinale", "Look, do not taste", [20]],
      ["Honey Bee", "Apis mellifera", "Can sting: watch, do not touch", [9, 2]],
      ["Monarch", "Danaus plexippus", "", [15]],
      ["Mourning Dove", "Zenaida macroura", "", [8, 3]],
      ["Northern Cardinal", "Cardinalis cardinalis", "", [30, 11, 0]]].map(([name, scientific, caution, seen]) => ({ id: id(), name, scientific, caution, seen: seen.map(ago) })),
      dinners: ["Baked chicken legs, string beans, rice, yogurt sauce. Peaches after.",
      "Chicken quesadillas from last night's chicken, carrot sticks. Orange slices.",
      "Spaghetti with meat sauce, green salad, cheese. Apple slices.",
      "Bean soup, buttered bread, cabbage. Pears.",
      "Homemade pizza night: everyone tops their own. Fruit smoothies.",
      "Fish, macaroni and cheese, collard greens. Berries.",
      "Leftover buffet, child's choice. Frozen fruit and milk lollipops."],
      recipes: [["Chicken quesadillas", [["Wash your hands."], ["Tear the cooked chicken into small pieces."], ["Sprinkle cheese on half of each tortilla."], ["Add the chicken and fold the tortilla over."], ["Cook in the pan until golden on both sides.", 1], ["Cut into triangles and carry to the table.", 1]]],
      ["Frozen fruit and milk lollipops", [["Mash the fruit with a fork."], ["Stir in the milk."], ["Pour into the moulds and add the sticks."], ["Freeze until tomorrow."]]]].map(([title, steps]) => ({ id: id(), title, steps: steps.map(([text, g]) => ({ id: id(), text, grownUp: !!g })) })),
      lore: [[0, "Noticed", "The cardinal sings the same three notes.", [["June", "He is saying his own name. Car-di-nal."], ["Ethan", "No, he is saying come-here-now."], ["Mum", "We wrote both down and will listen again tomorrow."]]],
      [2, "Said", "At dinner we asked where the other half of the moon goes.", [["Ethan", "Somebody eats it."], ["June", "It is still there, the sun just is not shining on that side."], ["Dad", "We tried it with a torch and an orange. June was right."]]],
      [4, "Cooked", "First pizza night where everyone made their own.", [["Ethan", "Mine was all cheese and it was the best one."]]],
      [9, "Made", "A stick and string support for the tomato plant. It held through the windy day.", []],
      [15, "Noticed", "A monarch landed on the fence for a whole minute. We counted.", []]].map(([n, kind, text, lines]) => ({ id: id(), date: ago(n), kind, text, lines: lines.map(([who, t]) => ({ id: id(), who, text: t })) })),
      wishes: [["June", "A magnifying glass that fits in a pocket", 1],
      ["Ethan", "To see a real owl"],
      ["June", "Grow strawberries next"],
      ["Mum", "One whole dinner where nobody spills anything"]].map(([who, text, granted]) => ({ id: id(), who, text, granted: !!granted })) };
  }
})();
