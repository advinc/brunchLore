/* BoneLore app. Everything runs in this page; nothing you type is sent anywhere. */
(function () {
  'use strict';
  const E = window.BoneloreEngine, C = window.ML_CONTENT, BOOKS = window.ML_BOOKS, TOPICS = window.ML_TOPICS;
  const $ = (s, el = document) => el.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v; else if (k === 'html') el.innerHTML = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((k) => { if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k)); });
    return el;
  };
  const math = (t, display) => { const s = h('span'); try { katex.render(t, s, { throwOnError: false, displayMode: !!display }); } catch (e) { s.textContent = t; } return s; };
  const ext = (href, text) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
  const bookBySlug = Object.fromEntries(BOOKS.map((b) => [b.slug, b]));
  const osUrl = (slug, u) => `https://openstax.org/books/${slug}/pages/${u}`;
  /* where each book keeps its answers: the statistics book has solutions pages, and the biology book has review questions instead of an answer key */
  const hasKey = (slug) => slug !== 'biology-2e';
  const keyUrl = (slug, ch) => osUrl(slug, slug === 'introductory-statistics-2e' ? `${ch}-solutions` : hasKey(slug) ? `chapter-${ch}` : `${ch}-review-questions`);
  // BoneLore Plus: daily free limits, all set in BL_PLUS.LIMITS (premium.js).
  const PLUS = window.BL_PLUS;
  // Puts the BoneLore Plus card into `box` in place of a result when today's free uses of `f` are used up.
  const plusCard = (f, box) => { box.innerHTML = ''; box.append(PLUS.card(f, () => { box.innerHTML = ''; })); };
  const plusLine = (f) => (PLUS.enforce && !PLUS.active() ? h('p', { class: 'small muted noprint plusline' }, PLUS.status(f), ' · ', h('a', { href: '#', onclick: (e) => { e.preventDefault(); PLUS.open(); } }, 'BoneLore Plus')) : null);
  const keyify = (s) => s.split(/(\[[^\]]+\])/).map((p) => (/^\[.+\]$/.test(p) ? h('span', { class: 'kbd' }, p.slice(1, -1)) : p));

  /* ---------------- folding: long sections open and close ---------------- */
  // Turn a card whose first child is a heading into <details>, keeping its classes. The heading becomes the summary.
  function foldCard(card, open) {
    const head = card.firstElementChild; if (!head || !/^H[1-4]$/.test(head.tagName)) return card;
    const d = h('details', { class: card.className + ' fold' }, h('summary', {}, ...head.childNodes));
    if (open) d.open = true;
    [...card.childNodes].slice(1).forEach((n) => d.append(n));
    return d;
  }
  // Inside a container, turn every h3 and the blocks after it (until the next h3) into a collapsible sub-section.
  function sectionize(box, openFirst) {
    const kids = [...box.children]; let cur = null, first = true;
    kids.forEach((k) => {
      if (k.tagName === 'H3') { cur = h('details', { class: 'sub' }, h('summary', {}, ...k.childNodes)); if (openFirst && first) cur.open = true; first = false; k.replaceWith(cur); }
      else if (cur && k.tagName !== 'SUMMARY') cur.append(k);
    });
    return box;
  }
  document.querySelectorAll('.foldall button').forEach((b) => b.addEventListener('click', () => document.querySelectorAll(`${b.dataset.fold} details`).forEach((d) => { d.open = b.dataset.open === '1'; })));
  // Tabs inside a page
  document.querySelectorAll('.seg').forEach((seg) => seg.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-t]'); if (!b) return; showSeg(seg, b.dataset.t);
  }));
  function showSeg(seg, id) {
    seg.querySelectorAll('button[data-t]').forEach((x) => { x.classList.toggle('on', x.dataset.t === id); x.setAttribute('aria-selected', x.dataset.t === id); document.getElementById(x.dataset.t).classList.toggle('on', x.dataset.t === id); });
  }

  // One page: opening a section closes the others beside it, and each view's title closes it again.
  document.addEventListener('toggle', (e) => {
    const d = e.target; if (!d.open || !d.matches('details') || d.closest('#practiceSplit') && window.innerWidth > 759 || /print-/.test(document.body.className)) return;
    setTimeout(() => d.querySelectorAll('canvas.plot').forEach((cv) => cv.redraw && cv.clientWidth && cv.redraw()), 0); // a graph drawn while closed gets its real size
    [...d.parentElement.children].forEach((x) => { if (x !== d && x.tagName === 'DETAILS') x.open = false; });
    if (d.parentElement.closest('.hmain,.view') && d.classList.contains('fold')) { const v = d.closest('.view'); v.querySelectorAll('details.fold[open]').forEach((x) => { if (x !== d && !x.contains(d) && !d.contains(x) && !x.closest('#practiceSplit')) x.open = false; }); }
  }, true);
  // Compact only: Classic keeps the app's plain titles.
  if ($('#hub')) document.querySelectorAll('.view:not(#v-solve)>h1').forEach((t) => { const v = t.parentNode.id.slice(2), k = document.querySelector(`#hub a[data-v="${v}"] span`); t.replaceChildren(h('a', { href: '#solve', 'aria-label': `${t.textContent}. Close` }, h('span', { 'aria-hidden': 'true' }, k ? k.textContent : '☰'), t.textContent)); });
  if (!$('#hub')) $('#subjPick').open = true;
  $('#paneMy').open = true; if (window.innerWidth > 759) $('#paneEx').open = true;

  /* ---------------- routing ---------------- */
  const views = ['solve', 'practice', 'watch', 'subjects', 'calculators', 'wonders', 'game', 'research', 'more', 'crossroads', 'ask'];
  const IN_MORE = ['watch', 'subjects', 'wonders', 'research', 'ask']; // on a phone these open from the More tab
  function route() {
    let raw = location.hash.slice(1); try { raw = decodeURIComponent(raw); } catch (e) { /* a link with a bare % sign, such as #solve=15% of 80 */ }
    let [v, arg] = raw.split(/=(.*)/s);
    if (v === 'welcome') { openWelcome(); history.replaceState(null, '', '#solve'); v = 'solve'; arg = ''; }
    if (!views.includes(v)) v = 'solve';
    views.forEach((x) => { $('#v-' + x).classList.toggle('on', x === v); });
    document.querySelectorAll('#tabs a').forEach((a) => a.classList.toggle('on', a.dataset.v === v || (a.dataset.v === 'more' && IN_MORE.includes(v))));
    document.body.dataset.view = v; document.querySelectorAll('#hub a').forEach((a) => { a.hidden = a.dataset.v === v; });
    if (v === 'solve' && arg) { $('#q').value = arg; solve(true); }
    if (v === 'practice' && arg && E.GEN[arg]) { showSeg($('.seg[data-group=practice]'), 'pt-side'); $('#ptopic').value = arg; newPractice(true); }
    if (v === 'watch') showWatch(arg);
    if (v === 'subjects' && arg) { arg.split(',').forEach((id) => picked.add(id)); renderSubjects(); }
    if (v === 'wonders' && window.BoneloreWonders) window.BoneloreWonders.show(arg);
    if (v === 'game' && window.BoneloreGame) window.BoneloreGame.show(arg);
    if (v === 'crossroads' && window.BoneloreCrossroads) window.BoneloreCrossroads.show();
    
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  $('#grapher').addEventListener('toggle', () => { if ($('#grapher').open && !gDrawn) { gDrawn = true; setTimeout(drawGraph, 30); } });

  const whenIdle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 300));

  /* ---------------- solve ---------------- */
  const KEYS = ['x', 'y', '^', '√', '/', '(', ')', '=', '<', '>', 'π', '%', ','];
  const KEYINS = { '√': 'sqrt(', 'π': 'pi' };
  KEYS.forEach((k) => $('#keys').append(h('button', { type: 'button', onclick: () => insert($('#q'), KEYINS[k] || k) }, k)));
  function insert(el, t) { const a = el.selectionStart, b = el.selectionEnd; el.value = el.value.slice(0, a) + t + el.value.slice(b); el.focus(); el.selectionStart = el.selectionEnd = a + t.length; }
  const EXAMPLES = ['2(x - 3) = 4x + 10', 'x^2 - 5x + 6 = 0', '2x + 3y = 7, x - y = 1', '3 + 4*(2 - 5)^2', 'derivative of x^2*sin(x)', 'integral of 3x^2 + 2x dx', '15% of 80', '-3x + 4 < 10', '2^(x+1) = 16'];
  EXAMPLES.forEach((x) => $('#examples').append(h('button', { class: 'chip', type: 'button', onclick: () => { $('#q').value = x; solve(); } }, h('code', {}, x))));
  $('#go').addEventListener('click', () => solve());
  $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); solve(); } });

  function topicLinks(topicKey) {
    const t = TOPICS[topicKey];
    if (!t) return null;
    const ul = h('ul', { class: 'links' });
    t.sections.forEach((s) => {
      const b = bookBySlug[s.book];
      ul.append(h('li', {}, ext(osUrl(s.book, s.u), `${b.short}, ${s.n} ${s.t}`), h('div', { class: 'd' }, 'Worked examples, then exercises like yours. ', ext(keyUrl(s.book, s.ch), `${hasKey(s.book) ? 'Answer key' : 'Review questions'}, chapter ${s.ch}`), '.')));
    });
    return h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, `In the free textbooks: ${t.name}`), ul,
      h('p', { class: 'small muted' }, `OpenStax books are free from Rice University.${t.sections.every((s) => hasKey(s.book)) ? ' Answer keys sit at the back of each book.' : ''}`));
  }
  function videoLinks(topicKey, subjectHint) {
    const name = (TOPICS[topicKey] && TOPICS[topicKey].name) || topicKey;
    const ch = topicKey.startsWith('deriv') || topicKey.includes('integr') || topicKey === 'chain-rule' ? ['leonard', 'oct', 'b3'] : ['khan', 'oct', 'pjmt'];
    const ul = h('ul', { class: 'links' });
    ch.forEach((c) => ul.append(h('li', {}, ext(C.YT(C.CHANNELS[c].handle, name), `${C.CHANNELS[c].name}: ${name}`))));
    ul.append(h('li', {}, ext(`https://www.khanacademy.org/search?page_search_query=${encodeURIComponent(name)}`, `Khan Academy lessons: ${name}`)));
    ul.append(h('li', {}, h('a', { href: `#watch=${(C.SUBJECTS.find((s) => s.topics.includes(topicKey)) || C.SUBJECTS[1]).id}` }, 'Keep watching: a feed of lessons on this subject')));
    return h('div', { class: 'card noprint' }, h('h3', { style: 'margin-top:0' }, 'Watch it explained'), ul, h('p', { class: 'small muted' }, 'These open YouTube or Khan Academy in a new tab. Nothing from those sites loads inside BoneLore.'));
  }

  function renderSteps(list, steps, oneByOne) {
    list.innerHTML = '';
    steps.forEach((s, i) => {
      if (oneByOne === 'tap') { // each step sits behind its own link until tapped
        const body = h('div', { class: 'stepbody' }, h('div', { class: 'm' }, math(s.tex, true)), s.note ? h('div', { class: 'n' }, ...noteParts(s.note)) : null);
        list.append(h('li', {}, h('details', { class: 'step' }, h('summary', {}, h('span', { class: 't' }, s.title), h('span', { class: 'open-hint' }, 'Show step')), body)));
        return;
      }
      const li = h('li', { class: oneByOne && i > 0 ? 'hidden' : '' }, h('div', { class: 't' }, s.title), h('div', { class: 'm' }, math(s.tex, true)));
      if (s.note) li.append(h('div', { class: 'n' }, ...noteParts(s.note)));
      list.append(li);
    });
  }
  function noteParts(n) { // allow \( ... \) inline math in notes
    // A note that is only math without the \( \) wrapper (like {5}^{2} = 25) is drawn as math, never shown as code.
    if (!n.includes('\\(') && /\\[a-z]+|\^\{|_\{/.test(n) && !/[a-z]{3,} [a-z]{3,}/i.test(n.replace(/\\[a-z]+/g, ''))) return [math(n)];
    return n.split(/\\\((.*?)\\\)/).map((p, i) => (i % 2 ? math(p) : p));
  }

  // `free` is for problems opened from a link, a widget or the problem of the day: those are never counted.
  // Spoken math: "x squared minus five x plus six equals zero" becomes x^2 - 5x + 6 = 0. Typed math passes through unchanged.
  const NUMS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
  function heard(t) {
    if (!/\b(squared|cubed|plus|minus|times|equals?|divided by|over|to the power of|square root of|percent of|greater than|less than)\b/i.test(t)) return t;
    return t.toLowerCase().replace(/[.?!]+$/, '').replace(new RegExp(`\\b(${NUMS.join('|')})\\b`, 'g'), (w) => NUMS.indexOf(w))
      .replace(/\bsquare root of (\w+)/g, 'sqrt($1)').replace(/ ?\bsquared\b/g, '^2').replace(/ ?\bcubed\b/g, '^3').replace(/ ?\bto the power of /g, '^')
      .replace(/\bis (?=greater|less|equal)/g, '').replace(/\bgreater than or equal to\b/g, '>=').replace(/\bless than or equal to\b/g, '<=').replace(/\bgreater than\b/g, '>').replace(/\bless than\b/g, '<')
      .replace(/\bequals?( to)?\b/g, '=').replace(/\bplus\b/g, '+').replace(/\bminus\b/g, '-').replace(/\btimes\b/g, '*').replace(/\b(divided by|over)\b/g, '/').replace(/ ?\bpercent of\b/g, '% of')
      .replace(/(\d) (?=[xyz]\b)/g, '$1').replace(/\s+/g, ' ').trim();
  }
  let countedQ = '';
  function solve(free) {
    const q = heard($('#q').value.trim()); $('#q').value = q;
    const out = $('#out'); out.innerHTML = '';
    if (!q) return;
    let r;
    try { r = E.solve(q); } catch (e) {
      out.append(h('div', { class: 'card' }, h('p', { class: 'err' }, 'BoneLore couldn\'t read that problem.'), h('p', { class: 'muted' }, cleanErr(e.message)), h('p', { class: 'small muted' }, 'Tip: use * for times (2*x or 2x), ^ for powers, and sqrt() for square roots. Check that every ( has a ).')));
      return;
    }
    if (free !== true && !PLUS.use('solve', q)) { plusCard('solve', out); return; }
    saveRecent(q);
    if (free !== true || q !== countedQ) { countedQ = q; BLgc.earn('first_solve'); if (BLgc.count('solves') >= 25) BLgc.earn('solves_25'); } // the #solve= address opening the same problem again is not a second solve
    const one = $('#onebyone').checked;
    out.append(h('div', { class: 'printhead' }, h('div', { class: 'small muted' }, 'BoneLore · brunchlore.com/bonelore'), h('h2', {}, 'Problem'), h('div', { class: 'v' }, h('code', {}, q))));
    if (r.answer) out.append(h('div', { class: 'card answer' }, h('div', { class: 'k' }, 'Answer'), h('div', { class: 'v' }, math(r.answer, true)),
      h('div', { class: 'row noprint', style: 'margin-top:8px' }, h('button', { class: 'btn sm ghost', onclick: () => printNow('solve') }, '🖨️ Print solution'))));
    if (r.note) out.append(h('div', { class: 'card' }, h('p', { style: 'margin:0' }, r.note)));
    const list = h('ol', { class: 'steps' });
    renderSteps(list, r.steps, one ? 'tap' : false);
    const card = h('div', { class: 'card stepscard' }, h('h3', { style: 'margin-top:0' }, 'Step by step'), list);
    if (one && r.steps.length > 1) {
      card.append(h('div', { class: 'row noprint', style: 'margin-top:8px' },
        h('button', { class: 'btn sm', onclick: () => { const nx = [...list.querySelectorAll('details')].find((d) => !d.open); if (nx) nx.open = true; } }, 'Next step'),
        h('button', { class: 'btn sm ghost', onclick: () => list.querySelectorAll('details').forEach((d) => { d.open = true; }) }, 'Show all')));
    }
    out.append(foldCard(card, true));
    const pc = proofCard(q, r); if (pc) out.append(foldCard(pc, true));
    out.append(foldCard(reportCard(q, r), false));
    // Graph for one-variable equations
    const plot = plotFor(r, q);
    if (plot) out.append(foldCard(h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'See it on a graph'), plot.canvas, h('p', { class: 'small muted' }, plot.caption, ' ', h('a', { href: '#calculators' }, 'How to do this on your graphing calculator'), '.')), true));
    // Practice & similar
    const sims = E.similar(r, 3);
    if (sims.length || (r.similar && r.similar.gen)) {
      const c = h('div', { class: 'card noprint' }, h('h3', { style: 'margin-top:0' }, 'Similar problems'));
      const chips = h('div', { class: 'chips' });
      sims.forEach((p) => chips.append(h('button', { class: 'chip', onclick: () => { $('#q').value = p; solve(); window.scrollTo(0, 0); } }, h('code', {}, p))));
      c.append(chips);
      if (r.similar && E.GEN[r.similar.gen]) c.append(h('p', {}, h('a', { class: 'btn sm', href: `#practice=${r.similar.gen}` }, '🧩 Practice one side by side')));
      out.append(foldCard(c, true));
    }
    const tl = topicLinks(r.topic); if (tl) out.append(foldCard(tl, false));
    out.append(foldCard(videoLinks(r.topic), false));
    const pl = plusLine('solve'); if (pl) out.append(pl);
    if (plot) plot.draw();
  }
  function reportCard(q, r) {
    const body = `Problem: ${q}\nBoneLore's answer: ${r.answerText || r.answer || '(none)'}\n\nWhat looks wrong:\n`;
    const mail = `mailto:hello@brunchlore.com?subject=${encodeURIComponent('BoneLore mistake report')}&body=${encodeURIComponent(body)}`;
    return h('div', { class: 'card noprint' }, h('h3', { style: 'margin-top:0' }, 'Spot a mistake? Tell us'),
      h('p', { class: 'small' }, 'BoneLore checks its own answers above, but it can still make mistakes. If something looks wrong, let us know and we\'ll fix it.'),
      h('p', {}, h('a', { class: 'btn sm', href: mail }, '✉️ Report a mistake')),
      h('p', { class: 'small muted' }, 'This opens your own email app with the problem filled in. Nothing is sent unless you send it.'));
  }
  function cleanErr(m) { return String(m).replace(/\(char \d+\)/, '').replace(/^Undefined symbol/, 'Unknown word or letter:'); }

  /* recent problems: kept in this browser's localStorage only */
  const RKEY = 'bonelore.recent';
  function getRecent() { try { return JSON.parse(localStorage.getItem(RKEY) || '[]'); } catch (e) { return []; } }
  function saveRecent(q) { try { const r = [q, ...getRecent().filter((x) => x !== q)].slice(0, 12); localStorage.setItem(RKEY, JSON.stringify(r)); } catch (e) { /* private mode */ } showRecent(); }
  function showRecent() {
    const r = getRecent(); $('#recentCard').hidden = !r.length; const box = $('#recent'); box.innerHTML = '';
    r.forEach((x) => box.append(h('button', { class: 'chip', onclick: () => { $('#q').value = x; solve(); window.scrollTo(0, 0); } }, h('code', {}, x))));
  }
  $('#clearRecent').addEventListener('click', (e) => { e.preventDefault(); try { localStorage.removeItem(RKEY); } catch (x) { /* ignore */ } showRecent(); });

  /* ---------------- plotting ---------------- */
  function makePlot(canvas, fns, view) {
    const ctx = canvas.getContext('2d');
    let v = Object.assign({ cx: 0, cy: 0, sx: 10 }, view); // sx = half-width in x units
    const colors = ['#D9622B', '#2A8FD0', '#2A9D8F', '#8A6A3B'];
    canvas.redraw = () => draw();
    function draw() {
      const big = window.BLA11y ? window.BLA11y.text : 1; // larger text setting
      const dpr = window.devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sy = v.sy || v.sx * H / W;
      const X = (x) => (x - (v.cx - v.sx)) / (2 * v.sx) * W, Y = (y) => H - (y - (v.cy - sy)) / (2 * sy) * H;
      const cs = getComputedStyle(document.documentElement);
      ctx.clearRect(0, 0, W, H);
      const nice = (r) => { const p = Math.pow(10, Math.floor(Math.log10(r))), m = r / p; return p * (m > 5 ? 2 : m > 2 ? 1 : 0.5); };
      const step = nice(v.sx), stepY = nice(sy);
      ctx.strokeStyle = cs.getPropertyValue('--line'); ctx.lineWidth = 1; ctx.fillStyle = cs.getPropertyValue('--muted'); ctx.font = `${11 * big}px -apple-system,sans-serif`;
      // the axis numbers are drawn after the curves, on a small card-coloured patch, so a curve never runs through them
      const ticks = [], marks = (view.points || []).map((p) => [X(p[0]), Y(p[1])]);
      for (let x = Math.ceil((v.cx - v.sx) / step) * step; x <= v.cx + v.sx; x += step) { ctx.beginPath(); ctx.moveTo(X(x), 0); ctx.lineTo(X(x), H); ctx.stroke(); if (Math.abs(x) > 1e-9) ticks.push([String(+x.toPrecision(4)), X(x) + 2, Math.min(H - 4, Math.max(12, Y(0) - 4))]); }
      for (let y = Math.ceil((v.cy - sy) / stepY) * stepY; y <= v.cy + sy; y += stepY) { ctx.beginPath(); ctx.moveTo(0, Y(y)); ctx.lineTo(W, Y(y)); ctx.stroke(); if (Math.abs(y) > 1e-9) ticks.push([String(+y.toPrecision(4)), Math.min(W - 30, Math.max(2, X(0) + 3)), Y(y) - 2]); }
      ctx.strokeStyle = cs.getPropertyValue('--ink'); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.moveTo(X(0), 0); ctx.lineTo(X(0), H); ctx.stroke();
      fns.forEach((f, i) => {
        ctx.strokeStyle = colors[i % colors.length]; ctx.lineWidth = 2.4; ctx.setLineDash(i && window.BLA11y && window.BLA11y.dashes ? [[9, 5], [2, 5], [12, 4, 2, 4]][(i - 1) % 3] : []); ctx.beginPath();
        let pen = false, last = null;
        for (let px = 0; px <= W; px += 1) {
          const x = v.cx - v.sx + px / W * 2 * v.sx; let y; try { y = f.fn(x); } catch (e) { y = NaN; }
          if (!isFinite(y) || (last !== null && Math.abs(Y(y) - last) > H)) { pen = false; last = null; continue; }
          if (pen) ctx.lineTo(px, Y(y)); else { ctx.moveTo(px, Y(y)); pen = true; }
          last = Y(y);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.font = `${11 * big}px -apple-system,sans-serif`;
      ticks.forEach(([s, tx, ty]) => {
        const tw = ctx.measureText(s).width;
        // a number right next to a marked point is left out, so the dot and its label stay readable
        if (marks.some(([mx, my]) => mx > tx - 10 && mx < tx + tw + 10 && my > ty - 18 && my < ty + 8)) return;
        ctx.fillStyle = cs.getPropertyValue('--card') || '#fff'; ctx.fillRect(tx - 2, ty - 10 * big, tw + 4, 13 * big);
        ctx.fillStyle = cs.getPropertyValue('--muted'); ctx.fillText(s, tx, ty);
      });
      const pts = view.points || [];
      pts.forEach((p) => { ctx.fillStyle = colors[1]; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 5, 0, 7); ctx.fill(); ctx.fillStyle = cs.getPropertyValue('--ink'); ctx.font = `bold ${12 * big}px -apple-system,sans-serif`; const left = pts.some((q) => q[0] > p[0] && X(q[0]) - X(p[0]) < 90 && Math.abs(Y(q[1]) - Y(p[1])) < 20); const label = `(${+p[0].toPrecision(4)}, ${+p[1].toPrecision(4)})`, tw = ctx.measureText(label).width;
        // on the x-axis the numbers sit above the line, so the label goes below it, on a card-coloured patch
        const below = Math.abs(Y(p[1]) - Y(0)) < 16, lx = left ? X(p[0]) - 7 - tw : X(p[0]) + 7, ly = below ? Y(p[1]) + 19 : Y(p[1]) - 7;
        ctx.fillStyle = cs.getPropertyValue('--card') || '#fff'; ctx.fillRect(lx - 3, ly - 12 * big, tw + 6, 16 * big);
        ctx.fillStyle = cs.getPropertyValue('--ink'); ctx.fillText(label, lx, ly); });
    }
    // pan & zoom
    let drag = null; const pts = new Map();
    canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = { x: e.clientX, y: e.clientY, cx: v.cx, cy: v.cy, sx: v.sx, d: pts.size === 2 ? dist() : 0 }; });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || !pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      const W = canvas.clientWidth;
      if (pts.size === 2 && drag.d) { const k = drag.d / dist() * drag.sx / v.sx; v.sx *= k; if (v.sy) v.sy *= k; }
      else { v.cx = drag.cx - (e.clientX - drag.x) / W * 2 * v.sx; v.cy = drag.cy + (e.clientY - drag.y) / canvas.clientHeight * 2 * (v.sy || v.sx * canvas.clientHeight / W); }
      draw();
    });
    const up = (e) => { pts.delete(e.pointerId); drag = pts.size ? drag : null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    const zoom = (k) => { v.sx *= k; if (v.sy) v.sy *= k; draw(); };
    // A trackpad pinch arrives as Ctrl + wheel. A plain two-finger scroll is left alone so it keeps scrolling the page.
    canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.01)); }, { passive: false });
    const home = Object.assign({}, v);
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Graph. Arrow keys move it, plus and minus zoom, 0 starts over.');
    canvas.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const sy = v.sy || v.sx * canvas.clientHeight / canvas.clientWidth, dx = { ArrowLeft: -1, ArrowRight: 1 }[e.key], dy = { ArrowDown: -1, ArrowUp: 1 }[e.key];
      if (dx) { v.cx += dx * v.sx / 5; draw(); } else if (dy) { v.cy += dy * sy / 5; draw(); }
      else if (e.key === '+' || e.key === '=') zoom(0.8); else if (e.key === '-') zoom(1.25);
      else if (e.key === '0') { v = Object.assign({}, home); draw(); } else return;
      e.preventDefault();
    });
    function dist() { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; }
    window.addEventListener('resize', draw);
    if (window.BLA11y) window.BLA11y.plot(canvas, v, fns, view.points || [], draw); // keyboard moves and a description (a11y.js)
    return { draw };
  }
  function fnOf(expr, v = 'x') { return (x) => E.evalReal(expr, { [v]: x }); }
  const math_ = window.math;
  function plotFor(r, q) {
    try {
      const s = r.src || E.normalize(q).replace(/^(solve|simplify|expand|factor)\s*:?\s*/i, '');
      let fns = [], cap = '', points = [];
      const roots = r.check && r.check.type === 'roots' ? r.check.roots : [];
      if (['linear', 'quadratic', 'polynomial', 'exponential', 'numeric', 'rational', 'inequality'].includes(r.kind)) {
        const m = s.match(/^(.*?)(<=|>=|=|<|>)(.*)$/); if (!m) return null;
        const v = (r.check && r.check.v) || 'x';
        fns = [{ fn: fnOf(m[1], v) }, { fn: fnOf(m[3], v) }];
        points = roots.map((x) => [x, fns[0].fn(x)]);
        cap = 'Orange is the left side and blue is the right side. They cross at the answer.';
        if (v !== 'x') return null;
      } else if (r.kind === 'derivative') {
        const body = s.replace(/^(?:find\s+)?(?:the\s+)?(?:derivative|differentiate|d\/dx)\s*(?:of\s*)?/i, '');
        fns = [{ fn: fnOf(body) }, { fn: fnOf(r.answerText) }];
        cap = 'Orange is the function. Blue is its derivative: it is zero wherever orange is flat.';
      } else if (r.kind === 'system' && r.check && r.check.vars && r.check.vars.length === 2) {
        const eqs = s.split(/\s*(?:;|,(?![^(]*\))|\band\b)\s*/);
        const [xv, yv] = r.check.vars;
        fns = eqs.map((e) => { const [a, b] = e.split('='); const n = math_.parse(`(${a})-(${b})`); const sol = (x) => { const sc = {}; sc[xv] = x; sc[yv] = 0; const c0 = n.evaluate(sc); sc[yv] = 1; const c1 = n.evaluate(sc) - c0; return -c0 / c1; }; return { fn: sol }; });
        points = [r.check.values];
        cap = 'Each equation is a line. The answer is where they cross.';
      } else return null;
      const canvas = h('canvas', { class: 'plot', role: 'img', 'aria-label': 'Graph' });
      const xs = points.map((p) => p[0]).filter(isFinite);
      const cx = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0;
      const sx = xs.length ? Math.max(5, (Math.max(...xs) - Math.min(...xs)) * 0.8 + 3) : 8;
      // fit the y range to the curves in view
      const ys = [];
      // sample the middle of the view, so steep far ends don't squash the turning point
      fns.forEach((f) => { for (let i = 0; i <= 60; i++) { const y = f.fn(cx - 0.6 * sx + i / 50 * sx); if (isFinite(y)) ys.push(y); } });
      points.forEach((pt) => ys.push(pt[1])); ys.push(0);
      ys.sort((a, b) => a - b);
      const lo = ys[Math.floor(ys.length * 0.05)], hi = ys[Math.ceil(ys.length * 0.95) - 1];
      const cy = (lo + hi) / 2, sy = Math.max(1, (hi - lo) * 0.6);
      const p = makePlot(canvas, fns, { cx, cy, sx, sy, points });
      return { canvas, caption: cap, draw: p.draw };
    } catch (e) { return null; }
  }
  let gDrawn = false;
  // Says what is wrong instead of drawing an empty graph.
  function graphProblem(parts) {
    if (!parts.length) return 'Type something to graph, such as x^2 - 4.';
    for (const p of parts) {
      if (/^x\s*=\s*[^xy=]+$/i.test(p)) return `${p} is a vertical line, and this grapher draws only y in terms of x.`;
      if (/[=<>≤≥]/.test(p)) return `Couldn't graph ${p}. Type y in terms of x, such as y = 2x + 1.`;
      let f; try { f = fnOf(E.normalize(p)); f(1); } catch (e) { return `Couldn't graph ${p}. Use x as the variable, such as 2x + 1.`; }
      let any = false;
      for (let i = -400; i <= 400 && !any; i++) { try { any = Number.isFinite(f(i / 8 + 0.013)) || Number.isFinite(f(i / 8)) || Number.isFinite(f(i * 25)); } catch (e) { /* not defined here */ } }
      if (!any) return `Couldn't find any points to graph for ${p}.`;
    }
    return '';
  }
  function drawGraph() {
    const parts = $('#gExpr').value.split(';').map((x) => x.trim()).filter(Boolean).map((x) => x.replace(/^(?:y|[a-z]\s*\(\s*x\s*\))\s*=\s*/i, ''));
    const problem = graphProblem(parts); if (problem) return alertMsg($('#gExpr'), problem);
    try { const fns = parts.map((x) => ({ fn: fnOf(E.normalize(x)) })); const c = $('#gCanvas'); const fresh = c.cloneNode(); c.replaceWith(fresh); makePlot(fresh, fns, { sx: 10 }).draw(); }
    catch (e) { alertMsg($('#gExpr'), 'Couldn\'t graph that. Use x as the variable.'); }
  }
  function alertMsg(el, m) { el.setCustomValidity(m); el.reportValidity(); setTimeout(() => el.setCustomValidity(''), 2500); }
  $('#gGo').addEventListener('click', drawGraph);
  $('#gExpr').addEventListener('keydown', (e) => { if (e.key === 'Enter') drawGraph(); });

  /* ---------------- practice ---------------- */
  const GEN_NAMES = { linear: 'Linear equations', inequality: 'Linear inequalities', system: 'Systems of equations', quadratic: 'Quadratic equations', cubic: 'Polynomial equations', expand: 'Multiplying polynomials', factor: 'Factoring', exponential: 'Exponential equations', arithmetic: 'Order of operations', evaluate: 'Evaluating expressions', percent: 'Percents', derivative: 'Derivatives', integral: 'Integrals' };
  Object.entries(GEN_NAMES).forEach(([k, n]) => $('#ptopic').append(h('option', { value: k }, n)));
  let ex = null, mine = null, hintAt = 0;
  // `counted` is true when a person asks for a new problem; the first one on launch is free.
  function newPractice(counted) {
    const g = $('#ptopic').value;
    const gate = $('#plusPractice'); if (gate) gate.remove();
    if (counted === true && !PLUS.use('practice')) {
      const box = h('div', { id: 'plusPractice' }); plusCard('practice', box);
      $('#exProb').closest('.card').before(box); box.scrollIntoView({ behavior: 'smooth', block: 'center' }); return;
    }
    const fresh = () => { for (let i = 0; i < 20; i++) { try { const p = E.GEN[g](); return { p, r: E.solve(p) }; } catch (e) { /* retry */ } } return null; };
    ex = fresh(); mine = fresh(); hintAt = 1;
    if (!ex || !mine) return;
    $('#exProb').innerHTML = ''; $('#exProb').append(math(ex.r.steps[0].tex, true));
    renderSteps($('#exSteps'), ex.r.steps.slice(1), true);
    if (ex.r.answer) $('#exSteps').append(h('li', { class: 'hidden' }, h('div', { class: 't' }, 'Answer'), h('div', { class: 'm' }, math(ex.r.answer, true))));
    $('#myProb').innerHTML = ''; $('#myProb').append(math(mine.r.steps[0].tex, true), h('div', { class: 'small muted' }, h('code', {}, mine.p)));
    $('#tries').innerHTML = ''; $('#mySteps').innerHTML = ''; $('#myLine').value = '';
    $('#exNext').disabled = false;
  }
  $('#ptopic').addEventListener('change', () => newPractice(true));
  $('#pnew').addEventListener('click', () => newPractice(true));
  $('#exNext').addEventListener('click', () => { const nx = $('#exSteps li.hidden'); if (nx) nx.classList.remove('hidden'); if (!$('#exSteps li.hidden')) $('#exNext').disabled = true; });
  $('#exAll').addEventListener('click', () => { document.querySelectorAll('#exSteps li.hidden').forEach((x) => x.classList.remove('hidden')); $('#exNext').disabled = true; });
  function check() {
    const line = $('#myLine').value.trim(); if (!line || !mine) return;
    const res = E.checkLine(mine.r, line);
    let shown; try { shown = math(E.tex(E.normalize(line).replace(/(<=|>=|<|>)/, '=')).replace(/=/, ({ '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge' })[(line.match(/<=|>=|<|>/) || ['='])[0]] || '='), true); } catch (e) { shown = h('code', {}, line); }
    $('#tries').append(h('li', {}, h('div', { class: 'm' }, shown), h('div', { class: res.ok ? 'ok' : 'no' }, (res.ok ? '✓ ' : '✗ ') + res.msg)));
    if (res.ok) $('#myLine').value = '';
    if (res.done) BLgc.earn('practice');
    if (res.done) $('#tries').append(h('li', {}, h('button', { class: 'btn sm', onclick: newPractice }, 'Next problem →')));
  }
  $('#myCheck').addEventListener('click', check);
  // Game Center: opening 10 different patterns or equations in Wonders, and following a link to a free research site.
  document.addEventListener('toggle', (e) => { const d = e.target; if (d && d.open && d.matches && d.matches('#wPhen > details, #wEq > details') && BLgc.collect('wonder_cards', d.querySelector('summary').textContent.trim()) >= 10) BLgc.earn('wonder_wanderer'); }, true);
  document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('#v-research a[href^="http"]'); if (a) BLgc.earn('researcher'); }, true);
  $('#myLine').addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
  $('#myHint').addEventListener('click', () => { if (!mine) return; const s = mine.r.steps[hintAt]; if (!s) return; $('#mySteps').append(h('li', {}, h('div', { class: 't' }, 'Hint: ' + s.title), s.note ? h('div', { class: 'n' }, ...noteParts(s.note)) : null)); hintAt++; });
  $('#myAnswer').addEventListener('click', () => { if (!mine || !mine.r.answer) return; $('#mySteps').append(h('li', {}, h('div', { class: 't' }, 'Answer'), h('div', { class: 'm' }, math(mine.r.answer, true)), h('div', { class: 'n' }, 'Want to see how? Choose Show solution.'))); });
  $('#mySolve').addEventListener('click', () => { if (!mine) return; $('#mySteps').innerHTML = ''; renderSteps($('#mySteps'), mine.r.steps.slice(1), false); if (mine.r.answer) $('#mySteps').append(h('li', {}, h('div', { class: 't' }, 'Answer'), h('div', { class: 'm' }, math(mine.r.answer, true)))); });

  /* ---------------- subjects ---------------- */
  const picked = new Set();
  C.SUBJECTS.forEach((s) => $('#subjGrid').append(h('button', { class: 'subj', type: 'button', 'data-id': s.id, onclick: () => { picked.has(s.id) ? picked.delete(s.id) : picked.add(s.id); renderSubjects(); } }, h('span', { class: 'e' }, s.emoji), h('span', { class: 'nm' }, s.name), h('span', { class: 'small muted' }, s.group === 'science' ? 'Science' : 'Math'))));
  function renderSubjects() {
    document.querySelectorAll('.subj').forEach((b) => b.classList.toggle('on', picked.has(b.dataset.id)));
    const out = $('#subjOut');
    const was = {}; out.querySelectorAll('details[data-subject]').forEach((d) => { was[d.dataset.subject] = d.open; }); // adding a subject keeps the others as they were
    out.innerHTML = '';
    C.SUBJECTS.filter((s) => picked.has(s.id)).forEach((s) => {
      const card = h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, `${s.emoji} ${s.name}`), h('p', { class: 'muted' }, s.blurb));
      if (s.practice && s.practice.length) {
        card.append(h('h3', {}, 'Practice side by side'));
        const chips = h('div', { class: 'chips' }); s.practice.forEach((g) => chips.append(h('a', { class: 'chip', href: `#practice=${g}` }, GEN_NAMES[g]))); card.append(chips);
      }
      if (s.tools && s.tools.length) {
        card.append(h('h3', {}, 'Formula tools (with steps)'));
        s.tools.forEach((t) => card.append(foldCard(toolCard(t), false)));
      }
      card.append(h('h3', {}, 'Videos'));
      const vl = h('ul', { class: 'links' });
      s.videos.forEach(([c, q]) => vl.append(h('li', {}, ext(C.YT(C.CHANNELS[c].handle, q), `${C.CHANNELS[c].name}: ${q}`))));
      vl.append(h('li', {}, ext(s.ka, `Khan Academy: ${s.name} course`)));
      if (s.ocw) vl.append(h('li', {}, ext(s.ocw[1], s.ocw[0]), h('div', { class: 'd' }, 'Full lecture videos, problem sets and exams with solutions.')));
      card.append(vl);
      const books = BOOKS.filter((b) => b.subjects.includes(s.id));
      const more = C.MORE_BOOKS.filter((b) => b.subjects.includes(s.id));
      if (books.length || more.length) {
        card.append(h('h3', {}, 'Free textbooks'));
        const bl = h('ul', { class: 'links' });
        books.forEach((b) => bl.append(h('li', {}, ext(`https://openstax.org/details/books/${b.slug}`, b.title), h('div', { class: 'd' }, `OpenStax, free. ${b.chapters.length} chapters with ${hasKey(b.slug) ? 'an answer key at the back' : 'review questions'}. `, h('a', { href: '#', onclick: (e) => { e.preventDefault(); openBook(b.slug); } }, 'Browse chapters')))));
        more.forEach((b) => bl.append(h('li', {}, ext(b.url, b.title), h('div', { class: 'd' }, `${b.by}. ${b.answers}.`))));
        card.append(bl);
      }
      if (s.topics.length) {
        card.append(h('h3', {}, 'Textbook sections by topic'));
        s.topics.forEach((tk) => {
          const t = TOPICS[tk]; if (!t) return;
          const d = h('details', {}, h('summary', {}, t.name));
          const ul = h('ul', { class: 'links' });
          t.sections.forEach((x) => ul.append(h('li', {}, ext(osUrl(x.book, x.u), `${bookBySlug[x.book].short} ${x.n}: ${x.t}`), ' · ', ext(keyUrl(x.book, x.ch), hasKey(x.book) ? 'answers' : 'review questions'))));
          d.append(ul); card.append(d);
        });
      }
      const d = foldCard(sectionize(card, false), was[s.id] !== false); d.dataset.subject = s.id; out.append(d);
    });
    if (!picked.size) out.append(h('p', { class: 'muted' }, 'Choose one or more subjects above.'));
    $('#subjPicked').textContent = picked.size ? `(${C.SUBJECTS.filter((s) => picked.has(s.id)).map((s) => s.name).join(', ')})` : '';
  }

  function toolCard(id) {
    const t = C.TOOLS[id] || (id === 'molarmass' ? { name: 'Molar mass from a formula', special: 'molarmass' } : id === 'punnett' ? { name: 'Punnett square', special: 'punnett' } : id === 'hardyweinberg' ? { name: 'Hardy-Weinberg', special: 'hw' } : id === 'stats' ? { name: 'Mean, median and standard deviation', special: 'stats' } : null);
    if (!t) return h('span');
    const box = h('div', { class: 'card tool' }, h('h3', { style: 'margin-top:0' }, t.name));
    const res = h('div');
    if (t.special === 'molarmass') {
      const inp = h('input', { class: 'f', value: 'Ca(OH)2', autocapitalize: 'off', spellcheck: 'false' });
      box.append(h('label', {}, 'Chemical formula'), inp, h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn sm', onclick: () => { if (!PLUS.use('tool')) return plusCard('tool', res); res.innerHTML = ''; res.append(molarMass(inp.value)); } }, 'Show steps')), res);
      return box;
    }
    if (t.special === 'punnett') {
      const a = h('input', { class: 'f', value: 'Aa' }), b = h('input', { class: 'f', value: 'Aa' });
      box.append(h('div', { class: 'vars' }, h('div', {}, h('label', {}, 'Parent 1 (two letters)'), a), h('div', {}, h('label', {}, 'Parent 2'), b)), h('button', { class: 'btn sm', onclick: () => { if (!PLUS.use('tool')) return plusCard('tool', res); res.innerHTML = ''; res.append(punnett(a.value, b.value)); } }, 'Show steps'), res);
      return box;
    }
    if (t.special === 'hw') {
      const q2 = h('input', { class: 'f', value: '0.16', inputmode: 'decimal' });
      box.append(h('label', {}, 'Fraction of the population showing the recessive trait (q²)'), q2, h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn sm', onclick: () => { if (!PLUS.use('tool')) return plusCard('tool', res); res.innerHTML = ''; res.append(hardy(+q2.value)); } }, 'Show steps')), res);
      return box;
    }
    if (t.special === 'stats') {
      const d = h('input', { class: 'f', value: '4, 8, 15, 16, 23, 42' });
      box.append(h('label', {}, 'Data (separate with commas)'), d, h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn sm', onclick: () => { if (!PLUS.use('tool')) return plusCard('tool', res); res.innerHTML = ''; res.append(stats(d.value)); } }, 'Show steps')), res);
      return box;
    }
    box.append(h('div', { class: 'm' }, math(t.tex, true)));
    const vars = Object.keys(t.vars);
    const sel = h('select', {}); Object.keys(t.solve).forEach((v) => sel.append(h('option', { value: v }, `${t.vars[v][0]} (${v})`)));
    const fields = {};
    const grid = h('div', { class: 'vars' });
    const refresh = () => { grid.innerHTML = ''; vars.filter((v) => v !== sel.value && (t.solve[sel.value].match(new RegExp(`\\b${v}\\b`)))).forEach((v) => { fields[v] = fields[v] || h('input', { class: 'f', inputmode: 'decimal', placeholder: t.vars[v][1] }); grid.append(h('div', {}, h('label', {}, `${t.vars[v][0]} (${v})${t.vars[v][1] ? ', ' + t.vars[v][1] : ''}`), fields[v])); }); };
    sel.addEventListener('change', refresh); refresh();
    box.append(h('label', {}, 'Solve for'), sel, grid, h('button', { class: 'btn sm', onclick: () => { if (!PLUS.use('tool')) return plusCard('tool', res); res.innerHTML = ''; res.append(runTool(t, sel.value, fields)); } }, 'Show steps'), res);
    return box;
  }
  const texVar = (v) => ({ rho: '\\rho', theta: '\\theta', v0: 'v_0', N0: 'N_0', C1: 'C_1', C2: 'C_2', V1: 'V_1', V2: 'V_2', x1: 'x_1', x2: 'x_2', y1: 'y_1', y2: 'y_2', KE: 'KE', PE: 'PE' }[v] || v);
  function runTool(t, want, fields) {
    const expr = t.solve[want];
    const need = Object.keys(t.vars).filter((v) => v !== want && new RegExp(`\\b${v}\\b`).test(expr));
    const scope = {}; const missing = [];
    need.forEach((v) => { const raw = (fields[v] && fields[v].value || '').trim(); if (!raw) missing.push(t.vars[v][0]); else { try { scope[v] = math_.evaluate(raw); } catch (e) { missing.push(t.vars[v][0]); } } });
    if (missing.length) return h('p', { class: 'err' }, `Enter: ${missing.join(', ')}.`);
    const node = math_.parse(expr);
    const sub = node.transform((n) => (n.isSymbolNode && scope[n.name] !== undefined ? new math_.ConstantNode(scope[n.name]) : n));
    let val; try { val = node.evaluate(Object.assign({}, scope)); } catch (e) { return h('p', { class: 'err' }, 'That combination does not have a real answer. Check the numbers.'); }
    if (typeof val !== 'number' || !isFinite(val)) return h('p', { class: 'err' }, 'That combination does not have a real answer (for example, a square root of a negative number or dividing by zero).');
    const unit = t.vars[want][1];
    const ol = h('ol', { class: 'steps' });
    const add = (title, tx, note) => ol.append(h('li', {}, h('div', { class: 't' }, title), h('div', { class: 'm' }, math(tx, true)), note ? h('div', { class: 'n' }, note) : null));
    const texOf = (n) => n.toTex({ parenthesis: 'auto', handler: (k, o) => (k.isSymbolNode && texVar(k.name) !== k.name ? texVar(k.name) : undefined) });
    add('Start with the formula', t.tex);
    add(`Rearrange to solve for ${t.vars[want][0]}`, `${texVar(want)} = ${texOf(node)}`, 'Do the same operation to both sides until the unknown is alone.');
    add('Substitute the known values', `${texVar(want)} = ${texOf(sub)}`);
    add('Calculate', `${texVar(want)} = ${+val.toPrecision(6)}${unit ? `\\ \\text{${unit.replace(/[%]/g, '\\%')}}` : ''}`, 'Round to the number of significant figures in your data.');
    const wrap = h('div', {}, ol);
    const tl = TOPICS[t.topic]; if (tl) wrap.append(h('p', { class: 'small' }, 'Read more: ', ...tl.sections.slice(0, 2).flatMap((x, i) => [i ? ' · ' : '', ext(osUrl(x.book, x.u), `${bookBySlug[x.book].short} ${x.n}`)])));
    return wrap;
  }
  function molarMass(f) {
    const ol = h('ol', { class: 'steps' });
    const add = (title, tx, note) => ol.append(h('li', {}, h('div', { class: 't' }, title), tx ? h('div', { class: 'm' }, math(tx, true)) : null, note ? h('div', { class: 'n' }, note) : null));
    // parse formula with parentheses and hydrates like CuSO4·5H2O
    const parse = (s) => {
      if (!/[A-Za-z]/.test(s)) throw new Error('Type a chemical formula, such as H2O or Ca(OH)2.');
      const parts = s.replace(/\s/g, '').split(/[·.*]/); const total = {};
      for (const part of parts) {
        const m0 = part.match(/^(\d+)(.*)$/); const mult = m0 ? +m0[1] : 1; const body = m0 ? m0[2] : part;
        const stack = [{}]; let i = 0;
        while (i < body.length) {
          const c = body[i];
          if (c === '(' || c === '[') { stack.push({}); i++; continue; }
          if (c === ')' || c === ']') { if (stack.length === 1) throw new Error('Check your parentheses.'); i++; let n = ''; while (/\d/.test(body[i] || '')) n += body[i++]; const top = stack.pop(); const k = n ? +n : 1; for (const e in top) stack[stack.length - 1][e] = (stack[stack.length - 1][e] || 0) + top[e] * k; continue; }
          const m = body.slice(i).match(/^([A-Z][a-z]?)(\d*)/); if (!m) throw new Error(`Can't read "${body.slice(i)}". Element symbols start with a capital letter.`);
          if (!C.ATOMIC[m[1]]) throw new Error(`Unknown element "${m[1]}".`);
          stack[stack.length - 1][m[1]] = (stack[stack.length - 1][m[1]] || 0) + (m[2] ? +m[2] : 1); i += m[0].length;
        }
        if (stack.length !== 1) throw new Error('Check your parentheses.');
        for (const e in stack[0]) total[e] = (total[e] || 0) + stack[0][e] * mult;
      }
      return total;
    };
    let counts; try { counts = parse(f); } catch (e) { return h('p', { class: 'err' }, e.message); }
    add('Count the atoms of each element', Object.entries(counts).map(([e, n]) => `\\text{${e}}: ${n}`).join(',\\quad '), 'A subscript after parentheses multiplies everything inside them.');
    let sum = 0; const rows = [];
    Object.entries(counts).forEach(([e, n]) => { const m = C.ATOMIC[e] * n; sum += m; rows.push(`\\text{${e}}: ${n} \\times ${C.ATOMIC[e]} = ${+m.toFixed(3)}`); });
    add('Multiply each count by the atomic mass (g/mol)', rows.join(' \\\\ '), 'Atomic masses come from the periodic table.');
    add('Add them up', `M = ${+sum.toFixed(3)}\\ \\text{g/mol}`);
    const wrap = h('div', {}, ol, h('p', { class: 'small' }, 'Read more: ', ext(osUrl('chemistry-2e', '3-1-formula-mass-and-the-mole-concept'), 'Chemistry 2e 3.1 Formula Mass and the Mole Concept')));
    return wrap;
  }
  function punnett(a, b) {
    a = a.trim(); b = b.trim();
    if (!/^[A-Za-z]{2}$/.test(a) || !/^[A-Za-z]{2}$/.test(b) || a[0].toLowerCase() !== a[1].toLowerCase() || a[0].toLowerCase() !== b[0].toLowerCase()) return h('p', { class: 'err' }, 'Use two letters for one gene, like Aa, AA or aa, with the same letter for both parents.');
    const g = (x, y) => (x === x.toUpperCase() ? x + y : y + x);
    const table = h('table', {}, h('tr', {}, h('th', {}, ''), h('th', {}, b[0]), h('th', {}, b[1])), ...[0, 1].map((i) => h('tr', {}, h('th', {}, a[i]), h('td', {}, g(a[i], b[0])), h('td', {}, g(a[i], b[1])))));
    const kids = [g(a[0], b[0]), g(a[0], b[1]), g(a[1], b[0]), g(a[1], b[1])];
    const cnt = {}; kids.forEach((k) => (cnt[k] = (cnt[k] || 0) + 1));
    const dom = kids.filter((k) => k[0] === k[0].toUpperCase()).length;
    return h('div', {}, h('ol', { class: 'steps' },
      h('li', {}, h('div', { class: 't' }, 'Split each parent into the two alleles it can pass on'), h('div', { class: 'n' }, `Parent 1 gives ${a[0]} or ${a[1]}; parent 2 gives ${b[0]} or ${b[1]}.`)),
      h('li', {}, h('div', { class: 't' }, 'Fill in the square: each box combines its row and column'), table),
      h('li', {}, h('div', { class: 't' }, 'Count the genotypes (out of 4)'), h('div', { class: 'n' }, Object.entries(cnt).map(([k, n]) => `${k}: ${n}/4 = ${n * 25}%`).join(' · '))),
      h('li', {}, h('div', { class: 't' }, 'Phenotypes, if the capital letter is dominant'), h('div', { class: 'n' }, `Dominant trait: ${dom}/4 (${dom * 25}%), recessive trait: ${4 - dom}/4 (${(4 - dom) * 25}%).`))),
      h('p', { class: 'small' }, 'Read more: ', ext(osUrl('biology-2e', '12-3-laws-of-inheritance'), 'Biology 2e 12.3 Laws of Inheritance')));
  }
  function hardy(q2) {
    if (!(q2 >= 0 && q2 <= 1)) return h('p', { class: 'err' }, 'Enter a fraction between 0 and 1, like 0.16 for 16%.');
    const q = Math.sqrt(q2), p = 1 - q, f = (x) => +x.toFixed(4);
    const ol = h('ol', { class: 'steps' });
    const add = (title, tx, note) => ol.append(h('li', {}, h('div', { class: 't' }, title), h('div', { class: 'm' }, math(tx, true)), note ? h('div', { class: 'n' }, note) : null));
    add('The two Hardy-Weinberg equations', 'p + q = 1, \\qquad p^2 + 2pq + q^2 = 1', 'p is the dominant allele frequency, q the recessive one.');
    add('Recessive individuals are q²; take the square root', `q = \\sqrt{${q2}} = ${f(q)}`);
    add('Use p + q = 1', `p = 1 - ${f(q)} = ${f(p)}`);
    add('Genotype frequencies', `p^2 = ${f(p * p)}\\ (\\text{AA}),\\quad 2pq = ${f(2 * p * q)}\\ (\\text{Aa}),\\quad q^2 = ${q2}\\ (\\text{aa})`, 'Check: they add up to 1.');
    return h('div', {}, ol, h('p', { class: 'small' }, 'Read more: ', ext(osUrl('biology-2e', '19-2-population-genetics'), 'Biology 2e 19.2 Population Genetics')));
  }
  function stats(s) {
    const xs = s.split(/[,\s;]+/).filter(Boolean).map(Number);
    if (xs.length < 2 || xs.some((x) => !isFinite(x))) return h('p', { class: 'err' }, 'Enter at least two numbers separated by commas.');
    const n = xs.length, sorted = [...xs].sort((a, b) => a - b), sum = xs.reduce((a, b) => a + b, 0), mean = sum / n;
    const med = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
    const ss = xs.reduce((a, x) => a + (x - mean) ** 2, 0), sd = Math.sqrt(ss / (n - 1)), f = (x) => +x.toPrecision(6);
    const ol = h('ol', { class: 'steps' });
    const add = (title, tx, note) => ol.append(h('li', {}, h('div', { class: 't' }, title), h('div', { class: 'm' }, math(tx, true)), note ? h('div', { class: 'n' }, note) : null));
    add('Mean: add them up and divide by how many there are', `\\bar{x} = \\frac{${f(sum)}}{${n}} = ${f(mean)}`);
    add('Median: sort them and take the middle', `${sorted.join(',\\ ')} \\;\\Rightarrow\\; ${f(med)}`, n % 2 ? 'Odd count: the single middle value.' : 'Even count: average the two middle values.');
    add('Squared distances from the mean, added up', `\\sum (x - \\bar{x})^2 = ${f(ss)}`);
    add('Sample standard deviation', `s = \\sqrt{\\frac{${f(ss)}}{${n} - 1}} = ${f(sd)}`, 'Divide by n − 1 for a sample. For a whole population divide by n: σ = ' + f(Math.sqrt(ss / n)) + '.');
    return h('div', {}, ol, h('p', { class: 'small' }, 'Read more: ', ext(osUrl('introductory-statistics-2e', '2-7-measures-of-the-spread-of-the-data'), 'Introductory Statistics 2e 2.7')));
  }

  /* library */
  function openBook(slug) { const d = document.getElementById('book-' + slug); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth' }); } }
  BOOKS.forEach((b) => {
    const d = h('details', { id: 'book-' + b.slug }, h('summary', {}, b.title, ' ', h('span', { class: 'tag-pill' }, hasKey(b.slug) ? 'answer key' : 'review questions')));
    d.addEventListener('toggle', () => {
      if (!d.open || d.dataset.built) return; d.dataset.built = 1;
      d.append(h('p', { class: 'small' }, ext(`https://openstax.org/details/books/${b.slug}`, 'Book home and free PDF')));
      b.chapters.forEach((c) => {
        const cd = h('details', {}, h('summary', {}, `${c.n}. ${c.t}`));
        const ul = h('ul', { class: 'links' });
        c.s.forEach(([n, t, u]) => ul.append(h('li', {}, ext(osUrl(b.slug, u), `${n} ${t}`))));
        ul.append(h('li', {}, ext(keyUrl(b.slug, c.n), `${hasKey(b.slug) ? 'Answer key' : 'Review questions'} for chapter ${c.n}`)));
        cd.append(ul); d.append(cd);
      });
    });
    $('#library').append(d);
  });
  const moreD = h('details', {}, h('summary', {}, 'More free books'));
  const mul = h('ul', { class: 'links' }); C.MORE_BOOKS.forEach((b) => mul.append(h('li', {}, ext(b.url, b.title), h('div', { class: 'd' }, `${b.by}. ${b.answers}.`)))); moreD.append(mul); $('#library').append(moreD);

  /* ---------------- calculators ---------------- */
  let calcOn = 'ti84';
  function renderCalc() {
    $('#calcChips').innerHTML = '';
    C.CALCULATORS.forEach((c) => $('#calcChips').append(h('button', { class: 'chip' + (c.id === calcOn ? ' on' : ''), onclick: () => { calcOn = c.id; renderCalc(); } }, c.name)));
    const c = C.CALCULATORS.find((x) => x.id === calcOn);
    const out = $('#calcOut'); out.innerHTML = '';
    const card = h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, c.name), h('p', { class: 'muted' }, c.note));
    c.sections.forEach(([title, steps]) => { card.append(h('h3', {}, title)); card.append(h('ol', {}, ...steps.map((s) => h('li', {}, ...keyify(s))))); });
    out.append(foldCard(sectionize(card, false), true));
  }
  renderCalc();

  /* ---------------- research ---------------- */
  C.RESEARCH.forEach((g) => {
    const ul = h('ul', { class: 'links' });
    g.items.forEach(([n, u, d]) => ul.append(h('li', {}, ext(u, n), h('div', { class: 'd' }, d))));
    $('#researchOut').append(foldCard(h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, g.group), ul), false));
  });

  /* ---------------- proof: put the answer back in ---------------- */
  function proofCard(q, r) {
    let rows = [];
    try { rows = proofRows(q, r); } catch (e) { console.warn('proof check skipped:', e.message); rows = []; }
    if (!rows.length) return null;
    const ul = h('ul', { class: 'links proof' });
    rows.forEach((x) => ul.append(h('li', {}, h('div', {}, h('span', { class: x.ok ? 'ok' : 'no' }, x.ok ? '✓ ' : '✗ '), h('b', {}, x.label)),
      h('div', { class: 'd' }, ...x.lines.map((l) => h('div', {}, l))),
      x.calc ? h('div', { class: 'd' }, 'On a calculator, type: ', h('code', {}, x.calc)) : null)));
    const all = rows.every((x) => x.ok);
    return h('div', { class: 'card proofcard' }, h('h3', { style: 'margin-top:0' }, 'Check the answer by working backward'), ul,
      h('p', { class: 'small ' + (all ? 'ok' : 'no') }, all ? 'Every check matches, so the answer is right.' : 'A check did not match. Please report this so we can fix it.'));
  }
  const MJ = window.math;
  const nfmt = (v) => { if (typeof v === 'number') { const t = +v.toPrecision(10); return String(Math.abs(t) < 1e-12 ? 0 : t); } return MJ.format(v, { precision: 10 }); };
  const close = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-6 * (1 + Math.abs(a) + Math.abs(b));
  function subIn(expr, scope) {
    let out = expr;
    Object.keys(scope).forEach((k) => { out = out.replace(new RegExp(`(^|[^A-Za-z])\\(${k}\\)`, 'g'), `$1${k}`).replace(new RegExp(`(?<![A-Za-z])${k}(?![A-Za-z])`, 'g'), `(${nfmt(scope[k])})`); });
    return out.replace(/\s+/g, ' ').trim();
  }
  const ev = (expr, scope) => { const v = MJ.evaluate(expr, scope || {}); return typeof v === 'number' ? v : (v && v.re !== undefined ? (Math.abs(v.im) < 1e-9 ? v.re : E.evalReal(expr, scope)) : MJ.number(v)); };
  function proofRows(q, r) {
    const c = r.check; const src = r.src || E.normalize(q); const rows = [];
    if (!c) return rows;
    if (c.type === 'roots' && /^[^=<>]+=[^=<>]+$/.test(src) && !/\bfor\b|\bwhen\b/.test(src)) {
      const [L, R] = src.split('=');
      c.roots.slice(0, 4).forEach((root) => {
        const sc = { [c.v]: root }; const a = ev(L, sc), b = ev(R, sc);
        rows.push({ ok: close(a, b), label: `Put ${c.v} = ${nfmt(root)} back in`, lines: [`Left side: ${subIn(L, sc)} = ${nfmt(a)}`, `Right side: ${subIn(R, sc)} = ${nfmt(b)}`], calc: subIn(L, sc) });
      });
    } else if (c.type === 'point') {
      const sc = Object.fromEntries(c.vars.map((v, i) => [v, c.values[i]]));
      src.split(/,|;|\band\b/).forEach((eq) => { const [L, R] = eq.split('='); if (R === undefined) return; const a = ev(L, sc), b = ev(R, sc);
        rows.push({ ok: close(a, b), label: `Check ${eq.trim()}`, lines: [`${subIn(L, sc)} = ${nfmt(a)}, and the right side is ${nfmt(b)}`], calc: subIn(L, sc) }); });
    } else if (c.type === 'ineq') {
      const m = src.match(/^(.+?)(<=|>=|<|>)(.+)$/); if (!m) return rows;
      const [, L, op, R] = m; const test = (a, b) => ({ '<': a < b, '>': a > b, '<=': a <= b, '>=': a >= b })[op];
      const inside = c.op.includes('>') ? c.sol + 1 : c.sol - 1, outside = c.op.includes('>') ? c.sol - 1 : c.sol + 1; // c.op is the answer's direction
      // the solution's direction may be flipped relative to the original, so test which side really works
      const sIn = { [c.v]: inside }, sOut = { [c.v]: outside }, sB = { [c.v]: c.sol };
      const okIn = test(ev(L, sIn), ev(R, sIn)), okOut = !test(ev(L, sOut), ev(R, sOut));
      rows.push({ ok: close(ev(L, sB), ev(R, sB)), label: `At the boundary ${c.v} = ${nfmt(c.sol)} both sides are equal`, lines: [`${subIn(L, sB)} = ${nfmt(ev(L, sB))} and ${subIn(R, sB)} = ${nfmt(ev(R, sB))}`], calc: subIn(L, sB) });
      rows.push({ ok: okIn, label: `A number in the answer works: ${c.v} = ${nfmt(inside)}`, lines: [`${subIn(L, sIn)} = ${nfmt(ev(L, sIn))} ${op} ${nfmt(ev(R, sIn))} is ${okIn ? 'true' : 'false'}`], calc: subIn(L, sIn) });
      rows.push({ ok: okOut, label: `A number outside it fails: ${c.v} = ${nfmt(outside)}`, lines: [`${subIn(L, sOut)} = ${nfmt(ev(L, sOut))} ${op} ${nfmt(ev(R, sOut))} is ${okOut ? 'false, as it should be' : 'true'}`], calc: subIn(L, sOut) });
    } else if (c.type === 'equiv' && r.kind === 'derivative') {
      const f = src.replace(/^.*?(derivative of|d\/dx)\s*/i, ''); const x0 = 1.3, hh = 1e-5;
      const slope = (ev(f, { x: x0 + hh }) - ev(f, { x: x0 - hh })) / (2 * hh); const fromAns = ev(r.answerText, { x: x0 });
      rows.push({ ok: Math.abs(slope - fromAns) < 1e-4 * (1 + Math.abs(slope)), label: `Measure the slope at x = ${x0}`, lines: [`Slope of the original curve, measured: about ${nfmt(+slope.toFixed(5))}`, `The answer at x = ${x0}: ${nfmt(+fromAns.toFixed(5))}`], calc: `(${subIn(f, { x: x0 + 0.00001 })} - ${subIn(f, { x: x0 - 0.00001 })}) / 0.00002` });
    } else if (c.type === 'equiv' && r.answerText) {
      const vars = c.vars && c.vars.length === 1 ? c.vars : null; if (!vars) return rows;
      const ans = E.normalize(r.answerText);
      [2, -1, 3].forEach((x) => { const sc = { [vars[0]]: x }; const a = ev(c.expr, sc), b = ev(ans, sc);
        rows.push({ ok: close(a, b), label: `Try ${vars[0]} = ${x} in both`, lines: [`Original: ${nfmt(a)}`, `Answer ${r.answerText}: ${nfmt(b)}`], calc: subIn(ans, sc) }); });
    } else if (c.type === 'antiderivative') {
      const F = r.answerText.replace(/\+\s*C\s*$/, ''); const d = MJ.derivative(F, c.v);
      [1.3, 2.1].forEach((x) => { const sc = { [c.v]: x }; const a = d.evaluate(sc), b = ev(c.integrand, sc);
        rows.push({ ok: close(a, b), label: `Take the derivative of the answer and compare at ${c.v} = ${x}`, lines: [`Derivative of the answer: ${nfmt(+a.toFixed(8))}`, `Original function: ${nfmt(+b.toFixed(8))}`] }); });
    } else if (c.type === 'value') {
      const di = src.match(/^integral from (.+?) to (.+?) of (.+?)\s*d([a-z])$/i);
      const wh = src.match(/^(.+?)\s+when\s+([a-z])\s*=\s*(.+)$/i);
      if (di) {
        const a = ev(di[1]), b = ev(di[2]), n = 1000, hs = (b - a) / n; let sum = 0;
        for (let i = 0; i <= n; i++) { const w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2; sum += w * ev(di[3], { [di[4]]: a + i * hs }); }
        const est = sum * hs / 3;
        if (isFinite(est)) rows.push({ ok: Math.abs(est - c.value) <= 1e-4 * (1 + Math.abs(c.value)), label: 'Add up the area in 1,000 thin slices', lines: [`Area by slices (Simpson's rule): about ${nfmt(+est.toFixed(6))}`, `The answer: ${nfmt(+c.value.toFixed(6))}`] });
      } else if (wh) {
        const sc = { [wh[2]]: ev(wh[3]) }; const v = ev(wh[1], sc);
        rows.push({ ok: close(v, c.value), label: 'Work it out again in one go', lines: [`${subIn(wh[1], sc)} = ${nfmt(v)}`], calc: subIn(wh[1], sc) });
      } else if (r.kind === 'arithmetic') {
        const v = ev(src); rows.push({ ok: close(v, c.value), label: 'Work it out again in one go', lines: [`${src} = ${nfmt(v)}`], calc: src });
      }
    }
    return rows;
  }

  /* ---------------- printing ---------------- */
  function printNow(what) {
    document.body.classList.add('print-' + what);
    const opened = [];
    document.querySelectorAll('#out details:not([open]), #sheet details.keypage:not([open])').forEach((d) => { d.open = true; opened.push(d); });
    const done = () => { document.body.classList.remove('print-' + what); opened.forEach((d) => { d.open = false; }); };
    const bridge = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.bonelore;
    if (bridge) { window.BonelorePrintDone = done; bridge.postMessage({ action: 'print', title: what === 'sheet' ? ($('#wsTitle').value || 'Worksheet') : 'BoneLore solution' }); return; } // the iPhone app calls BonelorePrintDone when the print sheet closes
    window.addEventListener('afterprint', done, { once: true });
    window.print();
  }

  /* ---------------- photo of homework ---------------- */
  function cleanOcr(t) {
    return String(t).replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
      .replace(/^\s*(\(?[0-9]{1,3}\)|[a-h][.)])\s*/gm, '') // drop "1)", "(2)" or "a." numbering
      .split(/\n+/).map((l) => l.trim()).filter((l) => l.length > 1 && /[0-9a-z]/i.test(l))
      .filter((l) => !/^(?:(?:first |last |full |student )?name|date|class|teacher|period|school|subject|homework|worksheet|page|score|grade)\s*(?:[:_#].*|[0-9]*)$/i.test(l)) // the heading of a worksheet
      .map((l, i, all) => { // "1." "2." ... numbering, even when the photo lost the space after it
        const numbered = all.filter((x, j) => new RegExp(`^${j + 1}\\.`).test(x)).length >= Math.min(2, all.length);
        return numbered ? l.replace(new RegExp(`^${i + 1}\\.\\s*`), '') : l.replace(/^[0-9]{1,3}\.\s+/, '');
      })
      .map((l) => E.clean(l).replace(/\s{2,}/g, ' ').trim());
  }
  function showPhotoText(lines, how) {
    const box = $('#photoOut'); box.innerHTML = '';
    if (!lines.length) { box.append(h('p', { class: 'small no' }, 'BoneLore couldn\'t find any math in that photo. Try a closer, well-lit photo of one problem, or type it in.')); return; }
    const card = h('div', { class: 'photo' }, h('p', { class: 'small' }, h('b', {}, `BoneLore read ${lines.length} line${lines.length > 1 ? 's' : ''} ${how}. `), 'Check each one, fix anything it misread (photos of powers and fractions are tricky), then choose Solve.'));
    lines.slice(0, 20).forEach((l) => {
      const inp = h('input', { class: 'f', value: l, autocapitalize: 'off', spellcheck: 'false' });
      card.append(h('div', { class: 'line' }, inp, h('button', { class: 'btn sm', type: 'button', onclick: () => { $('#q').value = inp.value; solve(); $('#out').scrollIntoView({ behavior: 'smooth' }); } }, 'Solve')));
    });
    box.append(card);
  }
  // The iPhone app reads photos with Apple's on-device text recognition and calls this.
  window.BonelorePhotoResult = (text) => { const lines = cleanOcr(text); if (lines.length) PLUS.use('photo'); showPhotoText(lines, 'on this device'); };
  let ocrWorker = null;
  async function readPhotoWeb(file) {
    const box = $('#photoOut'); box.innerHTML = ''; const msg = h('p', { class: 'small muted' }, 'Reading your photo on this device… The first time takes a moment to load the reader (about 9 MB).'); box.append(msg);
    try {
      if (!window.Tesseract) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'lib/ocr/tesseract.min.js'; sc.onload = ok; sc.onerror = no; document.head.append(sc); });
      if (!ocrWorker) {
        const base = new URL('lib/ocr/', location.href).href;
        ocrWorker = await window.Tesseract.createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, gzip: true, workerBlobURL: false,
          logger: (m) => { if (m.status === 'recognizing text') msg.textContent = `Reading your photo on this device… ${Math.round(m.progress * 100)}%`; } });
      }
      const { data } = await ocrWorker.recognize(file);
      showPhotoText(cleanOcr(data.text), 'on this device');
    } catch (e) { box.innerHTML = ''; box.append(h('p', { class: 'small no' }, navigator.onLine === false ? 'The photo reader needs a connection the first time. Connect once and it stays on this device, or type the problem in.' : 'The photo reader couldn\'t start in this browser. You can still type the problem in.')); }
  }
  $('#photoBtn').addEventListener('click', () => {
    const bridge = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.bonelore;
    if (!PLUS.allowed('photo')) return plusCard('photo', $('#photoOut')); // counted once a photo is read
    if (bridge) bridge.postMessage({ action: 'photo' }); else if (matchMedia('(pointer: coarse)').matches && $('#photoPick').showModal) $('#photoPick').showModal(); // a phone: the camera or a photo taken earlier, as in the app
    else $('#photoFile').click();
  });
  $('#photoPick').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b && e.target.id !== 'photoPick') return; $('#photoPick').close(); if (b && b.dataset.in) $('#' + b.dataset.in).click(); });
  for (const id of ['#photoIn', '#photoFile']) $(id).addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) readPhotoWeb(f); e.target.value = ''; });

  /* ---------------- watch feed ---------------- */
  let watchPicked = new Set(['algebra1']), watchQueue = [], watchShown = 0;
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const channelsFor = (s) => C.WATCH.filter((w) => (w.subjects && w.subjects.includes(s.id)) || (w.groups && w.groups.includes(s.group)));
  const topicNames = (s) => { const names = s.topics.map((t) => (TOPICS[t] && TOPICS[t].name) || t.replace(/-/g, ' ')); return names.length ? names : [s.name]; };
  function buildQueue() {
    const items = [];
    C.SUBJECTS.filter((s) => watchPicked.has(s.id)).forEach((s) => topicNames(s).forEach((t) => channelsFor(s).forEach((w) => {
      if (w.fun && Math.random() < 0.5) return; // fun channels mixed in, not every topic
      items.push({ s, t, w, q: `${w.search || w.name} ${t}` });
    })));
    watchQueue = shuffle(items); watchShown = 0;
  }
  function moreWatch(n = 12) {
    const feed = $('#watchFeed');
    if (!watchQueue.length) { feed.innerHTML = ''; feed.append(h('p', { class: 'muted' }, 'Pick a subject above to start a feed.')); return; }
    for (let i = 0; i < n; i++) {
      if (watchShown >= watchQueue.length) { const old = watchQueue; buildQueue(); if (!watchQueue.length) watchQueue = old; } // endless: start a new shuffled round
      const it = watchQueue[watchShown++];
      feed.append(h('a', { class: 'vtile', href: C.YTS(it.q), target: '_blank', rel: 'noopener noreferrer' },
        h('span', { class: 'play' }, '▶'), h('span', {}, h('b', {}, it.t), h('span', { class: 'small muted', style: 'display:block' }, `${it.w.name} · ${it.s.name}${it.w.fun ? ' · just for fun' : ''}`))));
    }
  }
  function renderWatch() {
    document.querySelectorAll('#watchChips .chip').forEach((b) => b.classList.toggle('on', watchPicked.has(b.dataset.id)));
    const own = $('#watchOwn'); own.innerHTML = '';
    const names = C.SUBJECTS.filter((s) => watchPicked.has(s.id)).map((s) => s.name).join(', ');
    $('#watchPicked').textContent = names ? `(${names})` : '';
    // BoneLore's own videos appear only once the channel is live (set C.BONELORE_CHANNEL).
    if (C.BONELORE_CHANNEL) own.append(h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, '🦴 BoneLore\'s own solved-and-checked videos'),
      h('p', {}, ext(C.YTS(`@${C.BONELORE_CHANNEL} ${names}`), `Watch BoneLore videos on ${names || 'every subject'}`), h('span', { class: 'small muted' }, ' · every answer checked against a free answer key and a calculator'))));
    $('#watchFeed').innerHTML = ''; buildQueue(); moreWatch(12);
  }
  C.SUBJECTS.forEach((s) => $('#watchChips').append(h('button', { class: 'chip', type: 'button', 'data-id': s.id, onclick: () => { watchPicked.has(s.id) ? watchPicked.delete(s.id) : watchPicked.add(s.id); renderWatch(); } }, `${s.emoji} ${s.name}`)));
  C.WATCH.forEach((w) => $('#watchWhy').append(h('details', {}, h('summary', {}, w.name), h('p', { class: 'small', style: 'margin:6px 0' }, w.why, ' Source: ', ext(w.src, w.srcName), '.'))));
  $('#watchWhy').append(h('p', { class: 'small muted', style: 'margin-bottom:0' }, 'We only list channels with recognition from teachers, schools, education departments or math societies. Know one that belongs here? Email hello@brunchlore.com.'));
  $('#watchMore').addEventListener('click', () => moreWatch(12));
  $('#watchShuffle').addEventListener('click', renderWatch);
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { if (es[0].isIntersecting && $('#v-watch').classList.contains('on') && watchQueue.length) moreWatch(8); }).observe($('#watchMore'));
  let watchInit = false;
  function showWatch(arg) {
    if (arg) watchPicked = new Set(arg.split(',').filter((id) => C.SUBJECTS.some((s) => s.id === id)));
    if (arg || !watchInit) { watchInit = true; renderWatch(); }
  }

  /* ---------------- worksheet maker ---------------- */
  const wsPicked = new Set(['linear', 'quadratic']);
  Object.entries(GEN_NAMES).forEach(([k, n]) => $('#wsTopics').append(h('button', { class: 'chip', type: 'button', 'data-k': k, onclick: (e) => { wsPicked.has(k) ? wsPicked.delete(k) : wsPicked.add(k); e.currentTarget.classList.toggle('on', wsPicked.has(k)); } }, n)));
  document.querySelectorAll('#wsTopics .chip').forEach((b) => b.classList.toggle('on', wsPicked.has(b.dataset.k)));
  // `counted` is true when a person taps Make; the sample sheet on launch is free.
  function makeSheet(counted) {
    const sheet = $('#sheet'); sheet.innerHTML = '';
    const topics = [...wsPicked]; if (!topics.length) { sheet.append(h('p', { class: 'no' }, 'Pick at least one topic.')); return; }
    if (counted === true && !PLUS.use('worksheet')) { plusCard('worksheet', sheet); return; }
    const n = +$('#wsCount').value, key = $('#wsKey').value, seen = new Set(), probs = [];
    for (let i = 0, tries = 0; probs.length < n && tries < n * 30; tries++) {
      const g = topics[i % topics.length];
      try { const p = E.GEN[g](); if (seen.has(p)) continue; const r = E.solve(p); if (!r.answer) continue; seen.add(p); probs.push({ p, r, g }); i++; } catch (e) { /* try another */ }
    }
    const page = h('div', { class: 'card sheetpage' },
      h('div', { class: 'sheethead' }, h('h2', { style: 'margin:0' }, $('#wsTitle').value || 'Practice worksheet'), h('div', { class: 'small muted' }, topics.map((t) => GEN_NAMES[t]).join(' · '))),
      $('#wsName').checked ? h('div', { class: 'namelines' }, h('span', {}, 'Name ____________________'), h('span', {}, 'Date __________')) : null);
    const ol = h('ol', { class: 'sheetlist' + ($('#wsCols').value === '2' ? ' two' : '') + ($('#wsSpace').checked ? ' space' : '') });
    probs.forEach((x) => ol.append(h('li', {}, math(x.r.steps[0].tex))));
    page.append(ol, h('p', { class: 'small muted' }, 'Made with BoneLore · brunchlore.com/bonelore'));
    sheet.append(page);
    if (key !== 'none') {
      const kp = h('div', { class: 'card sheetpage keypage' }, h('h2', { style: 'margin-top:0' }, `Answer key: ${$('#wsTitle').value || 'Practice worksheet'}`));
      const kl = h('ol', { class: 'keylist' });
      probs.forEach((x) => {
        const li = h('li', {}, h('div', {}, math(x.r.steps[0].tex)), h('div', { class: 'keyans' }, h('b', {}, 'Answer: '), math(x.r.answer)));
        const st = h('ol', { class: 'steps compact' }); renderSteps(st, x.r.steps.slice(1), false);
        if (key === 'full') li.append(st); else li.append(h('details', { class: 'noprint wsol' }, h('summary', {}, 'Show worked solution'), st));
        kl.append(li);
      });
      if (key === 'answers') kp.append(h('div', { class: 'row noprint', style: 'margin-bottom:8px' }, h('button', { class: 'btn sm ghost', type: 'button', onclick: () => kl.querySelectorAll('details.wsol').forEach((d) => { d.open = true; }) }, 'Show all worked solutions')));
      kp.append(kl); sheet.append(foldCard(kp, true));
    }
  }
  $('#wsMake').addEventListener('click', () => makeSheet(true));
  $('#wsPrint').addEventListener('click', () => { if (!$('#sheet').children.length) makeSheet(); printNow('sheet'); });

  /* ---------------- back to top ---------------- */
  const toTop = $('#toTop');
  window.addEventListener('scroll', () => { toTop.hidden = window.scrollY < 500; }, { passive: true });
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------------- welcome: welcome.js makes it. A page without that file keeps the older three-page guide on its ? button. ---------------- */
  let openWelcome = () => window.BoneloreWelcome.open(1);
  if (!window.BoneloreWelcome && $('#welcome')) {
    const WKEY = 'bonelore.welcomed';
    let wAt = 0;
    function showW(i) {
      const pages = document.querySelectorAll('.wpage'); wAt = Math.max(0, Math.min(pages.length - 1, i));
      pages.forEach((p, j) => p.classList.toggle('on', j === wAt));
      document.querySelectorAll('.wdots span').forEach((d, j) => d.classList.toggle('on', j === wAt));
      $('#wBack').hidden = wAt === 0; $('#wNext').textContent = wAt === pages.length - 1 ? 'Start solving' : 'Next';
    }
    let wFrom = null;
    openWelcome = () => { wFrom = document.activeElement; showW(0); $('#welcome').hidden = false; document.body.classList.add('modal'); $('#wNext').focus(); };
    function closeWelcome() { $('#welcome').hidden = true; document.body.classList.remove('modal'); if (wFrom && wFrom !== document.body) wFrom.focus(); else if (matchMedia('(hover: hover)').matches) $('#q').focus({ preventScroll: true }); try { localStorage.setItem(WKEY, '1'); } catch (e) { /* private mode */ } }
    $('#wNext').addEventListener('click', () => { if (wAt >= document.querySelectorAll('.wpage').length - 1) closeWelcome(); else showW(wAt + 1); });
    $('#wBack').addEventListener('click', () => showW(wAt - 1));
    $('#wSkip').addEventListener('click', closeWelcome);
    $('#helpBtn').addEventListener('click', openWelcome);
    $('#welcome').addEventListener('click', (e) => { if (e.target.id === 'welcome') closeWelcome(); });
    document.addEventListener('keydown', (e) => { if ($('#welcome').hidden) return; if (e.key === 'Escape') closeWelcome(); if (e.key === 'ArrowRight') showW(wAt + 1); if (e.key === 'ArrowLeft') showW(wAt - 1);
      if (e.key === 'Tab') { // keep the keyboard inside the welcome pages
        const b = [...document.querySelectorAll('.wbtns button')].filter((x) => !x.hidden), i = b.indexOf(document.activeElement);
        e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
      }
    });
    let wx = null; $('#welcome').addEventListener('touchstart', (e) => { wx = e.touches[0].clientX; }, { passive: true });
    $('#welcome').addEventListener('touchend', (e) => { if (wx == null) return; const dx = e.changedTouches[0].clientX - wx; if (Math.abs(dx) > 50) showW(wAt + (dx < 0 ? 1 : -1)); wx = null; });
  }

  /* On Android the App Store button becomes Install, once the browser says BoneLore can go on the Home screen (index.html listens for that). */
  if (document.documentElement.classList.contains('android')) {
    const get = $('#getApp'); get.textContent = 'Install'; get.setAttribute('aria-label', 'Install BoneLore on this phone, free'); get.setAttribute('role', 'button'); get.removeAttribute('rel'); get.href = 'support/';
    get.addEventListener('click', (e) => { if (!window.BL_INSTALL) return; e.preventDefault(); window.BL_INSTALL.prompt(); });
    window.addEventListener('appinstalled', () => document.documentElement.classList.remove('installs'));
  }

  /* start */
  showRecent(); newPractice(); renderSubjects(); makeSheet(); route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const reg = () => navigator.serviceWorker.register('sw.js').catch(() => {});
    if (document.readyState === 'complete') whenIdle(reg); else window.addEventListener('load', () => whenIdle(reg));
  }
})();
