/* ButterLore "Cook on the fly": tap what's in the pan and get a step plan with heat, minutes,
   timers and how to tell it's done. Uses kitchen-knowledge.json (same file as the iPhone app).
   Runs in this browser only; nothing is sent anywhere. */
(function (root) {
  'use strict';
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function clean(t) {
    t = ' ' + String(t).toLowerCase() + ' ';
    [['meet', 'meat'], ['begetable', 'vegetable'], ['chiken', 'chicken'], ['sauting', 'sauteing'], ['simmiering', 'simmering'],
     ['tomatos', 'tomatoes'], ['seasings', 'seasonings'], ['creol ', 'creole ']].forEach(function (p) { t = t.split(p[0]).join(p[1]); });
    return t;
  }
  function has(t, w) { return new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(t); }
  function bestBy(list, keysOf, text) {
    var t = clean(text), best = null, len = 0;
    list.forEach(function (x) { keysOf(x).forEach(function (k) { if (has(t, k) && k.length > len) { best = x; len = k.length; } }); });
    return best;
  }
  function minutesIn(text) {
    var re = /(\d+(?:\.\d+)?)\s*(?:(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*)?(min|minute|minutes|hr|hrs|hour|hours)\b/gi, m, out = [];
    while ((m = re.exec(text))) { var v = parseFloat(m[1]); var mins = Math.round(/^h/i.test(m[3]) ? v * 60 : v); if (mins >= 1 && mins <= 300 && out.indexOf(mins) < 0) out.push(mins); }
    return out.slice(0, 3);
  }

  function KB(data) {
    var kb = data;
    kb.protein = function (t) { return bestBy(kb.proteins, function (p) { return p.aliases; }, t); };
    kb.fix = function (t) { return bestBy(kb.fixes, function (f) { return f.keywords; }, t); };
    kb.finishIn = function (t) { return bestBy(kb.finishes, function (f) { return f.keywords; }, t); };
    kb.finishById = function (id) { return kb.finishes.filter(function (f) { return f.id === id; })[0]; };
    kb.side = function (id) { return kb.sides.filter(function (s) { return s.id === id; })[0]; };
    kb.veg = function (t) {
      var tt = clean(t), out = [];
      kb.vegetables.forEach(function (v) { v.names.forEach(function (n) {
        if (has(tt, n) && !out.some(function (o) { return o.name.indexOf(n) === 0 || n.indexOf(o.name) === 0; })) out.push({ name: n, veg: v });
      }); });
      return out;
    };
    return kb;
  }

  function autoStyle(goal, have) {
    var h = have.map(function (x) { return x.toLowerCase(); }), H = function (x) { return h.indexOf(x) >= 0; };
    if (goal === 'tortillas') return 'taco';
    if (goal === 'soup') return 'soup';
    if (H('creole seasoning')) return 'creole';
    if (H('coconut milk') || H('curry powder')) return 'curry';
    if (H('soy sauce') && goal === 'rice') return 'stirfry';
    var tom = H('canned tomatoes') || H('tomato sauce');
    if ((H('cream') || H('milk')) && !tom) return 'creamy';
    if (tom) return goal === 'pasta' ? 'tomato' : 'creole';
    return goal === 'pasta' ? 'creamy' : 'gravy';
  }

  /* Same rules as OnTheFly.plan in the iPhone app. */
  function plan(kb, o) {
    var p = kb.proteins.filter(function (x) { return x.id === o.protein; })[0] || null;
    var finish = kb.finishById(o.style === 'auto' ? autoStyle(o.goal, o.have) : o.style) || kb.finishes[0];
    var steps = [], seafood = p && (p.id === 'shrimp' || p.id === 'fish');
    if (o.goal === 'rice' && !o.riceGoing) { var r = kb.side('rice'); steps.push({ heat: '', min: r.min, text: 'Start the rice first. ' + r.text }); }
    if (o.goal === 'pasta') steps.push({ heat: 'high', min: 0, text: 'Put the pasta water on. ' + kb.side('pasta').text });
    if (o.stage === 'raw' && p && !seafood) steps.push({ heat: 'medium-high', min: minutesIn(p.sear)[0] || 0, text: 'Brown the ' + p.name.toLowerCase() + ': ' + p.sear + ' It can finish in the sauce later.' });
    if (o.stage === 'raw' || o.stage === 'browning') {
      var picked = []; o.veg.forEach(function (n) { var f = kb.veg(n)[0]; if (f) picked.push(f); });
      ['hard', 'medium', 'soft', 'aromatic'].forEach(function (g) {
        var inG = picked.filter(function (x) { return x.veg.group === g; }); if (!inG.length) return;
        steps.push({ heat: g === 'aromatic' ? 'medium' : 'medium-high', min: minutesIn(inG[0].veg.cook)[0] || 0, text: 'Add the ' + inG.map(function (x) { return x.name; }).join(', ') + ': ' + inG[0].veg.cook });
      });
    }
    var fs = finish.steps.slice();
    if (finish.id === 'stirfry' && (o.stage === 'cooked' || !p)) fs.shift();
    var sauce = fs.map(function (s) { return { heat: s.heat === 'off' ? '' : s.heat, min: s.min, text: s.text }; });
    var longest = 0; sauce.forEach(function (s, i) { if (s.min > sauce[longest].min) longest = i; });
    if (p && o.stage !== 'cooked') {
      var note = seafood ? { heat: 'medium-low', min: 4, text: 'Seafood goes in at the end: ' + p.finish + ' ' + p.done }
        : p.id === 'beef-stew' ? { heat: 'low', min: 90, text: 'Tough cut: keep the lid on and let it go low and slow. ' + p.finish }
        : { heat: 'medium-low', min: 0, text: 'The meat finishes cooking in this simmer. ' + p.finish + ' Check: ' + p.done };
      sauce.splice(Math.min(longest + 1, sauce.length), 0, note);
    }
    steps = steps.concat(sauce);
    var done = []; if (p) done.push('Meat: ' + p.done); done.push('Sauce: ' + finish.done);
    return { title: finish.name + (o.goal === 'rice' ? ' over rice' : ''), steps: steps, done: done, needs: finish.needs };
  }

  /* Answer a typed "what's happening" note straight from the data. */
  function quick(kb, text) {
    var parts = [], f = kb.fix(text), p = kb.protein(text);
    if (f) parts.push('<b>' + esc(f.problem) + ':</b> ' + esc(f.fix));
    if (p && (!f || f.id === 'undercooked')) parts.push('<b>' + esc(p.name) + '.</b> Finish it: ' + esc(p.finish) + ' <b>Done when:</b> ' + esc(p.done) + (p.rest ? ' Rest ' + p.rest + ' min.' : ''));
    if (!parts.length) { var v = kb.veg(text); if (v.length) parts.push(v.map(function (x) { return '<b>' + esc(x.name) + ':</b> ' + esc(x.veg.cook) + ' Done when: ' + esc(x.veg.done); }).join('<br>')); }
    var t = clean(text);
    var fixOnly = f && f.id !== 'undercooked';
    if ((['over rice', 'now what', 'what next', 'what do i do', 'finish', 'turn it into', 'make it into', 'something i can'].some(function (k) { return t.indexOf(k) >= 0; }) && !(fixOnly && t.indexOf('now what') < 0)) || (!fixOnly && kb.finishIn(text))) {
      var goal = has(t, 'pasta') ? 'pasta' : has(t, 'tortilla') || has(t, 'tortillas') ? 'tortillas' : has(t, 'soup') ? 'soup' : 'rice';
      var fin = kb.finishIn(text) || kb.finishes.filter(function (x) { return x.goals.indexOf(goal) >= 0; })[0];
      parts.push('<b>Turn it into ' + esc(fin.name.toLowerCase()) + ':</b><ol>' + fin.steps.map(function (s) { return '<li>' + (s.heat !== 'off' ? '<i>' + esc(s.heat) + ':</i> ' : '') + esc(s.text) + '</li>'; }).join('') + '</ol>Done when: ' + esc(fin.done));
    }
    return parts.length ? parts.join('<p>') : '';
  }

  root.BLFly = { KB: KB, plan: plan, quick: quick, minutesIn: minutesIn, autoStyle: autoStyle };
  if (typeof document === 'undefined') return;

  /* ---------- page ---------- */
  var VEG = ['onion', 'bell pepper', 'garlic', 'celery', 'carrot', 'potato', 'broccoli', 'mushroom', 'zucchini', 'tomato', 'spinach', 'corn', 'green beans', 'okra'];
  var HAVE = ['water', 'broth', 'milk', 'cream', 'canned tomatoes', 'tomato sauce', 'coconut milk', 'soy sauce', 'flour', 'cornstarch', 'Creole seasoning', 'curry powder', 'chili powder', 'cheese', 'butter'];
  var STAGES = [['raw', "Haven't started / raw"], ['browning', 'Just started browning'], ['undercooked', 'Veggies soft, meat still undercooked'], ['cooked', "Everything's cooked through"]];
  var $ = function (s) { return document.querySelector(s); };
  var state = { protein: 'chicken', veg: ['onion', 'bell pepper'], stage: 'undercooked', goal: 'rice', style: 'auto', have: ['water', 'canned tomatoes'], riceGoing: false };
  var kb = null;

  function chips(list, sel, name) {
    return list.map(function (x) { var on = sel.indexOf(x) >= 0; return '<label class="ing' + (on ? ' on' : '') + '"><input type="checkbox" data-k="' + name + '" value="' + esc(x) + '"' + (on ? ' checked' : '') + '>' + esc(x) + '</label>'; }).join('');
  }
  function heatTag(h) { return h ? '<span class="heat heat-' + esc(h) + '">' + esc(h) + '</span>' : ''; }

  function render() {
    var pl = plan(kb, state);
    $('#flyPlanTitle').textContent = 'Your plan: ' + pl.title;
    $('#flyNeeds').textContent = 'You need: ' + pl.needs;
    $('#flyPlan').innerHTML = pl.steps.map(function (s) {
      return '<li>' + heatTag(s.heat) + (s.min ? ' <button class="btn sm ghost" data-timer="' + s.min + '">⏱ ' + s.min + ' min</button>' : '') + '<div>' + esc(s.text) + '</div></li>';
    }).join('');
    $('#flyDone').innerHTML = pl.done.map(esc).join('<br>');
  }
  function build() {
    $('#flyProtein').innerHTML = '<option value="none">Just veggies</option>' + kb.proteins.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('');
    $('#flyProtein').value = state.protein;
    $('#flyStage').innerHTML = STAGES.map(function (s) { return '<option value="' + s[0] + '">' + esc(s[1]) + '</option>'; }).join('');
    $('#flyStage').value = state.stage;
    $('#flyStyle').innerHTML = '<option value="auto">Pick for me</option>' + kb.finishes.map(function (f) { return '<option value="' + f.id + '">' + esc(f.name) + '</option>'; }).join('');
    $('#flyVeg').innerHTML = chips(VEG, state.veg, 'veg');
    $('#flyHave').innerHTML = chips(HAVE, state.have, 'have');
    render();
  }

  /* timers */
  var timers = [];
  function tick() {
    var now = Date.now();
    $('#flyTimers').innerHTML = timers.map(function (t, i) {
      var left = Math.max(0, Math.round((t.end - now) / 1000));
      var txt = left ? Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2) : 'Check it!';
      return '<span class="timer' + (left ? '' : ' due') + '">⏱ ' + txt + ' <button data-stop="' + i + '" aria-label="Stop timer">✕</button></span>';
    }).join('');
    timers.forEach(function (t) { if (!t.rang && t.end <= now) { t.rang = true; try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {} beep(); } });
  }
  function beep() {
    try { var a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.6); } catch (e) {}
  }
  setInterval(function () { if (timers.length) tick(); }, 1000);

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('#v-fly')) return;
    fetch('kitchen-knowledge.json?v=1').then(function (r) { return r.json(); }).then(function (d) { kb = KB(d); build(); });
    $('#v-fly').addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'flyProtein') state.protein = t.value;
      else if (t.id === 'flyStage') state.stage = t.value;
      else if (t.id === 'flyStyle') state.style = t.value;
      else if (t.id === 'flyRice') state.riceGoing = t.checked;
      else if (t.name === 'flyGoal') { state.goal = t.value; document.querySelectorAll('input[name=flyGoal]').forEach(function (r) { r.parentNode.classList.toggle('on', r.checked); }); }
      else if (t.dataset.k) {
        var arr = state[t.dataset.k];
        if (t.checked) { if (arr.indexOf(t.value) < 0) arr.push(t.value); } else state[t.dataset.k] = arr.filter(function (x) { return x !== t.value; });
        t.parentNode.classList.toggle('on', t.checked);
      }
      $('#flyRiceRow').hidden = state.goal !== 'rice';
      if (kb) render();
    });
    $('#v-fly').addEventListener('click', function (e) {
      var b = e.target.closest('[data-timer]');
      if (b) { timers.push({ end: Date.now() + b.dataset.timer * 60000 }); tick(); }
      var s = e.target.closest('[data-stop]');
      if (s) { timers.splice(+s.dataset.stop, 1); tick(); }
    });
    function ask() {
      var q = $('#flyAsk').value.trim(); if (!q || !kb) return;
      $('#flyAnswer').innerHTML = quick(kb, q) || 'Name the food and what\u2019s going on, like \u201cchicken and peppers, chicken still pink\u201d or \u201csauce too thin\u201d.';
      $('#flyAnswer').hidden = false;
    }
    $('#flyAskBtn').addEventListener('click', ask);
    $('#flyAsk').addEventListener('keydown', function (e) { if (e.key === 'Enter') ask(); });
  });
})(typeof window !== 'undefined' ? window : globalThis);
