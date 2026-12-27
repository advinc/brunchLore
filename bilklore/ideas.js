// The "More" tab. Each tool draws into the box it is given and returns an optional clean-up function.
// Labels are plain descriptions, not product names.
(function () {
  'use strict';
  var UI = window.TMUI, el = UI.el, native = UI.native;
  var GROUP = { TAKEN: 'Taken', CLOSE: 'Close', CLEAR: 'Not found' };   // never "Clear": a register search isn't legal clearance
  function note(t) { return el('p', { class: 'note', text: t }); }
  function btn(t, on, cls) { return el('button', { type: 'button', class: cls || 'big', text: t, on: on }); }
  function pill(g) { return el('span', { class: 'pill ' + g, text: GROUP[g] || g }); }
  // The label stays in sight while someone types. Put field.box on the page, not the field.
  function field(label, id) { var i = el('input', { type: 'text', id: id, class: 'field', autocapitalize: 'words', spellcheck: 'false' }); i.box = el('label', { class: 'named' }, [el('span', { text: label }), i]); return i; }
  // What a screen reader hears when an answer appears, and where the keyboard goes when what was pressed is gone.
  function tell(t) { UI.tell(t); return note(t); }
  function land(n) { n.setAttribute('tabindex', '-1'); n.focus({ preventScroll: true }); }
  function onEnter(input, go) { input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } }); }
  function line(name, sub) { var p = el('span', { class: 'pill', text: '…', 'aria-label': 'Checking', role: 'img' }); return { li: el('li', {}, [el('button', { type: 'button', class: 'link', on: function () { UI.checkName(name); } }, [el('span', { class: 'who' }, [el('b', { text: name }), sub ? el('small', { text: sub }) : null]), p])]), pill: p }; }
  var UNCHECKED = 'Not checked';
  async function fill(row, name) {
    try { var r = await TM.check(name, UI.classes()); row.pill.replaceWith(row.pill = pill(r.group)); return r; }
    catch (e) { row.pill.replaceWith(row.pill = el('span', { class: 'pill', text: UNCHECKED })); return null; }
  }

  // 1. Voices, cafe noise, and the spellings people may hear.
  var SWAPS = [[/ph/, 'f'], [/f/, 'ph'], [/ck/, 'k'], [/k/, 'c'], [/c(?![eiyhk])/, 'k'], [/qu/, 'kw'], [/s$/, 'z'], [/z/, 's'], [/x/, 'cks'], [/oo/, 'u'], [/ee/, 'ea'], [/ea/, 'ee'], [/ie/, 'y'], [/y$/, 'ie'],
    [/er$/, 'a'], [/v/, 'b'], [/b/, 'p'], [/d/, 't'], [/t(?!h)/, 'd'], [/m/, 'n'], [/n/, 'm'], [/th/, 'f'], [/g(?!h)/, 'k'], [/l/, 'r'], [/sh/, 'ch'], [/ai/, 'ay'], [/ou/, 'ow']];
  function heardAs(name) {
    var n = TM.normalize(name), seen = {}; seen[n] = 1;
    return SWAPS.map(function (s) { return n.replace(s[0], s[1]); }).filter(function (v) { return !seen[v] && (seen[v] = 1); }).slice(0, 8);
  }
  function aloud(box) {
    var name = field('Name to say', 'aloudName'), res = el('div'), noise = null, ctx = null, cafe = false;
    name.value = UI.last.name || '';
    function stopNoise() { if (noise) { noise.stop(); noise = null; } }
    function startNoise() {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
      var b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = b.getChannelData(0), low = 0;
      for (var i = 0; i < d.length; i++) { low = low * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = low * 5 * (0.7 + 0.3 * Math.sin(i / 9000)); if (Math.random() < 0.00002) for (var j = 0; j < 900 && i + j < d.length; j++) d[i + j] += 0.15 * Math.sin(j * 0.55) * Math.exp(-j / 160); }
      noise = ctx.createBufferSource(); noise.buffer = b; noise.loop = true; noise.connect(ctx.destination); noise.start();
    }
    function speak(voice) {
      if (!name.value.trim()) { name.focus(); return; }
      if (cafe && !noise) startNoise();
      if (native && native.speak) { native.post({ type: 'speak', text: name.value, lang: voice.lang }); setTimeout(stopNoise, 3500); return; }
      speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(name.value); if (voice.name) u.voice = voice; u.lang = voice.lang; u.rate = 0.95; u.onend = stopNoise; speechSynthesis.speak(u);
    }
    var row = el('div', { class: 'outs' });
    function voices() {
      var all = native && native.speak ? ['en-US', 'en-GB', 'en-AU', 'en-IN'].map(function (l) { return { lang: l }; }) : window.speechSynthesis ? speechSynthesis.getVoices() : [], got = {};
      var names = new Intl.DisplayNames(['en'], { type: 'region' });
      row.replaceChildren.apply(row, all.filter(function (v) { var l = v.lang.replace('_', '-'); return /^en-[A-Z]{2}$/.test(l) && !got[l] && (got[l] = 1); }).slice(0, 7).map(function (v) { return btn(names.of(v.lang.slice(-2)), function () { speak(v); }, ''); }));
      if (!row.children.length) row.append(note('This browser has nothing to speak with. The spellings below still work.'));
    }
    voices(); if (window.speechSynthesis) speechSynthesis.onvoiceschanged = voices;
    var mix = btn('Cafe noise: off', function () { cafe = !cafe; this.textContent = 'Cafe noise: ' + (cafe ? 'on' : 'off'); UI.tell(this.textContent); if (!cafe) stopNoise(); });
    function spell() {
      if (!TM.normalize(name.value)) return;
      var ul = el('ul', { class: 'rows' });
      heardAs(name.value).forEach(function (v) { var r = line(v); ul.append(r.li); fill(r, v); });
      res.replaceChildren(el('h2', { text: 'What people may write down' }), ul);
    }
    name.addEventListener('change', spell);
    box.append(name.box, el('h2', { text: 'Hear it in' }), row, mix, res); spell();
    return function () { stopNoise(); if (ctx) ctx.close(); if (window.speechSynthesis) { speechSynthesis.cancel(); speechSynthesis.onvoiceschanged = null; } };
  }

  // 2. Talk freely. Short phrases and anything after "called" are taken as names.
  function namesIn(text) {
    return String(text).split(/[,.;?!]|\b(?:or maybe|or|and then|and maybe|how about|what about|maybe)\b/i).map(function (p) {
      var cue = p.match(/\b(?:called|named|name it|call it|name is|call this)\s+(.+)/i);
      p = (cue ? cue[1] : p).trim().replace(/^(?:(?:um+|uh+|like|so|okay|ok|well|then|i like|let's try|something like|the name)\s+)+/i, '').replace(/\s+(?:um+|uh+|yeah|no|maybe)$/i, '');
      return p && (cue || p.split(/\s+/).length <= 3) ? p.split(/\s+/).slice(0, 4).join(' ') : '';
    }).filter(function (p) { return TM.normalize(p).length > 2; });
  }
  function talk(box) {
    var ul = el('ul', { class: 'rows' }), seen = {}, lead = note('Press the microphone and think out loud. Short phrases, and anything after “called”, get checked as you go. Press it again to stop.');
    box.append.apply(box, [lead, UI.mic('Speak'), ul].filter(Boolean));
    UI.flow(function (text) {
      namesIn(text).forEach(function (n) { var k = TM.normalize(n); if (seen[k]) return; seen[k] = 1; var r = line(n); ul.prepend(r.li); fill(r, n).then(function () { UI.tell(n + ': ' + r.pill.textContent); }); });
    });
    return function () { UI.flow(null); };
  }

  // 3. A drawn shape is matched with simple outlines, and live logos described with that word appear beside it.
  function poly(p, n) { var out = []; for (var i = 0; i < p.length - 1; i++) for (var k = 0; k < (n || 12); k++) out.push([p[i][0] + (p[i + 1][0] - p[i][0]) * k / (n || 12), p[i][1] + (p[i + 1][1] - p[i][1]) * k / (n || 12)]); out.push(p[p.length - 1]); return out; }
  function curve(f, a, b) { var out = []; for (var i = 0; i <= 60; i++) out.push(f(a + (b - a) * i / 60)); return out; }
  var P2 = Math.PI * 2, circle = function (x, y, r) { return curve(function (t) { return [x + r * Math.cos(t), y + r * Math.sin(t)]; }, 0, P2); };
  var SHAPES = {
    circle: circle(0, 0, 1), triangle: poly([[0, -1], [1, 1], [-1, 1], [0, -1]]), square: poly([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]), diamond: poly([[0, -1.3], [0.9, 0], [0, 1.3], [-0.9, 0], [0, -1.3]]),
    star: poly(Array.from({ length: 11 }, function (_, i) { var r = i % 2 ? 0.42 : 1, a = i * Math.PI / 5 - Math.PI / 2; return [r * Math.cos(a), r * Math.sin(a)]; }), 6),
    heart: curve(function (t) { return [16 * Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }, 0, P2),
    moon: curve(function (t) { return [Math.cos(t), Math.sin(t)]; }, 0.9, P2 - 0.9).concat(curve(function (t) { return [0.35 + 0.78 * Math.cos(t), 0.78 * Math.sin(t)]; }, P2 - 1.25, 1.25)),
    arrow: poly([[-1, 0], [1, 0], [0.45, -0.5], [1, 0], [0.45, 0.5]], 14), cross: poly([[0, -1], [0, 1]], 30).concat(poly([[-0.75, -0.3], [0.75, -0.3]], 24)), house: poly([[-1, 1], [-1, -0.1], [0, -1], [1, -0.1], [1, 1], [-1, 1]]),
    drop: curve(function (t) { return [0.75 * Math.sin(t) * Math.pow(Math.sin(t / 2), 1.5), -Math.cos(t)]; }, 0, P2), crown: poly([[-1, 0.7], [-1, -0.6], [-0.5, 0], [0, -0.8], [0.5, 0], [1, -0.6], [1, 0.7], [-1, 0.7]], 8),
    lightning: poly([[0.3, -1], [-0.5, 0.15], [0.1, 0.1], [-0.3, 1], [0.6, -0.2], [0, -0.15], [0.3, -1]], 10), leaf: curve(function (t) { return [t, -Math.sin((t + 1) * Math.PI / 2) * 0.55]; }, -1, 1).concat(curve(function (t) { return [t, Math.sin((t + 1) * Math.PI / 2) * 0.55]; }, 1, -1), poly([[-1, 0], [1, 0]], 30)),
    fish: curve(function (t) { return [t, -0.55 * Math.sqrt(Math.max(0, 1 - t * t))]; }, 0.75, -1).concat(curve(function (t) { return [t, 0.55 * Math.sqrt(Math.max(0, 1 - t * t))]; }, -1, 0.75), poly([[0.75, 0.36], [1.3, -0.5], [1.3, 0.5], [0.75, -0.36]], 14)),
    flower: curve(function (t) { var r = 0.7 + 0.3 * Math.cos(5 * t); return [r * Math.cos(t), r * Math.sin(t)]; }, 0, P2).concat(circle(0, 0, 0.25)), smile: circle(0, 0, 1).concat(circle(-0.35, -0.25, 0.08), circle(0.35, -0.25, 0.08), curve(function (t) { return [0.55 * Math.cos(t), 0.1 + 0.45 * Math.sin(t)]; }, 0.3, Math.PI - 0.3)),
    mountain: poly([[-1, 0.7], [-0.35, -0.6], [0.1, 0.2], [0.45, -0.25], [1, 0.7]], 16), spiral: curve(function (t) { return [t * Math.cos(t), t * Math.sin(t)]; }, 0.3, P2 * 2.6)
  };
  function cloud(strokes) {
    var N = 48, len = 0, pts = [];
    strokes.forEach(function (s) { for (var i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); });
    var step = len / N, need = 0; if (!len) return null;
    strokes.forEach(function (s) { for (var i = 1; i < s.length; i++) { var a = s[i - 1], b = s[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), at = need; while (at < d) { pts.push([a[0] + (b[0] - a[0]) * at / d, a[1] + (b[1] - a[1]) * at / d]); at += step; } need = at - d; } });
    pts = pts.slice(0, N); while (pts.length < N) pts.push(pts[pts.length - 1]);
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys);
    var size = Math.max(Math.max.apply(null, xs) - x0, Math.max.apply(null, ys) - y0) || 1;
    pts = pts.map(function (p) { return [(p[0] - x0) / size, (p[1] - y0) / size]; });
    var cx = pts.reduce(function (s, p) { return s + p[0]; }, 0) / N, cy = pts.reduce(function (s, p) { return s + p[1]; }, 0) / N;
    return pts.map(function (p) { return [p[0] - cx, p[1] - cy]; });
  }
  function far(a, b) { return a.reduce(function (s, p) { var m = 9; b.forEach(function (q) { var d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < m) m = d; }); return s + m; }, 0) / a.length; }
  var templates = null;
  function guess(strokes) {
    var c = cloud(strokes); if (!c) return [];
    // The moon is tried both ways round, since people draw either.
    if (!templates) { templates = []; Object.keys(SHAPES).forEach(function (k) { [SHAPES[k]].concat(k === 'moon' || k === 'fish' || k === 'arrow' ? [SHAPES[k].map(function (p) { return [-p[0], p[1]]; })] : []).forEach(function (s) { templates.push([k, cloud([s])]); }); }); }
    var best = {};
    templates.forEach(function (t) { var d = far(c, t[1]) + far(t[1], c); if (!(t[0] in best) || d < best[t[0]]) best[t[0]] = d; });
    return Object.keys(best).sort(function (a, b) { return best[a] - best[b]; }).filter(function (k) { return best[k] < 0.2; }).slice(0, 3);
  }
  function draw(box) {
    var c = el('canvas', { class: 'pad', width: 640, height: 440, role: 'img', 'aria-label': 'Drawing pad. Typing what the shape is, below, does the same.' }), g = c.getContext('2d'), strokes = [], now = null, tm = 0, turn = 0;
    var words = field('Or type what it is: cat, moon', 'drawWords'), chips = el('div', { class: 'uses', role: 'group', 'aria-label': 'What the drawing looks like' }), res = el('div');
    g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#0B0B0C';
    function at(e) { var r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; }
    function paint() { g.clearRect(0, 0, c.width, c.height); strokes.forEach(function (s) { g.beginPath(); s.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); }); }
    c.addEventListener('pointerdown', function (e) { c.setPointerCapture(e.pointerId); now = [at(e)]; strokes.push(now); });
    c.addEventListener('pointermove', function (e) { if (!now) return; now.push(at(e)); paint(); clearTimeout(tm); tm = setTimeout(look, 250); });
    c.addEventListener('pointerup', function () { now = null; clearTimeout(tm); tm = setTimeout(look, 100); });
    c.addEventListener('pointercancel', function () { now = null; });
    function look() {
      var g2 = guess(strokes);
      chips.replaceChildren.apply(chips, g2.map(function (w, i) { return el('button', { type: 'button', 'aria-pressed': !i, text: w, on: function () { chips.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === this); }, this); show([w]); } }); }));
      UI.last.picture = c.toDataURL('image/png'); UI.last.pictureWords = g2[0] || '';
      if (g2.length) show([g2[0]]); else if (strokes.length) res.replaceChildren(note('Keep drawing, or type what it is.'));
    }
    async function show(ts) {
      var me = ++turn; if (!ts.length) return;
      try { var r = await TM.pictures(ts); } catch (e) { if (me === turn) res.replaceChildren(note(UI.whyNot(e))); return; }
      if (me === turn) {
        var t = r.hits.length ? 'Live logos with ' + ts.join(', ') : 'Nothing live is described with ' + ts.join(', ');
        UI.tell(t); res.replaceChildren(el('h2', { text: t }), UI.logos(r.hits.slice(0, 24)));
      }
    }
    words.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { UI.last.pictureWords = words.value; show(TM.terms(words.value)); }, 350); });
    box.append(note('Draw one simple shape. Logos that mention the same shape show up as you go.'), c, el('div', { class: 'outs' }, [btn('Undo', function () { strokes.pop(); paint(); look(); }, ''), btn('Start over', function () { strokes = []; paint(); chips.replaceChildren(); res.replaceChildren(); UI.tell('The drawing is empty'); }, '')]), chips, words.box, res);
  }

  // 4. One picture with the name, the logo, the tune and today's answer.
  function tag(box) {
    var L = UI.last, name = field('Name on the tag', 'tagName'), res = el('div'); name.value = L.name || '';
    async function make() {
      if (!TM.normalize(name.value)) { name.focus(); return; }
      res.replaceChildren(tell('Checking…'));
      var words = TM.terms(L.pictureWords || ''), r, pics = null, tune = null;
      try {
        r = await TM.check(name.value, UI.classes());
        if (r.partial) throw { code: 'partial' };   // a tag gets kept, so it waits for the whole list
        if (words.length) pics = await TM.pictures(words);
        if (L.notes && L.notes.length > 2) tune = (await TM.sounds()).filter(function (s) { return TM.notesInText(s[7]).some(function (n) { return TM.tuneScore(L.notes, n) >= 0.7; }); }).length;
      } catch (e) { res.replaceChildren(tell(UI.whyNot(e))); return; }
      var c = el('canvas', { width: 900, height: 1200 }), g = c.getContext('2d'), F = '-apple-system, "Segoe UI", Roboto, Arial, sans-serif', S = 'ui-serif, "New York", Georgia, "Noto Serif", serif', plate = { TAKEN: ['#0B0B0C', '#FFFFFF'], CLOSE: ['#D9B65A', '#0B0B0C'], CLEAR: ['#FFFFFF', '#0B0B0C'] }[r.group];
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(240, 40); g.lineTo(660, 40); g.lineTo(860, 230); g.lineTo(860, 1120); g.quadraticCurveTo(860, 1160, 820, 1160); g.lineTo(80, 1160); g.quadraticCurveTo(40, 1160, 40, 1120); g.lineTo(40, 230); g.closePath(); g.fill(); g.lineWidth = 8; g.lineWidth = 5; g.strokeStyle = '#D9B65A'; g.stroke();
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(450, 125, 30, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(450, 125, 36, 0, 7); g.stroke();
      g.textAlign = 'center'; g.fillStyle = '#0B0B0C'; var size = 96; do { g.font = '600 ' + size + 'px ' + S; size -= 4; } while (g.measureText(name.value).width > 740 && size > 30); g.fillText(name.value, 450, 300);
      if (L.picture) { var im = new Image(); await new Promise(function (ok) { im.onload = im.onerror = ok; im.src = L.picture; }); if (im.width) { var k = Math.min(520 / im.width, 380 / im.height); g.drawImage(im, 450 - im.width * k / 2, 540 - im.height * k / 2, im.width * k, im.height * k); } }
      g.font = '600 76px ' + S; var w = g.measureText(GROUP[r.group]).width; g.fillStyle = plate[0]; g.strokeStyle = r.group === 'CLEAR' ? '#7F848D' : plate[0]; g.lineWidth = 3; g.beginPath(); g.roundRect(450 - w / 2 - 44, 750, w + 88, 116, 10); g.fill(); g.stroke(); g.fillStyle = plate[1]; g.fillText(GROUP[r.group], 450, 834);
      g.fillStyle = '#0B0B0C'; g.font = '600 32px ' + F; var y = 930;
      ['Name checked on the US register', pics ? pics.hits.length.toLocaleString() + ' live logos mention ' + words.join(', ') : '', tune !== null ? (tune ? tune + ' sound marks come close to the tune' : 'Nothing close to the tune') + ' (' + L.notes.slice(0, 8).map(TM.noteName).join(' ') + ')' : '', new Date().toLocaleDateString(undefined, { dateStyle: 'long' })].filter(Boolean).forEach(function (t) { var s = 32; do { g.font = '600 ' + s-- + 'px ' + F; } while (g.measureText(t).width > 760); g.fillText(t, 450, y); y += 46; });
      g.font = '500 24px ' + F; g.fillStyle = '#5C5F66'; g.fillText('A register search, not legal clearance', 450, 1130);
      var url = c.toDataURL('image/png'); UI.tell('The tag is ready. ' + name.value + ': ' + GROUP[r.group]);
      res.replaceChildren(el('img', { src: url, class: 'tag', alt: 'Tag for ' + name.value + ': ' + GROUP[r.group] }), native && native.share ? btn('Share the tag', function () { native.post({ type: 'share', data: url.split(',')[1], name: 'tag.png' }); }) : note('Press and hold the tag to save it. On a computer, right-click it.'));
    }
    onEnter(name, make);
    box.append(name.box, note([L.picture ? 'Your last picture goes on it.' : 'Add a picture in the Picture tab first if you want one on it.', L.notes && L.notes.length > 2 ? 'So does the tune you hummed.' : 'Hum in the Jingle tab first to add a tune.'].join(' ')), btn('Make the tag', make), res);
  }

  // 5. Friends rate names without seeing the answers, then everything is shown at once.
  function vote(box) {
    var names = [], scores = {}, voter = 0;
    function setup() {
      var f = field('Add a name', 'voteName'), ul = el('ul', { class: 'rows' });
      function draw() { ul.replaceChildren.apply(ul, names.map(function (n, i) { return el('li', {}, [el('button', { type: 'button', class: 'link', 'aria-label': 'Remove ' + n, on: function () { names.splice(i, 1); draw(); UI.tell(n + ' removed'); f.focus(); } }, [el('span', { class: 'who' }, [el('b', { text: n })]), el('span', { class: 'note', text: 'Remove' })])]); })); }
      function add() { f.value.split(',').forEach(function (n) { n = n.trim(); if (TM.normalize(n) && names.indexOf(n) < 0 && names.length < 8) names.push(n); }); f.value = ''; draw(); if (names.length) UI.tell(names.length + (names.length === 1 ? ' name: ' : ' names: ') + names.join(', ')); f.focus(); }
      var go = btn('Start voting', function () { if (f.value) add(); if (names.length > 1) round(); else f.focus(); }); onEnter(f, add);
      box.replaceChildren(note('Add two to eight names. Pass the phone around: everyone gives stars, and the trademark answers stay hidden until the end.'), f.box, btn('Add', add, 'more'), ul, go); draw();
    }
    function round() {
      voter++; var mine = {}, done = btn('Done, show the results', function () { save(); reveal(); }), next = btn('Pass to the next friend', function () { save(); round(); });
      function save() { names.forEach(function (n) { scores[n] = (scores[n] || 0) + (mine[n] || 0); }); }
      box.replaceChildren.apply(box, [el('h2', { text: 'Friend ' + voter })].concat(names.map(function (n) {
        var row = el('div', { class: 'stars', role: 'group', 'aria-label': 'Stars for ' + n });
        for (var i = 1; i <= 5; i++) (function (k) { row.append(el('button', { type: 'button', 'aria-label': k + (k === 1 ? ' star' : ' stars'), 'aria-pressed': 'false', text: '☆', on: function () { mine[n] = k; row.querySelectorAll('button').forEach(function (b, j) { b.classList.toggle('lit', j < k); b.textContent = j < k ? '★' : '☆'; b.setAttribute('aria-pressed', j === k - 1); }); } })); })(i);
        return el('div', { class: 'ballot' }, [el('b', { text: n }), row]);
      }), [next, done])); land(box.firstChild);
    }
    async function reveal() {
      box.replaceChildren(tell('Checking…')); land(box.firstChild);
      var all = await Promise.all(names.map(function (n) { return TM.check(n, UI.classes()).catch(function () { return null; }); }));
      var order = names.map(function (n, i) { return { n: n, s: scores[n] || 0, g: all[i] && all[i].group }; }).sort(function (a, b) { return b.s - a.s; });
      var win = order.filter(function (o) { return o.g === 'CLEAR'; })[0], ul = el('ul', { class: 'rows' });
      order.forEach(function (o) { var l = line(o.n, o.s + ' stars from ' + voter + (voter === 1 ? ' friend' : ' friends')); l.pill.replaceWith(o.g ? pill(o.g) : el('span', { class: 'pill', text: UNCHECKED })); ul.append(l.li); });
      box.replaceChildren(el('div', { class: 'verdict ' + (win ? 'CLEAR' : 'CLOSE') }, [el('h2', { class: 'ink hit', text: win ? win.n : 'Keep thinking' }), el('p', { text: win ? 'The best loved name that we didn’t find on the US list. That isn’t legal clearance.' : order.some(function (o) { return !o.g; }) ? 'Some names couldn’t be checked, so the winner can’t be named yet.' : 'Every one of these has a match or something close on the US list.' })]), ul, btn('Play again', function () { names = []; scores = {}; voter = 0; setup(); land(box.firstChild); })); land(box.firstChild);
    }
    setup();
  }

  // 6. Words that belong to living peoples. Also shown on the Name tab when one turns up.
  var GENERAL = 'This is the name of a living people. Ask them before using it to sell something, and credit them if they agree.';
  var PEOPLES = [
    [['navajo', 'dine'], 'The Navajo Nation owns registered NAVAJO marks. It sued Urban Outfitters over products using the name in 2012, and they settled in 2016.', 'https://www.navajo-nsn.gov/'],
    [['cherokee'], 'The Cherokee people. In 2021 the Principal Chief of the Cherokee Nation asked Jeep to stop using the name on cars.', 'https://www.cherokee.org/'],
    [['zia'], 'The Zia sun symbol is sacred to the Pueblo of Zia in New Mexico, which asks people to request permission before using it.', 'https://www.uspto.gov/trademarks/laws/native-american-tribal-insignia'],
    [['maasai', 'masai'], 'The Maasai people of Kenya and Tanzania. A Maasai-led effort asks companies that use the name and patterns to get a license.', 'https://www.wipo.int/tk/en/'],
    [['maori', 'haka', 'ta moko'], 'Māori words and designs carry family and tribal meaning. New Zealand’s Haka Ka Mate Attribution Act 2014 protects credit for the haka Ka Mate.', 'https://www.iponz.govt.nz/'],
    [['aloha'], 'A Hawaiian word with deep meaning. In 2018 a Chicago restaurant chain drew protests after telling Hawaiian-owned shops to stop using it in their names.', ''],
    [['kimono'], 'In 2019 Kim Kardashian renamed a clothing line first called Kimono after the mayor of Kyoto and many others objected.', ''],
    [['mola', 'guna', 'kuna'], 'Molas are made by the Guna people of Panama, where a law passed in 2000 protects Indigenous designs.', ''],
    [['harris tweed'], 'Only cloth woven by islanders at their homes in Scotland’s Outer Hebrides can use this name. An Act of Parliament from 1993 protects it.', 'https://www.harristweed.org/']
  ].concat(['hopi', 'zuni', 'apache', 'lakota', 'dakota', 'sioux', 'cheyenne', 'comanche', 'mohawk', 'seminole', 'choctaw', 'chickasaw', 'ojibwe', 'iroquois', 'haudenosaunee', 'shoshone', 'inuit', 'yupik', 'sami', 'ainu', 'zulu', 'yoruba', 'ashanti', 'samburu', 'tuareg', 'quechua', 'aymara', 'mapuche', 'maya', 'zapotec', 'otomi', 'huichol', 'taino', 'samoan', 'tongan', 'hmong', 'romani'].map(function (w) { return [[w], GENERAL, '']; }));
  function whose(name) { var n = ' ' + TM.normalize(name) + ' '; return PEOPLES.filter(function (p) { return p[0].some(function (w) { return n.indexOf(' ' + w + ' ') >= 0 || n.indexOf(' ' + w + 's ') >= 0; }); }); }
  UI.whose = function (name) {
    var got = whose(name); if (!got.length) return null;
    return el('section', { class: 'care' }, [el('h2', { text: 'This word belongs to someone' })].concat(got.map(function (p) { return el('p', {}, [document.createTextNode(p[1] + ' '), p[2] ? UI.link(p[2], { text: 'Read more' }) : null]); })));
  };
  function words(box) {
    var f = field('Name, word or pattern', 'whoseWord'), res = el('div'); f.value = UI.last.name || '';
    function go() { var one = UI.whose(f.value); UI.tell(one ? one.textContent : ''); res.replaceChildren(!TM.normalize(f.value) ? '' : one || tell('This word isn’t in the short list here. That doesn’t mean it is free of meaning, so ask people who would know.')); }
    f.addEventListener('input', go);
    box.append(f.box, res, note('In the US it is against the law to sell something in a way that falsely suggests Native Americans made it (the Indian Arts and Crafts Act).'), UI.link('https://www.uspto.gov/trademarks/laws/native-american-tribal-insignia', { class: 'more', text: 'Tribal insignia on file with the USPTO' })); go();
  }

  // 8. Names kept on this device only, because the person asked to wait for them.
  var KEY = 'waiting';
  function kept() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function keep(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { return false; } }
  function ymd(s, years, months) { return new Date(+s.slice(0, 4) + years, +s.slice(4, 6) - 1 + (months || 0), +s.slice(6)); }
  // Owners file between years 5 and 6, then before every 10th year, each with six more months for a fee.
  function due(row, now) {
    if (row[2] !== 'R' || !/^\d{8}$/.test(row[7])) return null;
    for (var i = 0, y = 6; i < 20; i++, y = i * 10) if (ymd(row[7], y, 6) > now) return { by: ymd(row[7], y), last: ymd(row[7], y, 6) };
    return null;
  }
  function when(d) { return d.toLocaleDateString(undefined, { dateStyle: 'medium' }); }
  function wait(box) {
    var f = field('Name to wait for', 'waitName'), ul = el('ul', { class: 'rows' }), msg = el('div'); f.value = UI.last.name || '';
    async function add() {
      var n = f.value.trim(); if (!TM.normalize(n)) return;
      var all = kept(); if (!all.some(function (w) { return TM.normalize(w.name) === TM.normalize(n); })) all.push({ name: n, live: null });
      if (!keep(all)) { msg.replaceChildren(note('This browser doesn’t let the page keep a list.')); return; }
      f.value = ''; draw(); UI.tell('Waiting for ' + n);
    }
    async function draw() {
      var all = kept(), now = new Date();
      ul.replaceChildren(); msg.replaceChildren();
      all.forEach(async function (w) {
        var l = line(w.name, 'Checking…'), sub = l.li.querySelector('small');
        l.li.append(btn('Stop waiting', function () { keep(kept().filter(function (x) { return x.name !== w.name; })); draw(); UI.tell('Stopped waiting for ' + w.name); f.focus(); }, 'more in')); ul.append(l.li);
        var r = await fill(l, w.name); if (!r) { sub.textContent = 'This couldn’t be checked right now.'; return; }
        var live = r.live.filter(function (h) { return h.close >= 3; }), ids = live.map(function (h) { return h.row[1]; }), t = [], d = live[0] && due(live[0].row, now);
        if (w.live) { var gone = w.live.filter(function (i) { return ids.indexOf(i) < 0; }).length, fresh = ids.filter(function (i) { return w.live.indexOf(i) < 0; }).length; if (gone) t.push(gone + ' closed since last time.'); if (fresh) t.push(fresh + ' new since last time.'); }
        if (!live.length) t.push('Nothing live is the same or nearly the same now.');
        else if (live[0].row[2] === 'P') t.push('Still pending.');
        else if (d) { t.push('Owner has to file by ' + when(d.by) + ', or by ' + when(d.last) + ' for an extra fee. If they don’t, it can be cancelled.'); if (native && native.remind) native.post({ type: 'remind', id: String(live[0].row[1]), at: d.last.getTime() + 864e5, title: w.name, body: 'The last filing date for this trademark has passed. Check whether it is still live.' }); }
        sub.textContent = t.join(' ');
        var a = kept(); a.forEach(function (x) { if (x.name === w.name) x.live = ids; }); keep(a);
      });
      if (!all.length) msg.replaceChildren(note('Nothing here yet.'));
    }
    onEnter(f, add);
    box.append(note('Park a taken name here. Each time you open this page it checks what changed and when the owner has to file next. This list stays on this device.'), f.box, btn('Wait for it', add), ul, msg); draw();
  }

  // 9. Photo of a label: the phone reads the words, then the brand is checked.
  function label(box) {
    var pic = el('input', { type: 'file', accept: 'image/*', capture: 'environment', id: 'labelFile' }), f = field('Brand on the label', 'labelName'), res = el('div');
    async function go() {
      if (!TM.normalize(f.value)) return;
      res.replaceChildren(tell('Checking…'));
      try { var r = await TM.check(f.value, []); } catch (e) { res.replaceChildren(tell(UI.whyNot(e))); return; }
      var same = r.hits.filter(function (h) { return h.close === 4; }), live = same.filter(function (h) { return h.live; });
      res.replaceChildren.apply(res, [el('div', { class: 'verdict ' + (live.length ? 'CLEAR' : 'D') }, [el('h2', { class: 'ink hit', text: live.length ? 'Still active' : same.length ? 'Closed' : 'Not on the list' }), el('p', { text: live.length ? 'This brand name is live on the US register. That doesn’t prove the item is real.' : same.length ? 'This brand name was filed and is no longer active, which can happen with vintage labels.' : 'This exact name isn’t on the US register. It may be spelled another way or registered somewhere else.' })]), UI.list('Who filed it', same, 5)].filter(Boolean)); UI.tell(f.value + ': ' + res.firstChild.textContent.replace(/(active|Closed|list)(This)/, '$1. $2'));
    }
    pic.addEventListener('change', function () {
      if (!this.files[0]) return;
      if (!(native && native.ocr)) { res.replaceChildren(tell('Type the brand you see. This version can’t read it from the picture.')); f.focus(); return; }
      res.replaceChildren(tell('Reading…'));
      UI.read(this.files[0], function (w) { if (w) { f.value = w; go(); } else res.replaceChildren(tell('I couldn’t read any words. Type the brand instead.')); });
    });
    onEnter(f, go); f.addEventListener('change', go);
    box.append(el('label', { class: 'pick' }, [el('span', { text: 'Take a picture of a label' }), pic]), f.box, res);
  }

  // 10. Real marks picked at random from the list, mixed with blends that aren't on it.
  function game(box) {
    var right = 0, asked = 0;
    function any(a) { return a[Math.floor(Math.random() * a.length)]; }
    function fuse(a, b) { a = TM.normalize(a).split(' ')[0]; b = TM.normalize(b).split(' ').pop(); return (a.slice(0, Math.ceil(a.length * 0.6)) + b.slice(Math.floor(b.length / 2))).toUpperCase(); }
    async function some() {
      for (var i = 0; i < 25; i++) { var rows = (await TM.randomRows()).filter(function (r) { return r[2] === 'R' && /^[A-Z' ]{6,24}$/.test(r[0]); }); if (rows.length) return any(rows); }
      throw new Error('empty');
    }
    async function next() {
      box.replaceChildren(tell('Picking one…')); if (asked) land(box.firstChild);
      var real = Math.random() < 0.5, name, row = null;
      try {
        row = await some(); name = row[0];
        if (!real) { var other = await some(); name = fuse(row[0], other[0]); if (name.length < 5 || (await TM.check(name, [])).same) real = true, name = row[0]; }
      } catch (e) { box.replaceChildren(tell(UI.whyNot(e))); return; }
      function answer(said) {
        asked++; if (said === real) right++;
        box.replaceChildren.apply(box, [el('div', { class: 'verdict ' + (said === real ? 'CLEAR' : 'TAKEN') }, [el('h2', { class: 'ink hit', text: said === real ? 'Right' : 'Not this time' }), el('p', { text: name + (real ? ' is a real registered trademark.' : ' is made up.') })]), real ? UI.list('The mark', [row], 1) : null, note('You have ' + right + ' of ' + asked + ' right.'), btn('Next', next)].filter(Boolean)); land(box.firstChild);
      }
      box.replaceChildren(el('p', { class: 'odd', text: name }), el('div', { class: 'outs mid' }, [btn('Real', function () { answer(true); }, ''), btn('Made up', function () { answer(false); }, '')])); UI.tell(''); land(box.firstChild);
    }
    next();
  }

  // New words made from the person's own words. Only ones that come back clear are shown.
  function blends(name) {
    var w = TM.normalize(name).split(' ').filter(function (x) { return x.length > 2; }), out = [], seen = {};
    if (w.length === 1) w = [w[0].slice(0, Math.ceil(w[0].length / 2)), w[0].slice(Math.floor(w[0].length / 2))];
    var ends = ['ova', 'ettle', 'imo', 'andra', 'oon', 'ivo', 'ellow', 'umi', 'abel', 'orra', 'ish', 'enna'];
    function add(s) { s = s.replace(/(.)\1\1+/g, '$1$1'); if (s.length > 4 && s.length < 13 && /[aeiouy]/.test(s) && !/[^aeiouy]{4}/.test(s) && !seen[s] && w.indexOf(s) < 0) { seen[s] = 1; out.push(s[0].toUpperCase() + s.slice(1)); } }
    w.forEach(function (a) { w.forEach(function (b) { if (a !== b) for (var i = 2; i <= a.length - 1; i++) for (var j = 1; j <= b.length - 2; j++) if (/[aeiouy]/.test(a[i - 1]) !== /[aeiouy]/.test(b[j])) add(a.slice(0, i) + b.slice(j)); }); });
    w.forEach(function (a) { var stem = a.replace(/[aeiouy]+$/, ''); ends.forEach(function (e) { add(stem.slice(0, 5) + e); }); });
    return out;
  }
  function more(box) {
    var f = field('Words you like: moon pocket', 'blendWords'), ul = el('ul', { class: 'rows' }), msg = el('div'), turn = 0; f.value = UI.last.name || '';
    async function go() {
      var me = ++turn, all = blends(f.value).sort(function () { return Math.random() - 0.5; }), got = 0; ul.replaceChildren(); if (!all.length) return;
      msg.replaceChildren(tell('Checking…'));
      for (var i = 0; i < all.length && i < 60 && got < 8; i++) {
        try { var r = await TM.check(all[i], UI.classes()); } catch (e) { msg.replaceChildren(tell(UI.whyNot(e))); return; }
        if (me !== turn) return;
        if (r.group === 'CLEAR' && !whose(all[i]).length) { got++; var l = line(all[i]); l.pill.replaceWith(pill('CLEAR')); ul.append(l.li); }
      }
      UI.tell(got ? got + (got === 1 ? ' name' : ' names') + ' we didn’t find on the US list' : 'Every idea had a match or something close');
      msg.replaceChildren(note(got ? 'We didn’t find these on the US list. That isn’t legal clearance. Tap one to look at stores, the web, domains and social pages.' : 'Every idea had a match or something close. Try other words.'));
    }
    onEnter(f, go);
    box.append(note('Blends your words into new ones and shows only those we don’t find on the US list.'), f.box, btn('Make some', go), ul, msg);
  }

  // Pet names and word origins share two files that are only loaded when one of these tools opens.
  var loading = {};
  function load(file) {
    return loading[file] = loading[file] || new Promise(function (ok, no) {
      var s = el('script', { src: file }); s.onload = ok; s.onerror = function () { delete loading[file]; s.remove(); no(new Error(file)); }; document.head.append(s);
    });
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function chips(label, names, chosen, on) {
    var box = el('div', { class: 'uses', role: 'group', 'aria-label': label });
    names.forEach(function (n) { box.append(el('button', { type: 'button', 'aria-pressed': n === chosen, text: n, on: function () { box.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === this); }, this); on(n); } })); });
    return box;
  }

  // 11. Pet names with where each comes from. Your own words are blended in when there are any.
  function petNames(pets, kind, feel, mine, used, n) {
    var pool = feel === 'Any feel' ? Object.keys(pets.feels).reduce(function (a, k) { return a.concat(pets.feels[k]); }, []) : pets.feels[feel];
    var fresh = function (a) { var f = shuffle(a).filter(function (r) { return !used[r.name]; }); return f; };
    var own = mine ? fresh(blends(mine).map(function (b) { return { name: b, from: 'Made from your words' }; })).slice(0, 3) : [];
    var out = own.concat(fresh(pets.kinds[kind] || []).slice(0, 2)), rest = fresh(pool);
    while (out.length < n && rest.length) { var r = rest.pop(); if (!out.some(function (o) { return o.name === r.name; })) out.push(r); }
    out.forEach(function (r) { used[r.name] = 1; });
    // One gets a grand title, for fun.
    var at = own.length + Math.floor(Math.random() * Math.max(1, out.length - own.length));
    return shuffle(out.map(function (r, i) { return i === at ? { name: pets.titles[Math.floor(Math.random() * pets.titles.length)] + ' ' + r.name, from: r.from } : r; }));
  }
  function pet(box) {
    var gone = false, kind = 'Any pet', feel = 'Any feel', used = {};
    box.append(note('Opening…'));
    load('names.js').then(function () {
      if (gone) return;
      var pets = window.TM_PETS, f = field('Your words, if you like: Sam, beach', 'petWords'), ul = el('ul', { class: 'rows' }), told = false;
      function go() {
        var got = petNames(pets, kind, feel, f.value, used, 8);
        if (got.length < 4) { used = {}; got = petNames(pets, kind, feel, f.value, used, 8); }
        ul.replaceChildren.apply(ul, got.map(function (r) { return el('li', {}, [el('button', { type: 'button', class: 'link', on: function () { UI.checkName(r.name); } }, [el('span', { class: 'who' }, [el('b', { text: r.name }), el('small', { text: r.from })]), el('span', { class: 'pill', text: 'Check' })])]); })); if (told) UI.tell('New names: ' + got.map(function (r) { return r.name; }).join(', ')); told = true;
      }
      f.addEventListener('change', go); onEnter(f, go);
      box.replaceChildren(chips('Kind of pet', ['Any pet'].concat(Object.keys(pets.kinds)), kind, function (k) { kind = k; used = {}; go(); }), chips('Feel', ['Any feel'].concat(Object.keys(pets.feels)), feel, function (k) { feel = k; used = {}; go(); }), f.box, btn('More names', go), ul,
        note('Your pet can have any name you love, even a registered one. Tap a name to check it if you plan to sell things under it.')); go();
    }, function () { if (!gone) box.replaceChildren(note('The names couldn’t be opened. Try again.')); });
    return function () { gone = true; };
  }

  // 12. Where a word comes from. Everything is on the device, so the word isn't sent.
  function originsOf(dict, newer) {
    // The file is one long string, so a word is found by searching for its line instead of building a big table.
    function get(w) {
      if (Object.prototype.hasOwnProperty.call(newer, w)) return { word: w, notes: [newer[w]], newer: true };
      var at = ('\n' + w + '\t'), i = dict.indexOf(at); if (i < 0 && dict.indexOf(w + '\t') === 0) i = -1; else if (i < 0) return null;
      var end = dict.indexOf('\n', i + 1); return { word: w, notes: dict.slice(i + at.length, end < 0 ? undefined : end).split('\t') };
    }
    // moons, baked, saltiest: try the plain word.
    function stem(w) {
      var tries = [];
      [[/ies$/, 'y'], [/(?:es|s)$/, ''], [/s$/, ''], [/ied$/, 'y'], [/(.)\1(?:ed|ing|er|est|y)$/, '$1'], [/(?:ed|ing|er|est|y)$/, ''], [/(?:ed|ing|er|est|y)$/, 'e'], [/i(?:er|est|ly|ness)$/, 'y'], [/(?:ly|ness|less|ful|ish)$/, '']].forEach(function (r) { var t = w.replace(r[0], r[1]); if (t !== w && t.length > 2) tries.push(t); });
      for (var i = 0; i < tries.length; i++) { var g = get(tries[i]); if (g) return g; }
      return null;
    }
    // sunflower, or a made-up name like moonpocket: two words side by side, the most even split first.
    function split(w) {
      var cuts = []; for (var i = 3; i <= w.length - 3; i++) cuts.push(i);
      cuts.sort(function (a, b) { return Math.abs(a - w.length / 2) - Math.abs(b - w.length / 2); });
      for (var k = 0; k < cuts.length; k++) { var a = get(w.slice(0, cuts[k])), b = a && (get(w.slice(cuts[k])) || stem(w.slice(cuts[k]))); if (a && b) return [a, b]; }
      return null;
    }
    return function (text) {
      var words = String(text).replace(/([a-zà-þ])([A-Z])/g, '$1 $2').toLowerCase().replace(/[’`]/g, "'").split(/[^a-zà-þ'-]+/).filter(Boolean).slice(0, 6);
      return words.map(function (w) {
        var g = get(w) || get(w.replace(/['-]/g, '')) || get(w.replace(/'s$/, '')); if (g) return { word: w, parts: [g] };
        g = stem(w); if (g) return { word: w, parts: [g], from: g.word };
        var two = split(w); return two ? { word: w, parts: two, split: true } : { word: w, parts: [] };
      });
    };
  }
  function related(notes, has) {
    var out = [];
    notes.join(' ').replace(/\b(?:See|see|Compare|compare)\s+([^.;)]*)/g, function (_, s) { (s.match(/\b[A-Z][a-zà-þ]+/g) || []).forEach(function (w) { w = w.toLowerCase(); if (out.indexOf(w) < 0 && has(w)) out.push(w); }); return ''; });
    return out.slice(0, 8);
  }
  function origin(box) {
    var gone = false;
    box.append(note('Opening…'));
    Promise.all([load('names.js'), load('origins.js')]).then(function () {
      if (gone) return;
      var look = originsOf(window.TM_ORIGINS, window.TM_NEWER), f = field('Any word or name: moon, sandwich', 'originWord'), res = el('div'), tm = 0;
      var has = function (w) { var r = look(w)[0]; return !!r && r.parts.length === 1 && r.parts[0].word === w; };
      function show(w) { f.value = w; go(); }
      function go() {
        clearTimeout(tm); var got = look(f.value);
        res.replaceChildren.apply(res, got.map(function (g) {
          var kids = [el('h2', { text: g.word })];
          if (g.split) kids.push(note('We don’t have this as one word. It could be ' + g.parts[0].word + ' and ' + g.parts[1].word + '. That is a guess from the spelling.'));
          else if (g.from) kids.push(note('We don’t have this form, so here is the closest one: ' + g.from + '.'));
          if (!g.parts.length) kids.push(note('We don’t know where this one comes from. It may be made up, a person’s or place name, or too new.'));
          g.parts.forEach(function (p) {
            if (g.split) kids.push(el('h3', { text: p.word }));
            p.notes.forEach(function (t) { kids.push(el('p', { text: t })); });
            if (p.newer) return;
            if (p.notes.length > 1) kids.push(note('These are different words, or different uses, with one spelling.'));
            var rel = related(p.notes, has).filter(function (w) { return w !== p.word; });
            if (rel.length) kids.push(el('div', { class: 'uses', role: 'group', 'aria-label': 'Related words' }, rel.map(function (w) { return el('button', { type: 'button', text: w, on: function () { show(w); } }); })));
          });
          kids.push(UI.whose(g.word), UI.link('https://en.wiktionary.org/wiki/' + encodeURIComponent(g.word), { class: 'more', text: 'Look up “' + g.word + '” on Wiktionary' }), UI.books(g.word));
          return el('section', { class: 'origin' }, kids);
        }));
        UI.tell(got.map(function (g) { return g.word + ': ' + (g.parts.length ? g.parts.map(function (p) { return p.notes[0]; }).join(' ') : 'We don’t know where this one comes from.'); }).join(' '));
        if (got.length) res.append(note('From Webster’s dictionary of 1913, plus our own notes on newer words. Some of its ideas have been revised since. […] and … mark letters missing from our copy. The links send the word to those sites.'));
      }
      f.setAttribute('autocapitalize', 'none'); f.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(go, 350); }); onEnter(f, go);
      box.replaceChildren.apply(box, [note('Type a word, or press the microphone and say it.'), f.box, UI.mic('Speak'), res].filter(Boolean)); f.value = UI.last.name || ''; go();
      UI.flow(function (t) { show(String(t).trim().replace(/[.?!]+$/, '')); });
    }, function () { if (!gone) box.replaceChildren(note('The word list couldn’t be opened. Try again.')); });
    return function () { gone = true; UI.flow(null); };
  }

  UI.tools = [
    ['Check while I talk', 'Think out loud and see each name’s answer', talk],
    ['Say it aloud', 'Hear it in other accents and see how people may spell it', aloud],
    ['Draw a logo', 'Live logos with the same shape show up as you draw', draw],
    ['New names we don’t find on the list', 'Blends your words and drops anything taken or close', more],
    ['Word origins', 'Where a word comes from', origin],
    ['Pet names', 'Ideas for any animal, with what each name means', pet],
    ['Let friends vote', 'Stars first, trademark answers after', vote],
    ['Make a tag', 'Name, picture and tune with today’s answer', tag],
    ['Wait for a name', 'See when a taken name may open up', wait],
    ['Read a label', 'Is the brand on this label still active?', label],
    ['Whose word is it?', 'Words that belong to living peoples', words],
    ['Real or made up?', 'Guess which odd name is a real trademark', game]
  ];
  if (typeof module !== 'undefined') module.exports = null;
  UI.test = { namesIn: namesIn, guess: guess, SHAPES: SHAPES, blends: blends, due: due, heardAs: heardAs, whose: whose, petNames: petNames, originsOf: originsOf, related: related };
  UI.start();
})();
