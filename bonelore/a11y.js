/* BoneLore accessibility. It adds names, spoken math, keyboard help and announcements to the pages, and follows the settings on
   the person's device. Nothing here changes how BoneLore looks until a setting or a keyboard is used. It runs on the device.
   Load it straight after KaTeX. The app and the website use the same file. */
(function () {
  'use strict';
  const doc = document, root = doc.documentElement;
  const $ = (s, el = doc) => el.querySelector(s);
  const all = (s, el = doc) => [...el.querySelectorAll(s)];
  const saved = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* private mode */ } return null; };

  /* ---------------- math in words, from the MathML that KaTeX already makes ---------------- */
  const OPS = { '+': 'plus', '−': 'minus', '-': 'minus', '⋅': 'times', '·': 'times', '×': 'times', '∗': 'times', '*': 'times', '÷': 'divided by', '/': 'over', '=': 'equals', '≠': 'does not equal', '≈': 'is about', '<': 'is less than', '>': 'is greater than', '≤': 'is less than or equal to', '≥': 'is greater than or equal to', '±': 'plus or minus', '∓': 'minus or plus',
    '(': 'open parenthesis', ')': 'close parenthesis', '[': 'open bracket', ']': 'close bracket', '{': 'open brace', '}': 'close brace', '|': 'given', '∣': 'given', '✓': 'check', '∥': 'double bar', '!': 'factorial', '%': 'percent', '→': 'goes to', '⇒': 'so', '⟹': 'so', '∈': 'is in', '∪': 'or', '∩': 'and', '∫': 'the integral of', '∮': 'the closed integral of', '∬': 'the double integral of', '∑': 'the sum of', '∏': 'the product of', '∂': 'partial', '∇': 'del', '∞': 'infinity', '…': 'and so on', '⋯': 'and so on', '′': 'prime', '∘': 'composed with', '°': 'degrees', '≡': 'is congruent to', '∝': 'is proportional to', '∼': 'is similar to', '⟨': 'open angle bracket', '⟩': 'close angle bracket', '⌊': 'floor of', '⌋': 'end floor', '√': 'the square root of', ':': 'to', '∀': 'for all', '∃': 'there exists', '⊂': 'is a subset of', '∅': 'the empty set', '⟺': 'if and only if' };
  const IDS = { sin: 'sine', cos: 'cosine', tan: 'tangent', sec: 'secant', csc: 'cosecant', cot: 'cotangent', arcsin: 'arc sine', arccos: 'arc cosine', arctan: 'arc tangent', sinh: 'hyperbolic sine', cosh: 'hyperbolic cosine', tanh: 'hyperbolic tangent', ln: 'natural log', lim: 'the limit', π: 'pi', θ: 'theta', α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', Δ: 'delta', ε: 'epsilon', ϵ: 'epsilon', ζ: 'zeta', η: 'eta', λ: 'lambda', μ: 'mu', ρ: 'rho', σ: 'sigma', Σ: 'capital sigma', τ: 'tau', ϕ: 'phi', φ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega', Ω: 'capital omega', Γ: 'capital gamma', ℏ: 'h bar', '∞': 'infinity', ℝ: 'the real numbers', ℕ: 'the natural numbers', ℤ: 'the integers', '%': 'percent', '…': 'and so on', '∅': 'the empty set', '∂': 'partial', '∇': 'del' };
  const RELATIONS = /^(equals|is |goes to|so$|does not|plus|minus|times|divided|over|open|or$|and$|,|;|to$|negative|composed|if and)/;
  const skipTag = /^(annotation|annotation-xml|mphantom|none)$/;
  const parts = (n) => [...n.children].filter((c) => !skipTag.test(c.localName));
  const bare = (n) => { let x = n; while (/^(mrow|mstyle|mpadded|semantics|math)$/.test(x.localName) && parts(x).length === 1) x = parts(x)[0]; return x; };
  const simple = (n) => /^(mn|mi|mtext)$/.test(bare(n).localName);
  const row = (kids) => {
    const out = [];
    for (let i = 0; i < kids.length; i++) {
      const k = bare(kids[i]), t = k.textContent, before = out.length ? out[out.length - 1] : '';
      // a minus sign with nothing before it is a negative number
      if (k.localName === 'mo' && /^[−-]$/.test(t) && (!before || RELATIONS.test(before))) { out.push('negative'); continue; }
      // d over dx
      if (k.localName === 'mfrac' && /^d$/.test(parts(k)[0].textContent) && /^d[a-z]$/.test(parts(k)[1].textContent)) { out.push(`the derivative with respect to ${parts(k)[1].textContent[1]} of`); continue; }
      // |x| is an absolute value when the bars come in a pair
      if (/^[|∣]$/.test(t)) {
        const j = kids.findIndex((x, m) => m > i && /^[|∣]$/.test(x.textContent));
        if (j > i + 1) { out.push(`the absolute value of ${row(kids.slice(i + 1, j))},`); i = j; continue; }
      }
      const w = say(k); if (w) out.push(w);
    }
    return out.join(' ');
  };
  const POWERS = { 2: 'squared', 3: 'cubed' };
  function power(n) {
    const t = n.textContent;
    if (t === '∘' || t === '°') return 'degrees';
    if (/^′+$/.test(t)) return ['prime', 'double prime', 'triple prime'][t.length - 1] || 'prime';
    if (POWERS[t]) return POWERS[t];
    return `to the power ${say(n)}${simple(n) || /^[−-]?[\da-z]+$/i.test(t) ? '' : ', end power,'}`;
  }
  const plain = (n) => n.textContent.replace(/[\u2061\u200b\s]/g, '');
  const big = (n) => ({ '∫': 'the integral', '∬': 'the double integral', '∮': 'the closed integral', '∑': 'the sum', '∏': 'the product', '⋃': 'the union', '⋂': 'the intersection' })[n.textContent];
  function say(n) {
    const k = parts(n), t = n.textContent;
    switch (n.localName) {
      case 'mn': return t;
      case 'mi': return IDS[t] || OPS[t] || t.replace(/[\u2061\u200b]/g, '');
      case 'mo': return /^[\u2061-\u2064\u200b\s]*$/.test(t) ? '' : t === ',' || t === ';' || t === '.' ? t : OPS[t] || t;
      case 'mtext': case 'ms': return t.replace(/\u00a0/g, ' ').trim();
      case 'mspace': return parseFloat(n.getAttribute('width')) >= 1 ? ',' : '';
      case 'mfrac':
        if (n.getAttribute('linethickness') === '0px') return `${say(k[0])} choose ${say(k[1])}`;
        return simple(k[0]) && simple(k[1]) ? `${say(k[0])} over ${say(k[1])}` : `the fraction ${say(k[0])}, over ${say(k[1])}, end fraction,`;
      case 'msqrt': { const x = row(k); return `the square root of ${x}${k.length === 1 && simple(k[0]) ? '' : ', end root,'}`; }
      case 'mroot': { const i = k[1].textContent; return `the ${i === '3' ? 'cube' : i === '4' ? 'fourth' : i === '5' ? 'fifth' : say(k[1]) + 'th'} root of ${say(k[0])}${simple(k[0]) ? '' : ', end root,'}`; }
      case 'msup': {
        if (/^(sin|cos|tan)$/.test(k[0].textContent) && /^[−-]1$/.test(k[1].textContent)) return `inverse ${say(k[0])}`;
        return `${say(k[0])} ${power(k[1])}`;
      }
      case 'msub': return big(k[0]) ? `${big(k[0])} over ${say(k[1])} of` : plain(k[0]) === 'log' ? `log base ${say(k[1])} of` : plain(k[0]) === 'lim' ? `the limit as ${say(k[1])} of` : `${say(k[0])} sub ${say(k[1])}`;
      case 'msubsup': case 'munderover':
        if (big(k[0])) return `${big(k[0])} from ${say(k[1])} to ${say(k[2])} of`;
        return `${say(k[0])} sub ${say(k[1])} ${power(k[2])}`;
      case 'munder': return plain(k[0]) === 'lim' ? `the limit as ${say(k[1])} of` : big(k[0]) ? `${big(k[0])} over ${say(k[1])} of` : `${say(k[0])} ${/^[_\u0332\u23df\u203e]/.test(k[1].textContent) ? '' : 'under ' + say(k[1])}`;
      case 'mover': { const a = k[1].textContent; return `${say(k[0])}${/^[ˉ‾¯\u203e_]$/.test(a) ? ' bar' : /^[\^ˆ]$/.test(a) ? ' hat' : /^[→⃗]$/.test(a) ? ' vector' : /^[˝´`¨]$/.test(a) ? '' : a === '˙' ? ' dot' : ' with ' + say(k[1]) + ' above'}`; }
      case 'mtable': { const rows = k.map((r) => parts(r).map(say).filter(Boolean).join(' ')).filter(Boolean); return rows.join('; '); }
      case 'menclose': return `crossed out ${row(k)}`;
      default: return row(k);
    }
  }
  function words(math) {
    return say(math).replace(/(\d) , (?=\d{3}\b)/g, '$1,').replace(/\s+([,;.])/g, '$1').replace(/([,;])(?:\s*[,;])+/g, '$1').replace(/, (?=(plus|minus|equals|times)\b)/g, ' ').replace('Erd o s', 'Erdős').replace(/[\s,;]+$/, '').replace(/\s+/g, ' ').trim();
  }
  // Typed math, such as 2(x - 3)^2, in words.
  function typed(t) {
    return t.replace(/\^\(([^()]+)\)/g, ' to the power $1 ').replace(/\^2(?!\d)/g, ' squared ').replace(/\^3(?!\d)/g, ' cubed ').replace(/\^/g, ' to the power ').replace(/\bsqrt\(/g, ' the square root of (').replace(/<=/g, ' is less than or equal to ').replace(/>=/g, ' is greater than or equal to ')
      .replace(/\*/g, ' times ').replace(/\//g, ' over ').replace(/</g, ' is less than ').replace(/>/g, ' is greater than ').replace(/=/g, ' equals ').replace(/\+/g, ' plus ').replace(/(^|[(=,:]|times|over|equals|than|to)\s*[-−]\s*(?=[\w(])/g, '$1 negative ').replace(/(\S)\s*[-−]\s*/g, '$1 minus ')
      .replace(/\(/g, ' open parenthesis ').replace(/\)/g, ' close parenthesis ').replace(/%/g, ' percent').replace(/(\d)([a-z])\b/g, '$1 $2').replace(/\s+([,;.])/g, '$1').replace(/\s+/g, ' ').trim();
  }
  // Words by default. A person who prefers to explore the math part by part, or in Nemeth braille, can switch to MathML.
  let asMathML = saved('bonelore.mathml') === '1';
  function voice(el) { if (asMathML) { el.removeAttribute('role'); el.removeAttribute('aria-label'); } else { el.setAttribute('role', 'img'); el.setAttribute('aria-label', el.dataset.say); } }
  if (window.katex && window.katex.render) {
    const draw = window.katex.render;
    window.katex.render = function (tex, el, opts) {
      const out = draw.call(this, tex, el, opts);
      try { const m = el.querySelector('math'), w = m && words(m); if (w) { el.dataset.say = w; voice(el); } } catch (e) { /* the MathML is still there */ }
      return out;
    };
  }

  /* ---------------- announcements ---------------- */
  let live = null, sayT = null;
  function announce(text) {
    if (!text || !live) return; live.textContent = ''; clearTimeout(sayT); sayT = setTimeout(() => { live.textContent = text; }, 120);
  }
  function heard(el) { // what a person would hear: spoken math in place of drawn math
    if (el.nodeType === 3) return el.textContent;
    if (el.nodeType !== 1 || el.getAttribute('aria-hidden') === 'true') return '';
    if (el.dataset.say) return ` ${el.dataset.say} `;
    return [...el.childNodes].map(heard).join('') + (/^(DIV|P|LI|H\d)$/.test(el.tagName) ? ' ' : '');
  }
  const clean = (t) => t.replace(/\s+/g, ' ').trim();

  /* ---------------- names and roles for what the pages build ---------------- */
  let ids = 0;
  const KEYS = { '^': 'Power', '√': 'Square root', '/': 'Divide', '(': 'Open parenthesis', ')': 'Close parenthesis', '=': 'Equals', '<': 'Less than', '>': 'Greater than', 'π': 'Pi', '%': 'Percent', ',': 'Comma', '+': 'Plus', '−': 'Minus', '×': 'Times', '÷': 'Divide', '⌫': 'Delete' };
  const ICONS = '#tabs a>span:first-child:not(:only-child),#hub a>span:first-child:not(:only-child),.subj .e,.gmode .ge,.demoji,.dchev,.wemj,.wemoji,.morelist a>span,.vtile .play,.tiles,.gconf,.open-hint-icon';
  const on = (el) => String(el.classList.contains('on'));
  function field(box) { // a label that sits beside its box, but was never tied to it
    if (/^(ptopic|q)$/.test(box.id) && box.labels.length) box.setAttribute('aria-label', clean(box.labels[0].textContent)); // the website hides these labels to save room
    if (box.type === 'hidden' || box.hidden || box.getAttribute('aria-label') || box.getAttribute('aria-labelledby') || (box.labels && box.labels.length)) return;
    if (box.id === 'myLine') return box.setAttribute('aria-label', 'Your next step');
    if (box.id === 'gExpr') return box.setAttribute('aria-label', 'Functions to graph, separated by semicolons');
    if (box.closest('.photo')) return box.setAttribute('aria-label', `Line ${all('.photo input').indexOf(box) + 1} from the photo`);
    let p = box.previousElementSibling; while (p && p.tagName !== 'LABEL' && !/^(INPUT|SELECT|TEXTAREA)$/.test(p.tagName)) p = p.previousElementSibling;
    if (p && p.tagName === 'LABEL' && !p.htmlFor) { if (!box.id) box.id = `a11y-f${++ids}`; p.htmlFor = box.id; }
    else if (box.placeholder) box.setAttribute('aria-label', box.placeholder);
  }
  const RULES = [
    [ICONS, (el) => el.setAttribute('aria-hidden', 'true')],
    ['input,select,textarea', field],
    ['.keys', (el) => { el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Math keys'); }],
    ['.keys button', (el) => { const n = KEYS[el.textContent.trim()]; if (n) el.setAttribute('aria-label', n); }],
    ['.chip[data-id],.chip[data-k],#calcChips .chip,.subj', (el) => el.setAttribute('aria-pressed', on(el))],
    ['ul.links,ol.steps,ul.tries,ol.timeline', (el) => el.setAttribute('role', 'list')], // Safari drops lists that do not have bullets
    ['a[target=_blank]', (el) => el.setAttribute('aria-describedby', 'a11yOut')],
    ['.gafter,#photoOut', (el) => el.setAttribute('role', 'status')],
    ['#tries,#mySteps', (el) => { el.setAttribute('aria-live', 'polite'); }],
    ['.tool .btn.sm', (el) => { const r = el.closest('.tool').lastElementChild; if (r && r.tagName === 'DIV' && !r.className) r.setAttribute('aria-live', 'polite'); }],
    ['.gladder', (el) => { const n = all('.rung', el), i = n.findIndex((x) => x.classList.contains('on')); el.setAttribute('role', 'img'); el.setAttribute('aria-label', `Level ${i + 1} of ${n.length}`); }],
    ['.dpips', (el) => el.setAttribute('role', 'img')],
    ['.gbig', squares],
    ['.chip code,#myProb code', (el) => { if (/[\^*/<>=()+]/.test(el.textContent)) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', typed(el.textContent)); } }],
    ['.proof .d>div', (el) => { if (!el.children.length && /[\^*/<>=]/.test(el.textContent)) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', typed(el.textContent)); } }],
    ['details.fold>summary,details.sub>summary,.view details:not(.step)>summary', heading],
    ['#crossOut .card>h3', (el) => el.setAttribute('aria-level', '2')],
    ['.foldall button', (el) => { const d = el.closest('details'), h = d ? $('summary b,summary', d) : $('h1', el.closest('.view')); if (h) el.setAttribute('aria-label', `${el.textContent.trim()}: ${clean(h.textContent)}`); }],
    ['#v-solve details table td:first-child', (el) => el.setAttribute('role', 'rowheader')],
    ['.tool table th', (el) => el.setAttribute('scope', el.cellIndex ? 'col' : 'row')],
    ['.gtimer', timer],
    ['canvas.plot', plotted],
    ['canvas.wcanvas', pattern],
    ['.duel', (el) => trap(el, () => $('.dmid button', el))],
    ['.bl-bar', (el) => { el.setAttribute('role', 'navigation'); el.setAttribute('aria-label', 'BrunchLore'); }],
    ['.crossnotice', (el) => el.setAttribute('tabindex', '0')],
  ];
  function heading(s) { // section titles are headings, so people can jump between them
    if ($('h1,h2,h3,h4,[role=heading]', s)) return;
    const w = doc.createElement('span'); w.className = 'a11yhead'; w.setAttribute('role', 'heading');
    let depth = 1; for (let d = s.parentElement; d; d = d.parentElement.closest('details')) { depth++; if (!d.parentElement) break; }
    w.setAttribute('aria-level', String(Math.min(6, depth))); w.append(...s.childNodes); s.append(w);
  }
  function squares(el) { // the daily result: a row of green and red squares
    if (!/[🟩🟥✅❌]/u.test(el.textContent)) return;
    const list = Array.from(el.textContent);
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', list.map((c) => (/[🟩✅]/u.test(c) ? 'right' : 'missed')).join(', '));
    if (set.nocolor) el.textContent = list.map((c) => ({ '🟩': '✅', '🟥': '❌' })[c] || c).join('');
  }
  function timer(bar) {
    bar.setAttribute('aria-hidden', 'true'); const sec = +bar.dataset.s || 0; if (sec < 20) return; let told = 0;
    const id = setInterval(() => {
      if (!bar.isConnected) return clearInterval(id);
      const left = parseFloat(bar.firstChild.style.width || '100') / 100 * sec;
      if (told < 1 && sec >= 60 && left <= 30) { told = 1; announce('30 seconds left'); } else if (told < 2 && left <= 10) { told = 2; announce('10 seconds left'); }
    }, 500);
  }

  /* ---------------- graphs and patterns ---------------- */
  const hint = 'Arrow keys move the graph. Plus and minus zoom. Zero starts over.';
  function describe(p) {
    const num = (v) => String(+(+v).toPrecision(4)), at = (fn, x) => { let y; try { y = fn(x); } catch (e) { y = NaN; } return isFinite(y) ? num(y) : 'undefined'; };
    const { v } = p, xs = [-1, -0.5, 0, 0.5, 1].map((k) => +(v.cx + k * v.sx).toPrecision(3));
    const names = ['orange', 'blue', 'green', 'brown'];
    return `Graph from x = ${num(v.cx - v.sx)} to ${num(v.cx + v.sx)}. ` + (p.points.length ? `Marked: ${p.points.map((q) => `(${num(q[0])}, ${num(q[1])})`).join(', ')}. ` : '') +
      p.fns.map((f, i) => `The ${names[i % 4]} line: ${xs.map((x) => `at x = ${x}, y = ${at(f.fn, x)}`).join('; ')}.`).join(' ');
  }
  function plotted(cv) {
    const p = cv.BLplot; if (!p || cv.dataset.a11y) return; cv.dataset.a11y = '1';
    cv.setAttribute('role', 'img'); cv.tabIndex = 0; const first = { ...p.v }, tell = () => cv.setAttribute('aria-label', describe(p)); tell();
    const act = (what) => {
      const v = p.v, sy = v.sy || v.sx * cv.clientHeight / (cv.clientWidth || 1);
      if (what === 'left') v.cx -= v.sx / 4; else if (what === 'right') v.cx += v.sx / 4; else if (what === 'up') v.cy += sy / 4; else if (what === 'down') v.cy -= sy / 4;
      else if (what === 'reset') Object.assign(v, first); else { const k = what === 'in' ? 0.7 : 1 / 0.7; v.sx *= k; if (v.sy) v.sy *= k; }
      p.draw(); tell();
    };
    const MOVES = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', '+': 'in', '=': 'in', '-': 'out', '_': 'out', 0: 'reset' };
    cv.addEventListener('keydown', (e) => { const m = MOVES[e.key]; if (!m || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); act(m); announce(`x from ${+(p.v.cx - p.v.sx).toPrecision(3)} to ${+(p.v.cx + p.v.sx).toPrecision(3)}`); });
    // The same moves as buttons, for people who do not drag or pinch. They show when one is reached, or when a switch or voice is in use.
    const old = cv.nextElementSibling; if (old && old.classList.contains('a11y-moves')) old.remove();
    const bar = doc.createElement('div'); bar.className = 'a11y-moves noprint'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Move the graph');
    [['Zoom in', 'in'], ['Zoom out', 'out'], ['Left', 'left'], ['Right', 'right'], ['Up', 'up'], ['Down', 'down'], ['Start over', 'reset']].forEach(([t, m]) => { const b = doc.createElement('button'); b.type = 'button'; b.className = 'btn sm ghost'; b.textContent = t; b.addEventListener('click', () => { act(m); announce(`x from ${+(p.v.cx - p.v.sx).toPrecision(3)} to ${+(p.v.cx + p.v.sx).toPrecision(3)}`); }); bar.append(b); });
    cv.after(bar); cv.setAttribute('aria-describedby', 'a11yGraph');
  }
  function pattern(cv) { // Wonders: the caption under a picture describes it, and the zooming one also works from a keyboard
    const cap = cv.nextElementSibling; if (cap) { if (!cap.id) cap.id = `a11y-c${++ids}`; cv.setAttribute('aria-describedby', cap.id); const r = cv.parentElement.querySelector('input[type=range]'); if (r) r.setAttribute('aria-describedby', cap.id); }
    if (!/Mandelbrot/i.test(cv.getAttribute('aria-label') || '') || cv.tabIndex === 0) return;
    cv.tabIndex = 0; cv.setAttribute('role', 'button');
    cv.addEventListener('keydown', (e) => {
      if (!/^(Enter| |Escape|0)$/.test(e.key)) return; e.preventDefault();
      const r = cv.getBoundingClientRect(), hit = () => cv.dispatchEvent(new MouseEvent('click', { clientX: r.left + r.width * 0.42, clientY: r.top + r.height / 2 }));
      hit(); if (/^(Escape|0)$/.test(e.key)) hit(); setTimeout(() => announce(cap && cap.textContent), 350);
    });
  }

  /* ---------------- keyboard, focus and windows on top of the page ---------------- */
  let last = null; // the control used last, so focus can go back to it when its part of the page is drawn again
  const nameOf = (el) => el.getAttribute('aria-label') || clean(el.textContent);
  function used(e) { const el = e.target.closest && e.target.closest('button,select,a,summary'); if (el) last = { el, name: nameOf(el), tag: el.tagName, choice: el.classList.contains('gch'), at: Date.now(), box: el.closest('#gameBox') }; }
  doc.addEventListener('click', used, true); doc.addEventListener('change', used, true);
  const shown = (el) => el && el.getClientRects().length > 0;
  function focusOn(el) { if (!el) return; if (el.tabIndex < 0) el.tabIndex = -1; el.focus({ preventScroll: true }); }
  function keepPlace() {
    if (!last || last.el.isConnected || Date.now() - last.at > 2500) return;
    const l = last; last = null; if (doc.activeElement && doc.activeElement !== doc.body) return;
    const duel = $('.duel'), area = duel || l.box || $('.view.on') || doc;
    const same = !l.choice && l.tag !== 'SELECT' && all('button,summary', area).find((x) => shown(x) && !x.disabled && nameOf(x) === l.name);
    if (same && !/^(Next|Again|Play again|Start)/.test(l.name)) return focusOn(same);
    if (l.box) focusOn([...all('.gq,h2,summary,.dhead', area)].find(shown));
  }
  let trapped = null, back = null;
  function trap(box, closer) { // a window over the page keeps the keyboard and screen reader inside until it closes
    trapped = { box, closer }; back = last && last.el;
    [...doc.body.children].forEach((x) => { if (x !== box && x !== live && !x.inert && !/^(SCRIPT|STYLE)$/.test(x.tagName)) { x.inert = true; x.dataset.a11yInert = '1'; } });
    setTimeout(() => { if (trapped && trapped.box === box && !box.contains(doc.activeElement)) focusOn($('button,.dhead', box)); }, 30);
  }
  function untrap() {
    if (!trapped || (trapped.box.isConnected && !trapped.box.hidden)) return; trapped = null;
    all('[data-a11y-inert]').forEach((x) => { x.inert = false; delete x.dataset.a11yInert; });
    if (back && back.isConnected) focusOn(back); else focusOn([...all('.view.on h1,.view.on [role=heading]')].find(shown)); back = null;
  }
  doc.addEventListener('keydown', (e) => {
    if (/^(Tab|Arrow|Home|End)/.test(e.key) && !root.classList.contains('a11y-keys')) { root.classList.add('a11y-keys'); scrollers(); }
    if (trapped && e.key === 'Escape' && trapped.closer) { const b = trapped.closer(); if (b) b.click(); }
    if (trapped && e.key === 'Tab') {
      const f = all('button,a[href],input,select,textarea,[tabindex="0"]', trapped.box).filter((x) => shown(x) && !x.disabled); if (!f.length) return;
      const i = f.indexOf(doc.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    }
    const tab = e.target.closest && e.target.closest('[role=tab]');
    if (tab && /^(Arrow(Left|Right)|Home|End)$/.test(e.key)) { const l = all('[role=tab]', tab.parentElement), i = l.indexOf(tab), n = e.key === 'Home' ? 0 : e.key === 'End' ? l.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length; e.preventDefault(); l[n].click(); l[n].focus(); }
  }, true);
  doc.addEventListener('pointerdown', () => root.classList.remove('a11y-keys'), true);
  function scrollers() { // math wider than the screen can be reached and moved with the arrow keys
    all('.steps .m,.answer .v,.peq,.weq,.eqbig,.gtex,.pane .prob,.meq,.sb,.plist').forEach((x) => { if (x.scrollWidth > x.clientWidth + 2 || x.scrollHeight > x.clientHeight + 2) { x.tabIndex = 0; if (!x.getAttribute('role')) { x.setAttribute('role', 'group'); x.setAttribute('aria-label', 'Scrolls'); } } });
  }
  doc.addEventListener('toggle', () => { if (root.classList.contains('a11y-keys')) scrollers(); }, true);

  function tabs() {
    all('.seg').forEach((seg) => all('button[data-t]', seg).forEach((b) => {
      const pane = doc.getElementById(b.dataset.t), sel = b.classList.contains('on'); b.id = b.id || `a11y-t-${b.dataset.t}`;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(sel)); b.setAttribute('aria-controls', b.dataset.t); b.tabIndex = sel ? 0 : -1;
      if (pane) { pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', b.id); }
    }));
    all('.seg').forEach((seg) => { if (seg.getAttribute('role') === 'tablist' && !seg.getAttribute('aria-label')) seg.setAttribute('aria-label', 'Sections'); });
    all('#tabs a').forEach((a) => { if (a.classList.contains('on')) a.setAttribute('aria-current', a.dataset.v === (doc.querySelector('.view.on') || { id: '' }).id.slice(2) ? 'page' : 'true'); else a.removeAttribute('aria-current'); });
  }
  const homeTitle = doc.title;
  function opened(move) { // a new page: say so, and start reading at its title
    tabs(); const v = $('.view.on'); if (!v) return; const h = [...all('h1,[role=heading]', v)].find(shown) || $('h1', v), name = $('h1', v);
    doc.title = v.id === 'v-solve' || !name ? homeTitle : `${clean(name.textContent)}: BoneLore`;
    if (move && !trapped && !/^#solve=/.test(location.hash)) focusOn(h);
  }

  /* ---------------- settings on the device ---------------- */
  const set = { scale: 1, nocolor: false, solid: false, bold: false, assist: false };
  const media = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
  const still = () => media('(prefers-reduced-motion: reduce)');
  function textScale() { // The text size chosen in the phone's settings. The app sends its own.
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    const t = doc.createElement('div'); t.style.cssText = 'position:absolute;visibility:hidden;' + (apple ? 'font:-apple-system-body' : 'width:calc(1000px*env(preferred-text-scale,1))'); root.append(t);
    // Safari gives a font size (17 is the usual one). Chrome on Android gives the scale itself (index.html asks for it with the text-scale meta tag), and 1 where the browser already enlarges the page.
    const s = apple ? parseFloat(getComputedStyle(t).fontSize) / 17 : parseFloat(getComputedStyle(t).width) / 1000; t.remove(); return s || 1;
  }
  // A phone zoomed to 200% or more leaves less than 300 points across, so the page uses the one-column layout made for large text.
  const tight = () => window.innerWidth < 300;
  function settings(from) {
    Object.assign(set, from || {});
    const s = Math.min(3.2, from && from.scale ? from.scale : window.BL_A11Y ? set.scale : textScale()); set.scale = s > 1.02 ? s : 1;
    const small = tight(); root.classList.toggle('a11y-tight', small);
    root.classList.toggle('bigtext', set.scale > 1 || small); root.classList.toggle('hugetext', set.scale >= 1.5 || small);
    if (set.scale > 1 || small) root.style.setProperty('--fs', set.scale.toFixed(3)); else root.style.removeProperty('--fs');
    root.style.fontSize = s < 0.98 && !small ? '16px' : ''; // a smaller text size on the phone keeps the usual look
    ['nocolor', 'solid', 'bold', 'assist'].forEach((k) => root.classList.toggle('a11y-' + k, !!set[k]));
    window.dispatchEvent(new Event('resize')); // graphs draw again with the new sizes
  }
  const into = Element.prototype.scrollIntoView, to = window.scrollTo;
  Element.prototype.scrollIntoView = function (o) { return into.call(this, o && typeof o === 'object' && still() ? { ...o, behavior: 'auto' } : o); };
  window.scrollTo = function (...a) { return a.length === 1 && typeof a[0] === 'object' && still() ? to.call(window, { ...a[0], behavior: 'auto' }) : to.apply(window, a); };

  window.BLA11y = {
    settings, announce, words, typed,
    plot(canvas, v, fns, points, draw) { canvas.BLplot = { v, fns, points, draw }; delete canvas.dataset.a11y; if (canvas.isConnected) plotted(canvas); },
    get text() { return Math.min(2, set.scale); }, // canvas text grows too
    get dashes() { return set.nocolor || media('(prefers-contrast: more)') || media('(forced-colors: active)'); },
  };

  /* ---------------- watch the page ---------------- */
  function dress(el) { if (el.nodeType !== 1) return; RULES.forEach(([sel, fn]) => { if (el.matches(sel)) fn(el); all(sel, el).forEach(fn); }); }
  // The page also makes a worksheet by itself when it opens. Only one that a person asked for is announced.
  let asked = 0; doc.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#wsMake')) asked = Date.now(); }, true);
  function changed(list) {
    const fresh = new Set();
    list.forEach((m) => {
      if (m.type === 'childList') m.addedNodes.forEach((n) => { if (n.nodeType === 1 && n.isConnected && !n.closest('.katex,.a11yhead')) fresh.add(n); });
      else {
        const t = m.target;
        if (t.matches('.chip[data-id],.chip[data-k],#calcChips .chip,.subj')) t.setAttribute('aria-pressed', on(t));
        else if (t.matches('.gch.right,.gch.wrong') && !$('.a11y-hide', t)) { const s = doc.createElement('span'); s.className = 'a11y-hide'; s.textContent = t.classList.contains('right') ? ', right answer' : ', not this one'; t.append(s); if (last && last.el === t && !t.closest('.duel') && !$('.gafter', t.closest('.card,.dcard') || doc) && !t.closest('.dcard')) announce(t.classList.contains('right') ? 'Right!' : 'Not quite.'); }
        else if (t.matches('#exSteps li') && !t.classList.contains('hidden') && /\bhidden\b/.test(m.oldValue || '')) announce(clean(heard(t)));
        else if (t.id === 'welcome') { if (!t.hidden) trap(t); }
        else if (t.matches('.wpage.on')) { const h = $('h2', t); if (h) { if (!h.id) h.id = `a11y-w${++ids}`; $('#welcome').setAttribute('aria-labelledby', h.id); announce(clean(heard(t))); } }
        else if (t.matches('.seg button')) tabs();
      }
    });
    fresh.forEach((n) => {
      dress(n);
      if (n.parentElement && n.parentElement.id === 'out') {
        if (n.matches('.answer')) { const a = $('.v', n), k = all('#out .stepscard ol.steps>li').length; announce(`Answer: ${clean(heard(a))}.${k ? ` ${k} step${k === 1 ? '' : 's'} below.` : ''}`); }
        else if ($('.err', n)) announce(clean(heard(n)));
      }
      if (n.matches('.keypage') && Date.now() - asked < 3000) announce(`Your worksheet is ready, with ${all('.sheetlist>li').length} problems.`);
      if (n.matches('.err') && !n.closest('#out')) announce(clean(n.textContent));
      if (last && root.classList.contains('a11y-keys') && last.choice && n.closest('.gafter')) { const b = $('.gafter .btn'); if (b) b.focus({ preventScroll: true }); }
    });
    untrap(); keepPlace();
    if (trapped && trapped.box.isConnected && !trapped.box.contains(doc.activeElement)) focusOn(all('.gq,.dhead,h2,button', trapped.box).find(shown));
  }
  function start() {
    live = doc.createElement('div'); live.className = 'a11y-hide'; live.setAttribute('role', 'status'); live.id = 'a11yLive';
    const notes = doc.createElement('div'); notes.hidden = true; notes.innerHTML = '<span id="a11yOut">Opens outside BoneLore</span><span id="a11yGraph"></span>'; notes.lastChild.textContent = hint;
    const skip = doc.createElement('div'); skip.className = 'a11y-skip noprint'; skip.setAttribute('role', 'region'); skip.setAttribute('aria-label', 'Reading help');
    const b1 = doc.createElement('button'), b2 = doc.createElement('button'); b1.type = b2.type = 'button'; b1.className = b2.className = 'btn sm'; b1.textContent = 'Skip to the page';
    const label = () => { b2.textContent = asMathML ? 'Math is read as MathML. Change to words' : 'Math is read as words. Change to MathML'; }; label();
    b1.addEventListener('click', () => { const h = [...all('.view.on h1,.view.on [role=heading],main h1')].find(shown); focusOn(h || $('main')); });
    b2.addEventListener('click', () => { asMathML = !asMathML; saved('bonelore.mathml', asMathML ? '1' : '0'); all('[data-say]').forEach(voice); label(); });
    skip.append(b1, b2); doc.body.prepend(skip); doc.body.append(live, notes);
    const nav = $('#tabs'); if (nav) nav.setAttribute('aria-label', 'Main');
    // Increase Contrast needs to know which look is showing: the app follows the device, and the website is always dark.
    const look = () => { const c = getComputedStyle(root).getPropertyValue('--bg').trim().match(/[0-9a-f]{2}/gi) || []; root.classList.toggle('a11y-dark', c.length > 2 && c.slice(0, 3).reduce((t, x) => t + parseInt(x, 16), 0) < 384); };
    look(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', look);
    dress(doc.body); settings(window.BL_A11Y);
    new MutationObserver(changed).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'], attributeOldValue: true });
    window.addEventListener('hashchange', () => setTimeout(() => opened(true), 40)); setTimeout(() => opened(false), 60);
    doc.addEventListener('visibilitychange', () => { if (!doc.hidden && !window.BL_A11Y) { const was = set.scale, now = textScale(); if (Math.abs(now - was) > 0.02 && (now > 1.02 || was > 1)) settings(); } });
    window.addEventListener('resize', () => { if (tight() !== root.classList.contains('a11y-tight')) settings(); });
    const w = $('#welcome'); if (w && !w.hidden) trap(w);
  }
  start();
})();
