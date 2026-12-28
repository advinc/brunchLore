/* Ask BoneLore: a question in plain words, answered from the notes BoneLore already holds. The same search as the
   iPhone app's Ask page (AskLore.swift). It runs on this device; questions are not saved or sent. */
(function () {
  'use strict';
  const page = document.getElementById('askOut'), box = document.getElementById('askQ'); if (!page || !box) return;
  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (k === 'class') el.className = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v != null) el.setAttribute(k, v); }
    kids.flat().forEach((k) => { if (k != null && k !== false && k !== '') el.append(k); });
    return el;
  };

  /* ---------- the notes ---------- */
  function sentences(t) { return window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(t)].map((s) => s.segment) : [t]; }
  // Cuts a long text into passages at the ends of sentences, so an answer shows the part that matters.
  function passages(n) {
    const parts = []; let part = '';
    sentences(n.text.replace(/(^|[^.])\.\.(?!\.)/g, '$1.')).forEach((s) => { if (part && part.length + s.length > 650) { parts.push(part); part = ''; } part += s; });
    parts.push(part);
    return parts.map((p) => p.trim()).filter(Boolean).map((text) => ({ title: n.title, text, source: n.source, link: n.link }));
  }
  function notes() {
    const W = window.BL_WONDERS || {}, C = window.ML_CONTENT || {}, T = window.ML_TOPICS || {}, out = [];
    const add = (title, text, source, link) => { if (title && text) out.push({ title: String(title), text: String(text), source: source || '', link: link || '' }); };
    (W.PHENOMENA || []).forEach((p) => { const l = (p.links || [])[0] || []; add(p.name, [p.text, p.look].filter(Boolean).join(' '), l[0] || "BoneLore's Wonders", l[1]); });
    (W.EQUATIONS || []).forEach((e) => add(e.name, e.why + ' From: ' + e.who, "BoneLore's Wonders"));
    (W.PEOPLE || []).forEach((p) => { const l = (p.links || [])[0] || []; add(p.name + ', ' + p.years, p.did + ' ' + p.place + '.', l[0], l[1]); });
    (W.TIMELINE || []).forEach((t) => add('Math history, ' + t[0], t[1], 'Read more', t[2]));
    (C.SUBJECTS || []).forEach((s) => add('Subject: ' + s.name, s.blurb, 'Khan Academy', s.ka));
    (C.CALCULATORS || []).forEach((c) => (c.sections || []).forEach((s) => add(c.name + ' calculator: ' + s[0], [].concat(s[1]).flat().join(' '), "BoneLore's calculator guide")));
    Object.values(T).forEach((t) => (t.sections || []).slice(0, 1).forEach((s) => add('Where to learn ' + t.name, 'Free textbook section ' + s.n + ', ' + s.t + '.', 'OpenStax', 'https://openstax.org/books/' + s.book + '/pages/' + s.u)));
    return out.flatMap(passages);
  }

  /* ---------- the search: words that few notes use count the most, and a word in the title counts extra ---------- */
  const SMALL = new Set(('a about after come came often today all also am an and any are as at be because been before best but by can could did do doe does each for from get give ' +
    'go goe had ha have he her here him hi how i if in into is it its just know let like look made make many may me mean more most much my need of on or our out please say she should so some tell than that the their them then there these they thi those to up us ' +
    'use wa want was we were what when where which who why will with would you your explain happen thing kind').split(' '));
  function root(word) { // plain words without endings, so "butterflies" finds "butterfly"
    let w = word; const ends = (...x) => x.some((e) => w.endsWith(e));
    if (w.length > 4 && ends('ies')) return w.slice(0, -3) + 'y';
    if (w.length > 4 && ends('ves')) return w.slice(0, -3) + 'f';
    if (w.length > 4 && ends('ches', 'shes', 'sses', 'xes')) return w.slice(0, -2);
    if (w.length > 2 && ends('s') && !ends('ss')) w = w.slice(0, -1);
    const full = w.length;
    if (w.length > 5 && ends('ing')) w = w.slice(0, -3); else if (w.length > 4 && ends('ed')) w = w.slice(0, -2);
    if (w.length === 3 && full > 3 && /^[^aeiou][aeiou][^aeiouwxy]$/.test(w)) return w + 'e'; // "caring" is "care", not "car"
    return w.length > 4 && ends('e') ? w.slice(0, -1) : w;
  }
  const words = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['\u2019]s?(?![\p{L}\p{N}_])/gu, '')
    .split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(root).filter((w) => !SMALL.has(w) && (w.length > 1 || /\p{N}/u.test(w)));
  let entries = null, rarity, usual;
  function ready() {
    if (entries) return;
    entries = notes().map((note, at) => {
      const title = words(note.title), all = title.concat(words(note.text)), counts = new Map();
      all.forEach((w) => counts.set(w, (counts.get(w) || 0) + 1));
      return { note, at, title: new Set(title), counts, length: all.length };
    });
    usual = Math.max(1, entries.reduce((n, e) => n + e.length, 0) / Math.max(1, entries.length));
    const seen = new Map(); entries.forEach((e) => e.counts.forEach((_, w) => seen.set(w, (seen.get(w) || 0) + 1)));
    rarity = new Map([...seen].map(([w, n]) => [w, Math.log(1 + entries.length / n)]));
  }
  // `share` is how much of the question a note has to match. `floor` is how close to the best note the others must score.
  function find(question, most = 4, share = 0.4, floor = 0.45) {
    ready(); const asked = new Set(words(question)); if (!asked.size) return [];
    let whole = 0; asked.forEach((w) => { whole += rarity.get(w) || Math.log(1 + entries.length); }); // a word in none of the notes counts as a rare one
    const scored = entries.map((e) => {
      let score = 0, matched = 0;
      asked.forEach((w) => {
        const n = e.counts.get(w), rare = rarity.get(w); if (!n) return;
        matched += rare; score += rare * n * 2.2 / (n + 0.3 + 0.9 * e.length / usual); if (e.title.has(w)) score += rare * 1.5;
      });
      return { e, score, fits: matched > 0 && matched >= whole * share };
    }).filter((x) => x.fits).sort((a, b) => b.score - a.score);
    if (!scored.length) return [];
    const found = scored.slice(0, most).filter((x) => x.score >= scored[0].score * floor).map((x) => x.e);
    // Pieces cut from one text read in their own order.
    return [...new Set(found.map((e) => e.note.title))].flatMap((t) => found.filter((e) => e.note.title === t).sort((a, b) => a.at - b.at)).map((e) => e.note);
  }

  /* ---------- the page ---------- */
  const EXAMPLES = ['What is the golden ratio?', 'Who was Euclid?', 'How do I graph on a TI-84?'];
  const HEALTH = new Set(words('poison poisonous toxic venom venomous bite bitten sting stung medicine medicinal medical dose pregnant allergy allergic rash edible symptom cure swallow'));
  const NAMED = new Set('two three four five six seven eight nine ten eleven twelve twenty thirty forty fifty hundred half twice double triple dozen'.split(' '));
  function wordProblem(t) { const w = t.split(/[^\p{L}\p{N}]+/u).filter(Boolean); return w.length >= 7 && w.filter((x) => /^\p{N}+$/u.test(x) || NAMED.has(x)).length >= 2; }
  const card = (n) => h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, n.title), h('p', {}, n.text),
    n.link ? h('p', { class: 'small' }, h('a', { href: n.link, target: '_blank', rel: 'noopener noreferrer' }, n.source || 'Read more')) : n.source && h('p', { class: 'small muted' }, 'Source: ' + n.source));
  const line = (t) => h('p', {}, h('b', {}, t));
  function ideas() {
    page.replaceChildren(h('h2', {}, 'Try one'), h('div', { class: 'chips' }, EXAMPLES.map((q) => h('button', { class: 'chip', type: 'button', onclick: () => { box.value = q; ask(); } }, q))));
  }
  function ask() {
    const q = box.value.trim(); if (!q) { box.focus(); return; }
    const plain = q.toLowerCase().replace(/\u2019/g, "'"), title = h('h2', { tabindex: '-1' }, q);
    page.replaceChildren(title);
    title.focus({ preventScroll: true });
    if (['kill myself', 'suicid', 'hurt myself', 'want to die', 'end my life'].some((x) => plain.includes(x))) {
      page.append(line('You matter, and you do not have to handle this alone. In the United States, call or text 988 any time. In danger right now, call 911. Tell a person you trust today.'));
      return;
    }
    const found = find(q);
    let tip = '';
    if (words(q).some((w) => HEALTH.has(w))) tip = 'These notes are for learning, not medical advice. In the United States, Poison Control is free at 1-800-222-1222. In an emergency, call 911.';
    else if (wordProblem(plain)) tip = 'For a word problem, write it as an equation, like 3x + 5 = 20, on the Solve page.';
    if (tip) page.append(line(tip));
    if (found.length) {
      page.append(h('h3', {}, find(q, 4, 0.6).length ? "From BoneLore's notes" : "That may not be in BoneLore's notes. These are the closest ones:"), ...found.map(card));
    } else if (!tip) page.append(line("Sorry, that is not in BoneLore's notes yet."), h('p', {}, 'Try other words, or one main word.'));
    const miss = h('button', { class: 'btn sm ghost', type: 'button', onclick: () => missed(q, found, miss) }, 'Not what you meant?');
    page.append(miss);
  }
  function missed(q, found, button) {
    const shown = new Set(found), others = find(q, 8, 0.15, 0.1).filter((n) => !shown.has(n)).slice(0, 3);
    const said = h('p', { tabindex: '-1' }, h('b', {}, others.length ? 'Sorry about that. Was it one of these?' : 'Sorry about that. There is not a closer note, but other words may find one.'));
    const mail = 'mailto:hello@brunchlore.com?subject=' + encodeURIComponent('BoneLore question') + '&body=' + encodeURIComponent('My question: ' + q + '\n\n');
    button.replaceWith(said, ...others.map(card), h('div', { class: 'row' }, h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { box.focus(); box.select(); } }, 'Ask it another way'), h('a', { class: 'btn sm ghost', href: mail }, 'Email for a solution')),
      h('p', { class: 'small muted' }, 'Still not it? Email your question to BoneLore and we will send you a solution. Your mail app opens with your question. Nothing is sent until you send it.'));
    said.focus({ preventScroll: true });
  }
  document.getElementById('askGo').addEventListener('click', ask);
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(); } });
  ideas();
  window.BoneloreAsk = { find };
})();
