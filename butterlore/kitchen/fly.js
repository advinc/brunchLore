/* ButterLore "Cook now": a cook-along chef chat. It remembers what's in your pan, answers for
   your exact ingredients with heat, minutes and how to tell it's done, explains why, and cites
   sources. Data: kitchen-knowledge.json (same file as the iPhone app).
   The chat and your pan are saved in this browser only (localStorage). Nothing is sent anywhere,
   except that voice typing uses your browser's own speech service. */
(function (root) {
  'use strict';
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- matching ---------- */
  function clean(t) {
    t = ' ' + String(t).toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9'°\s-]/g, ' ') + ' ';
    [['meet', 'meat'], ['begetable', 'vegetable'], ['vegtable', 'vegetable'], ['chiken', 'chicken'], ['sauting', 'sauteing'], ['simmiering', 'simmering'],
     ['tomatos', 'tomatoes'], ['seasings', 'seasonings'], ['creol ', 'creole '], ['brocoli', 'broccoli'], ['peper', 'pepper'], ['onoin', 'onion'], ['garlick', 'garlic']]
      .forEach(function (p) { t = t.split(p[0]).join(p[1]); });
    return t.replace(/\s+/g, ' ');
  }
  function has(t, w) { return new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(t); }
  function any(t, list) { return list.some(function (w) { return t.indexOf(w) >= 0; }); }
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
  function list(names) { return names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]; }

  function KB(data) {
    var kb = data;
    kb.protein = function (t) { return bestBy(kb.proteins, function (p) { return p.aliases; }, t); };
    kb.proteinById = function (id) { return kb.proteins.filter(function (p) { return p.id === id; })[0] || null; };
    kb.scratch = kb.scratch || [];
    kb.bake = function (t) { return bestBy(kb.scratch, function (r) { return r.aliases; }, t); };
    kb.bakeById = function (id) { return kb.scratch.filter(function (r) { return r.id === id; })[0] || null; };
    kb.techniques = kb.techniques || []; kb.stepTech = kb.stepTech || {};
    kb.tech = function (t) { return bestBy(kb.techniques, function (x) { return x.aliases; }, t); };
    kb.techById = function (id) { return kb.techniques.filter(function (x) { return x.id === id; })[0] || null; };
    kb.matchLen = function (aliases, t) { var c = clean(t), n = 0; aliases.forEach(function (k) { if (has(c, k) && k.length > n) n = k.length; }); return n; };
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
    kb.vegByName = function (n) { return kb.veg(n)[0]; };
    return kb;
  }

  var WORDS = {
    flour: ['flour', 'roux'], seasoning: ['creole', 'cajun', 'seasoning', 'seasonings', 'curry powder', 'curry paste', 'chili powder', 'cumin', 'italian seasoning', 'herbs'],
    garlic: ['garlic'], tomato: ['tomato', 'tomatoes', 'tomato sauce', 'marinara', 'sauce', 'rotel', 'salsa'],
    liquid: ['water', 'broth', 'stock', 'bouillon', 'coconut milk', 'wine', 'beer'], dairy: ['milk', 'cream', 'half and half', 'evaporated milk', 'sour cream'],
    soy: ['soy', 'soy sauce', 'teriyaki'], cornstarch: ['cornstarch', 'corn starch', 'slurry'], cheese: ['cheese', 'parmesan'],
    simmer: ['simmer', 'simmering', 'lid on', 'covered it', 'cover it']
  };
  var GOALS = { rice: ' over rice', pasta: ' with pasta', tortillas: ' in tortillas', soup: '' };
  var NICE = { seasoning: 'seasoning', tomato: 'tomatoes', liquid: 'broth or water', dairy: 'a splash of cream', soy: 'soy sauce' };
  function wordsIn(text) {
    var t = clean(text), out = [];
    Object.keys(WORDS).forEach(function (k) { if (WORDS[k].some(function (w) { return has(t, w); })) out.push(k); });
    if (t.indexOf('coconut milk') >= 0 && t.replace(/coconut milk/g, '').indexOf('milk') < 0) out = out.filter(function (x) { return x !== 'dairy'; });
    if (/soy sauce/.test(t) && !/\b(tomato|tomatoes|marinara|salsa)\b|\bsauce\b/.test(t.replace(/soy sauce/g, ''))) out = out.filter(function (x) { return x !== 'tomato'; });
    return out;
  }
  function goalIn(t) {
    t = clean(t);
    if (has(t, 'rice')) return 'rice';
    if (has(t, 'pasta') || has(t, 'noodles') || has(t, 'spaghetti')) return 'pasta';
    if (has(t, 'tortilla') || has(t, 'tortillas') || has(t, 'taco') || has(t, 'tacos') || has(t, 'burrito')) return 'tortillas';
    if (has(t, 'soup')) return 'soup';
    return null;
  }

  function autoStyle(goal, have) {
    var h = have.map(function (x) { return x.toLowerCase(); }), H = function (x) { return h.indexOf(x) >= 0; };
    if (goal === 'tortillas') return 'taco';
    if (goal === 'soup') return 'soup';
    if (H('creole seasoning') || H('creole') || H('cajun')) return 'creole';
    if (H('coconut milk') || H('curry powder')) return 'curry';
    if ((H('soy sauce') || H('soy')) && goal === 'rice') return 'stirfry';
    var tom = H('canned tomatoes') || H('tomato sauce') || H('tomato');
    if ((H('cream') || H('milk') || H('dairy')) && !tom) return 'creamy';
    if (tom) return goal === 'pasta' ? 'tomato' : 'creole';
    return goal === 'pasta' ? 'creamy' : 'gravy';
  }

  /* ---------- the chef ---------- */
  function newPan() { return { protein: null, meatWord: '', veg: [], goal: null, plan: null, done: [], added: [], simmering: false, meatTimeGiven: false, asked: null }; }

  function Chef(kb, pan, extra) {
    pan = pan || newPan();
    extra = extra || {};
    var P = function () { return pan.protein ? kb.proteinById(pan.protein) : null; };
    var plan = function () { return pan.plan ? kb.finishById(pan.plan) : null; };

    function src(ids) { return ids || []; }
    function heatWord(h) {
      if (!h || h === 'off') return 'Heat off. ';
      return h.charAt(0).toUpperCase() + h.slice(1) + (kb.heat[h] ? ' (' + kb.heat[h] + ')' : '') + '. ';
    }
    function panName() {
      var p = P(), meat = p ? (pan.meatWord || p.name.split(' (')[0].toLowerCase()) : (pan.meatWord || '');
      var parts = []; if (meat) parts.push(meat); pan.veg.forEach(function (v) { parts.push(v); });
      return parts.length ? list(parts) : 'what\u2019s in your pan';
    }
    function tempLine() {
      var p = P();
      if (p && p.safeF) return '<b>Your ' + esc(pan.meatWord || p.name.split(' (')[0].toLowerCase()) + ' is done when:</b> ' + esc(p.done) + (p.rest ? ' Rest ' + p.rest + ' minutes.' : '');
      if (p) return '<b>Done when:</b> ' + esc(p.done);
      return '<b>Meat check:</b> cut the biggest piece; it\u2019s done when the middle isn\u2019t pink and the juices run clear. With a thermometer: chicken 165°F, ground meat 160°F, pork, beef chunks and fish 145°F.';
    }
    function vegLines() {
      if (!pan.veg.length) return '';
      var groups = {};
      pan.veg.forEach(function (n) { var v = kb.vegByName(n); if (v) (groups[v.veg.group] = groups[v.veg.group] || { veg: v.veg, names: [] }).names.push(n); });
      return Object.keys(groups).map(function (g) { var x = groups[g]; return '<b>Your ' + esc(list(x.names)) + ':</b> ' + esc(x.veg.cook) + ' Done when: ' + esc(x.veg.done); }).join('<br>');
    }
    function stepKeys(f, i) {
      var st = f.steps[i];
      if (i === f.steps.length - 1) return [];
      if (st.heat === 'low' && st.min >= 10) return ['simmer'];
      return wordsIn(st.text);
    }
    function stepHtml(st) { return '<i>' + esc(st.heat === 'off' ? 'off heat' : st.heat) + ':</i> ' + esc(st.text) + (st.why ? ' <span class="why">Why: ' + esc(st.why) + '</span>' : ''); }
    function markDone(f) {
      f.steps.forEach(function (st, i) { if (stepKeys(f, i).some(function (k) { return pan.added.indexOf(k) >= 0; }) && pan.done.indexOf(i) < 0) pan.done.push(i); });
    }
    function lastDone() { return pan.done.length ? Math.max.apply(null, pan.done) : -1; }
    function nextStep(f) { var ld = lastDone(); for (var i = ld + 1; i < f.steps.length; i++) if (pan.done.indexOf(i) < 0) return f.steps[i]; return null; }
    function chips() {
      var f = plan(), c = [];
      if (pan.asked === 'meat') return ['Chicken', 'Ground beef', 'Steak strips', 'Pork', 'Sausage', 'Shrimp'];
      if (!f) return ['Meat\u2019s undercooked, finish it over rice', 'Is it done?', 'Sauce is too thin', 'Chicken and peppers for tacos'];
      if (pan.added.indexOf('liquid') < 0) c.push('I added water');
      if (pan.added.indexOf('seasoning') < 0) c.push('I added the seasoning');
      if (pan.added.indexOf('tomato') < 0 && /tomato/.test(JSON.stringify(f.steps))) c.push('I added tomatoes');
      c.push('Now what?', 'Is it done?', 'Sauce is too thin', 'Start over');
      return c.slice(0, 6);
    }
    /* "Not what you meant?": the closest other things the notes can answer, as tap chips. */
    function alternatives() {
      var f = plan(), c = [];
      if (f) kb.finishes.filter(function (x) { return x.id !== f.id && (x.goals.indexOf(pan.goal || 'rice') >= 0); }).slice(0, 3).forEach(function (x) { c.push('Make it ' + x.name.toLowerCase() + ' instead'); });
      c.push('Is it done?', 'Sauce is too thin', 'Too salty', 'Milk curdled');
      if (!f) c.unshift('Meat\u2019s undercooked, finish it over rice', 'What can I make in 20 minutes?');
      c.push('Start over');
      return c.slice(0, 7);
    }
    function sorry() {
      var o = out('<p>Sorry I missed. Here\u2019s what else I can help with' + (pan.protein || pan.veg.length ? ' for your ' + esc(panName()) : '') + '. Tap one, or say it another way, for example: \u201cchicken thighs and peppers, chicken still pink, want it over rice.\u201d</p>');
      o.chips = alternatives(); o.noNwym = true;
      return o;
    }
    function out(html, sources, extra) { return { html: html, sources: sources || [], chips: chips(), timers: minutesIn(html.replace(/<[^>]+>/g, ' ')), ask: extra || null }; }

    function choosePlan(text) {
      var goal = goalIn(text) || pan.goal || 'rice';
      pan.goal = goal;
      var f = kb.finishIn(text) || kb.finishById(autoStyle(goal, pan.added.concat(pan.have || []).concat(wordsIn(text)).concat(clean(text).indexOf('creole') >= 0 ? ['creole'] : [])));
      pan.plan = f.id;
      return f;
    }

    function firstPlan(text, undercooked) {
      var f = choosePlan(text), p = P(), parts = [], srcs = ['house'];
      parts.push('<p><b>For your ' + esc(panName()) + ', here\u2019s how to finish it as a ' + esc(f.name.toLowerCase()) + esc(GOALS[pan.goal] || '') + '.</b></p>');
      if (undercooked) {
        parts.push('<p><b>First, the undercooked meat:</b> add 1/2 cup water or broth, cover, and keep it on medium-low. The steam cooks the meat through evenly while the veggies stay put instead of scorching. ' +
          (p ? 'Your ' + esc(pan.meatWord || p.name.split(' (')[0].toLowerCase()) + ': ' + esc(p.finish) : 'Bite-size chicken, pork or ground meat takes 8 to 10 minutes; beef stew chunks need 1.5 to 2 hours.') + '</p>');
        if (p) srcs = srcs.concat(p.src || []); else srcs.push('fsis');
      }
      var vl = vegLines(); if (vl) parts.push('<p>' + vl + '</p>');
      parts.push('<ol>' + f.steps.map(function (st) { return '<li>' + stepHtml(st) + '</li>'; }).join('') + '</ol>');
      parts.push('<p><b>Sauce is done when:</b> ' + esc(f.done) + '<br>' + tempLine() + '</p>');
      if (pan.goal === 'rice') { var r = kb.side('rice'); parts.push('<p><b>Rice, if it isn\u2019t going yet:</b> ' + esc(r.text) + '</p>'); }
      if (!p) { pan.asked = 'meat'; parts.push('<p><b>Which meat is it?</b> Tap one below so I can give you its exact time and temperature.</p>'); }
      else parts.push('<p>Tell me each thing you add, or what you see, and I\u2019ll give you the next step.</p>');
      if (!p) srcs.push('fsis', 'cornell');
      return out(parts.join(''), srcs);
    }

    function followAlong(text) {
      var f = plan(), said = wordsIn(text), t = clean(text), switched = '';
      var newly = said.filter(function (k) { return pan.added.indexOf(k) < 0; });
      // The cook went their own way: follow them to the sauce that fits what's actually in the pan.
      var want = /creole|cajun/.test(t) ? 'creole' : /curry|coconut/.test(t) ? 'curry' : /\bsoy\b|teriyaki/.test(t) ? 'stirfry' : (newly.indexOf('tomato') >= 0 && (f.id === 'gravy' || f.id === 'creamy')) ? (pan.goal === 'pasta' ? 'tomato' : 'creole') : '';
      if (want && want !== f.id && kb.finishById(want) && !(f.id === 'taco' && want === 'creole')) {
        f = kb.finishById(want); pan.plan = f.id; pan.done = [];
        switched = 'Sounds like this is turning into a ' + f.name.toLowerCase() + ', so I switched your plan to match. ';
      }
      said.forEach(function (k) { if (pan.added.indexOf(k) < 0) pan.added.push(k); });
      if (said.indexOf('simmer') >= 0 || said.indexOf('liquid') >= 0) pan.simmering = true;
      markDone(f);
      var p = P(), parts = [], srcs = ['house'], ack = [];
      if (newly.indexOf('liquid') >= 0 || newly.indexOf('simmer') >= 0) ack.push('Good call. The liquid lets the ' + esc(p ? (pan.meatWord || 'meat') : 'meat') + ' finish cooking without scorching the veggies.');
      if (newly.indexOf('dairy') >= 0 && pan.added.indexOf('tomato') >= 0) { ack.push('That works. With milk and tomatoes together, keep it below a boil from here: acid plus high heat makes milk curdle.'); srcs.push('isu'); }
      else if (newly.indexOf('dairy') >= 0) ack.push('Nice, that makes it creamy. Keep it on low so the milk doesn\u2019t split.');
      if (newly.indexOf('seasoning') >= 0 && /creole|cajun/.test(t)) ack.push('Creole seasoning is mostly salt and paprika, so hold off on any more salt until you taste at the end.');
      if (newly.indexOf('tomato') >= 0 && newly.indexOf('dairy') < 0) ack.push('Tomatoes in: that\u2019s the body of your sauce.');
      if (newly.indexOf('cornstarch') >= 0) { ack.push('Bring it to a bubble for about 1 minute so the cornstarch thickens, then lower the heat.'); srcs.push('atk'); }
      if (newly.indexOf('garlic') >= 0) ack.push('Garlic goes fast: 30 to 60 seconds before liquid, so it doesn\u2019t turn bitter.');
      if (!ack.length && newly.indexOf('seasoning') >= 0) ack.push('Spices in. Let them sizzle about 30 seconds before the liquid.');
      var lead = ack.length ? ack.join(' ') : said.length ? 'Got it.' : 'Here\u2019s where you are.';
      parts.push('<p>' + esc(switched) + lead + '</p>');
      if (pan.simmering) {
        var dairy = pan.added.indexOf('dairy') >= 0, open = dairy || pan.added.indexOf('tomato') >= 0;
        var meat = pan.meatTimeGiven ? 'Check the biggest piece of meat now.' : p ? 'Your ' + esc(pan.meatWord || p.name.split(' (')[0].toLowerCase()) + ': ' + esc(p.finish) : 'Bite-size chicken, pork or ground meat needs 8 to 10 minutes; beef stew chunks need 1.5 to 2 hours.';
        pan.meatTimeGiven = true;
        parts.push('<p><b>Now:</b> ' + (dairy ? 'Low' : 'Medium-low') + ', ' + (open ? 'lid off so it thickens' : 'lid on') + ', stir every 5 minutes. Give it 10 to 15 minutes. ' + meat + '</p>');
      }
      var nx = nextStep(f);
      if (nx) parts.push('<p><b>Next:</b> ' + esc(heatWord(nx.heat)) + esc(nx.text) + (nx.why ? ' <span class="why">Why: ' + esc(nx.why) + '</span>' : '') + '</p>');
      var ld = lastDone(), skipped = [];
      f.steps.forEach(function (st, i) { if (i < ld && pan.done.indexOf(i) < 0) stepKeys(f, i).forEach(function (k) { if (k !== 'flour' && k !== 'simmer' && pan.added.indexOf(k) < 0 && skipped.indexOf(k) < 0) skipped.push(k); }); });
      if (skipped.length) parts.push('<p>Want more flavor? You can still stir in ' + esc(list(skipped.map(function (k) { return k === 'seasoning' && f.id === 'creole' ? 'Creole seasoning' : NICE[k] || k; }))) + '.</p>');
      parts.push('<p><b>Sauce is done when:</b> ' + esc(f.done) + '<br>' + tempLine() + '</p>');
      if (pan.added.indexOf('liquid') >= 0 && pan.added.indexOf('flour') < 0 && pan.added.indexOf('cornstarch') < 0) { parts.push('<p>Too thin at the end? Mix 1 tbsp cornstarch with 2 tbsp cold water, stir it in, and let it bubble gently until it thickens.</p>'); srcs.push('atk'); }
      if (p) srcs = srcs.concat(p.src || []);
      return out(parts.join(''), srcs);
    }

    function fixAnswer(fx) {
      var f = plan(), text = fx.fix, srcs = (fx.src || ['house']).slice();
      if (fx.id === 'thin' && pan.added.indexOf('dairy') >= 0) text = 'With milk in there, skip the hard boil. Leave the lid off on low (a lazy bubble) for 5 to 10 minutes. Faster: mix 1 tbsp cornstarch with 2 tbsp cold water, stir it in and keep it at a gentle bubble about 2 minutes until it thickens.';
      var html = '<p><b>' + esc(fx.problem) + (pan.veg.length || pan.protein ? ' in your ' + esc(panName()) : '') + ':</b> ' + esc(text) + '</p>';
      if (fx.id === 'curdled') srcs.push('isu');
      var nx = f && nextStep(f);
      if (nx) html += '<p><b>Then:</b> ' + esc(heatWord(nx.heat)) + esc(nx.text) + '</p>';
      return out(html, srcs);
    }

    function doneCheck() {
      var p = P(), f = plan();
      var html = '<p>' + tempLine() + '</p>';
      if (f) html += '<p><b>Sauce:</b> ' + esc(f.done) + '</p>';
      var vl = vegLines(); if (vl) html += '<p>' + vl + '</p>';
      html += '<p>Not there yet? Keep it at a gentle bubble and check again in 3 to 5 minutes.</p>';
      return out(html, ['house'].concat(p ? p.src || [] : ['fsis', 'cornell']));
    }

    /* An idea question with nothing in the pan: suggest real ButterLore recipes. */
    function ideas(text) {
      var t = clean(text), pantry = (extra.pantry || []).map(function (x) { return String(x).toLowerCase(); });
      var again = /\b(another|else|different)\b/.test(t) && pan.lastAsk;
      if (again) t = clean(pan.lastAsk); else pan.lastAsk = text;
      // Recipes come from the kitchen page (title, minutes, course, ingredients) or older lists (name, mins, needs).
      var recipes = (extra.recipes || []).map(function (r) {
        return { id: r.id, name: r.title || r.name, mins: +(r.minutes || r.mins) || 0, course: String(r.course || ''), cuisine: r.cuisine || r.from || '',
          needs: r.needs || (r.ingredients || []).map(function (i) { return i.match || i.name; }) };
      }).filter(function (r) { return r.name; });
      var meal = /\b(dinner|lunch|supper|main)\b/.test(t) ? 'main' : /breakfast|brunch/.test(t) ? 'breakfast' : /dessert|sweet/.test(t) ? 'dessert' : '';
      if (meal) { var byCourse = recipes.filter(function (r) { return r.course.toLowerCase().indexOf(meal) >= 0; }); if (byCourse.length) recipes = byCourse; }
      var mm = t.match(/(\d+)\s*(?:min|minute|minutes)\b/), maxMin = mm ? +mm[1] : (/quick|fast|late night|late-night|snack|tonight/.test(t) ? 45 : 0);
      var asked = t.split(' ').filter(function (w) { return w.length > 3 && ['dinner', 'tonight', 'pick', 'good', 'what', 'make', 'cook', 'tell', 'with', 'something'].indexOf(w) < 0; });
      var scored = recipes.map(function (r) {
        var needs = r.needs.map(function (n) { return String(n).toLowerCase(); });
        var have = needs.filter(function (n) { return pantry.some(function (p) { return n.indexOf(p) >= 0 || p.indexOf(n) >= 0; }); }).length;
        var named = needs.concat(String(r.name).toLowerCase().split(' ')).filter(function (n) { return asked.some(function (w) { return n.indexOf(w) >= 0; }); }).length;
        var fast = maxMin ? (r.mins <= maxMin ? 3 : r.mins <= maxMin * 1.5 ? 1 : -3) : 0;
        return { r: r, score: named * 3 + have * 2 + fast - needs.length * 0.1, have: have, needs: needs.length };
      }).sort(function (a, b) { return b.score - a.score; });
      if (!scored.length) return out('<p>Tell me what you have on hand and how much time you\u2019ve got, and I\u2019ll pick something.</p>');
      if (/\b(pick|choose|decide|surprise|you pick|for me)\b/.test(t)) {
        // Pick one: the best matches, then rotate by day so it isn't always the same dish.
        var fits = maxMin ? scored.filter(function (x) { return x.r.mins && x.r.mins <= maxMin; }) : scored; if (!fits.length) fits = scored;
        var top = fits.filter(function (x) { return x.score >= fits[0].score - 1; }).slice(0, 7);
        var day = Math.floor(Date.now() / 86400000) + (pan.picks = (pan.picks || 0) + (again ? 1 : 0)), x = top[day % top.length], r = x.r;
        var why = [];
        if (r.mins) why.push('it\u2019s on the table in about ' + r.mins + ' minutes');
        if (pantry.length && x.have) why.push('you already have ' + x.have + ' of its ' + x.needs + ' ingredients');
        else if (x.needs) why.push('it only needs ' + x.needs + ' ingredients');
        if (r.cuisine) why.push('it\u2019s ' + (/^[AEIOU]/i.test(r.cuisine) ? 'an ' : 'a ') + r.cuisine + ' favorite');
        var o = out('<p><b>Tonight: <a href="#recipe/' + esc(r.id) + '">' + esc(r.name) + '</a>.</b> Why it\u2019s a good one: ' + esc(list(why)) + '.</p><p>Tap it for the full recipe with timers, or say \u201cpick another\u201d.</p>', []);
        o.timers = []; o.chips = ['Pick another', meal === 'dessert' ? 'Pick a dinner' : 'Pick a dessert', 'Bake something from scratch']; return o;
      }
      scored = scored.slice(0, 3);
      var html = '<p><b>' + (maxMin ? 'Ideas that fit about ' + maxMin + ' minutes' : 'A few ideas') + (pantry.length ? ', ranked by what\u2019s in your pantry' : '') + ':</b></p><ul>' +
        scored.map(function (x) { return '<li><a href="#recipe/' + esc(x.r.id) + '">' + esc(x.r.name) + '</a>: ' + esc(x.r.mins) + ' min' + (pantry.length ? ', you have ' + x.have + ' of ' + x.needs + ' ingredients' : '') + '</li>'; }).join('') + '</ul>' +
        '<p>Or tell me what\u2019s in your fridge and I\u2019ll help you improvise, step by step.</p>';
      return out(html, []);
    }

    /* From-scratch baking: full recipe from the kitchen notes, with sources. */
    var BAKE_ASK = /\b(how|make|making|recipe|scratch|bake|baking|want|wants|let'?s|lets|teach|instead|actually|changed|change|switch|try|rather|do)\b/;
    function bakeChips(r) {
      var c = ['Is it done?'];
      if (r.featured) c.push('Homemade strawberry jam'); else if (r.id === 'strawberry-jam') c.push('Lil\u2019 Donies');
      kb.scratch.filter(function (x) { return x.id !== r.id && x.kind === r.kind; }).slice(0, 2).forEach(function (x) { c.push(x.name); });
      kb.scratch.filter(function (x) { return x.kind !== r.kind; }).slice(0, 2).forEach(function (x) { c.push(x.name.split(' (')[0]); });
      return c;
    }
    function isBake(r) { return !/^(technique|sauce|dish)$/.test(r.kind); }
    var CUISINES = [['French', /\bfrench\b/], ['Creole', /\b(creole|cajun|new orleans|louisiana)\b/], ['Korean', /\bkorean?\b/], ['Chinese', /\bchinese\b/], ['Japanese', /\b(japanese|japan)\b/], ['Vietnamese', /\bvietnamese\b/], ['Thai', /\bthai\b/], ['American', /\bamerican\b/], ['Italian', /\bitalian\b/], ['German', /\bgerman\b/], ['Arabic', /\b(arab|arabic|lebanese|levantine|middle eastern)\b/], ['Iranian', /\b(iranian|persian|iran)\b/]];
    function cuisineOf(t) { for (var i = 0; i < CUISINES.length; i++) if (CUISINES[i][1].test(t)) return CUISINES[i][0]; return null; }
    function listMenu(intro, items) {
      var o = out('<p>' + intro + '</p><ul>' + items.map(function (r) { return '<li>' + esc(r.name) + (r.cuisine && r.kind !== 'technique' ? ' <span class="why">' + esc(r.cuisine) + '</span>' : '') + '</li>'; }).join('') + '</ul><p>Pick one and I\u2019ll walk you through it, with the open cookbook it comes from.</p>', []);
      o.chips = items.slice(0, 6).map(function (r) { return r.name.split(' (')[0]; }); return o;
    }
    /* Technique library: referenced how-to, why, and a safety line that is always shown. */
    function recipeTitle(id) { var r = (extra.recipes || []).filter(function (x) { return x.id === id; })[0]; return r ? (r.title || r.name) : (kb.bakeById(id.replace(/^scratch:/, '')) || {}).name; }
    function techUses(id) { var ids = []; Object.keys(kb.stepTech).forEach(function (rid) { if (kb.stepTech[rid].some(function (p) { return p[1] === id; })) ids.push(rid); }); return ids; }
    function techAnswer(x) {
      var uses = techUses(x.id), names = uses.map(recipeTitle).filter(Boolean).slice(0, 3);
      var html = '<p><b>' + esc(x.name) + '.</b> ' + esc(x.how) + '</p><p class="why">Why: ' + esc(x.why) + '</p>' +
        (x.safety ? '<p><b>Safety:</b> ' + esc(x.safety) + '</p>' : '') +
        (names.length ? '<p>You\u2019ll use it in ' + uses.length + ' of ButterLore\u2019s recipes, like ' + esc(list(names)) + '.</p>' : '');
      var o = out(html, x.src || []);
      var c = []; kb.techniques.filter(function (y) { return y.id !== x.id && y.kind === x.kind; }).slice(0, 4).forEach(function (y) { c.push(y.name.split(':')[0]); });
      o.chips = c; o.timers = []; return o;
    }
    function techTips(rid, skip) {
      var seen = {}, tips = [], src = [];
      (kb.stepTech[rid] || []).forEach(function (p) {
        var x = kb.techById(p[1]); if (!x || seen[x.id] || x.id === skip) return; seen[x.id] = 1;
        if (x.safety || tips.length < 4) { tips.push({ step: p[0] + 1, x: x }); (x.src || []).forEach(function (s) { src.push(s); }); }
      });
      return { tips: tips, src: src };
    }
    function tipsHtml(tt) {
      if (!tt.tips.length) return '';
      return '<p><b>Technique tips:</b></p><ul>' + tt.tips.map(function (q) { return '<li>Step ' + q.step + ', ' + esc(q.x.name.split(':')[0].toLowerCase()) + ': ' + esc(q.x.why) + (q.x.safety ? ' <b>Safety:</b> ' + esc(q.x.safety) : '') + '</li>'; }).join('') + '</ul>';
    }
    function bakeAnswer(r, switched) {
      var head = switched ? 'Switching to ' + esc(r.name.toLowerCase()) + '.' : isBake(r) ? esc(r.name) + ' from scratch.' : esc(r.name) + '.' + (r.cuisine && r.kind !== 'technique' ? ' <span class="why">' + esc(r.cuisine) + '</span>' : '');
      var html = '<p><b>' + head + '</b> Makes ' + esc(r.makes) + (r.oven ? '. Oven: ' + esc(r.oven) : '') + '. Time: ' + esc(r.time) + '.</p>' +
        '<p><b>You need:</b></p><ul>' + r.ingredients.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' +
        '<ol>' + r.steps.map(function (st) { return '<li>' + (st.heat ? '<i>' + esc(st.heat) + ':</i> ' : '') + esc(st.text) + (st.why ? ' <span class="why">Why: ' + esc(st.why) + '</span>' : '') + '</li>'; }).join('') + '</ol>' +
        '<p><b>Done when:</b> ' + esc(r.done) + '</p>' + (r.tip ? '<p>Tip: ' + esc(r.tip) + '</p>' : '') + (r.raw ? '<p class="why">' + esc(r.raw) + '</p>' : '');
      var tt = techTips('scratch:' + r.id, isBake(r) ? 'thermometer' : r.id); html += tipsHtml(tt);
      var o = out(html, (r.src || []).concat(tt.src.filter(function (x) { return (r.src || []).indexOf(x) < 0; }))); o.chips = bakeChips(r);
      o.timers = r.steps.filter(function (st) { return st.min; }).map(function (st) { return st.min; }).filter(function (m, i, a) { return a.indexOf(m) === i; });
      return o;
    }
    function bakeMenu(intro) {
      var bakes = kb.scratch.filter(isBake);
      var o = out('<p>' + intro + '</p><ul>' + bakes.map(function (r) { return '<li>' + esc(r.name) + '</li>'; }).join('') + '</ul><p>Pick one and I\u2019ll walk you through it.</p>', []);
      o.chips = bakes.slice(0, 6).map(function (r) { return r.name.split(' (')[0]; }); return o;
    }

    function reply(text) {
      var t = clean(text), p = kb.protein(text), v = kb.veg(text), fx = kb.fix(text);
      var inst = t.match(/make it (.+?) instead/);
      if (inst) { var nf = kb.finishIn(inst[1]) || kb.finishes.filter(function (x) { return clean(x.name).indexOf(inst[1].trim()) >= 0; })[0]; if (nf) { pan.plan = nf.id; pan.done = []; return out('<p><b>Switching to a ' + esc(nf.name.toLowerCase()) + '.</b></p><ol>' + nf.steps.map(function (st) { return '<li>' + stepHtml(st) + '</li>'; }).join('') + '</ol><p><b>Done when:</b> ' + esc(nf.done) + '<br>' + tempLine() + '</p>', ['house']); } }
      if (/\b(start over|new dish|reset|clear)\b/.test(t)) { pan = newPan(); return out('<p>Fresh pan. What are you cooking, and where is it at?</p>'); }
      // Baking from scratch: every new ask gets its own answer, and a change of mind starts the new recipe.
      var bk = kb.bake(text);
      var cooking = pan.protein || pan.meatWord || pan.veg.length || pan.plan;
      // Technique library: a technique question gets the referenced how-to; a longer recipe match wins.
      var tc = kb.tech(text), QW = /\b(how|what|why|tip|tips|technique|teach|explain|safe|should)\b/;
      if (tc && (!bk || kb.matchLen(tc.aliases, text) > kb.matchLen(bk.aliases, text) || (bk.kind === 'dish' && QW.test(t) && !/recipe|make/.test(t))) && (QW.test(t) || t.trim().split(/\s+/).length <= 3) && !fx) return techAnswer(tc);
      // "Tips for cacio e pepe": the technique behind each step of a kitchen recipe.
      if (/\b(tips?|techniques?)\b/.test(t) && !cooking) {
        var rr = (extra.recipes || []).filter(function (x) { var n = clean(x.title || x.name || '').trim(); return n && has(t, n); }).sort(function (a2, b2) { return (b2.title || '').length - (a2.title || '').length; })[0];
        if (rr) { var t2 = techTips(rr.id); if (t2.tips.length) { var o2 = out('<p><b>' + esc(rr.title || rr.name) + ': the techniques behind it.</b></p>' + tipsHtml(t2), t2.src); o2.timers = []; return o2; } }
      }
      // Techniques and sauces answer even mid-cook (the pan is kept); dishes and bakes start fresh.
      if (bk && !isBake(bk) && cooking && bk.kind !== 'dish' && /\b(how|recipe|teach|make|making|what is|whats)\b/.test(t)) return bakeAnswer(bk, false);
      if (bk && (!p || !isBake(bk)) && !/crumb|crouton|stuffing/.test(t) && (!cooking || /scratch|recipe|bake|baking|how (do i|to) make/.test(t)) && (BAKE_ASK.test(t) || t.trim().split(/\s+/).length <= 4 || pan.bake)) {
        var switched = !!pan.bake && pan.bake !== bk.id;
        pan = newPan(); pan.bake = bk.id; return bakeAnswer(bk, switched);
      }
      var cz = cuisineOf(t);
      if (cz && !cooking && !kb.veg(text).length && (!p || /\b(cuisine|food|dish|dishes|recipes?|cook|cooking|make)\b/.test(t))) {
        var inC = kb.scratch.filter(function (r) { return r.cuisine && r.cuisine.indexOf(cz) >= 0; });
        if (inC.length) return listMenu('<b>' + cz + ' from ButterLore\u2019s open cookbooks:</b>', inC);
      }
      if (!cooking && !fx && /\b(sauces|mother sauces|sauce recipes?|make (a )?sauce)\b/.test(t) && !bk) return listMenu('<b>Sauces I can walk you through:</b>', kb.scratch.filter(function (r) { return r.kind === 'sauce'; }));
      if (!cooking && /\b(techniques?|cuisines?)\b/.test(t) && !bk) return listMenu('<b>Techniques and dishes from open cookbooks:</b>', kb.scratch.filter(function (r) { return r.kind === 'technique' || r.kind === 'dish'; }));
      if (pan.bake && /\b(is it done|done yet|how do i know|how can i tell|ready yet|is it ready|it done)\b/.test(t)) {
        var cur = kb.bakeById(pan.bake), od = out('<p><b>' + esc(cur.name) + ', done when:</b> ' + esc(cur.done) + '</p><p>Not yet? Give it 1 to 2 more minutes and check again.</p>', cur.src || []); od.chips = bakeChips(cur); return od;
      }
      if (!p && !kb.veg(text).length && /\b(from scratch|bake|baking|homemade)\b/.test(t)) return bakeMenu(/\b(something|anything|what)\b/.test(t) ? '<b>Let\u2019s bake.</b> From scratch I can walk you through:' : '<b>That one isn\u2019t in ButterLore\u2019s baking notes yet, so I won\u2019t guess.</b> From scratch I can walk you through:');
      if (p) { pan.protein = p.id; var m = p.aliases.filter(function (a) { return has(t, a); }).sort(function (a, b) { return b.length - a.length; })[0]; pan.meatWord = m || ''; }
      v.forEach(function (x) {
        if (/^tomato/.test(x.name) && (pan.plan || /\badd/.test(t))) return; // tomatoes added to a sauce are sauce, not a pan veggie
        if (pan.veg.indexOf(x.name) < 0) pan.veg.push(x.name);
      });
      if (pan.veg.length > 1) pan.veg = pan.veg.filter(function (n) { return n !== 'veggies'; });
      if (!pan.protein && !pan.meatWord && /\bmeat\b/.test(t)) pan.meatWord = 'meat';
      if (/\b(veggies|vegetables|vegetable)\b/.test(t) && !v.length && pan.veg.indexOf('veggies') < 0 && !pan.veg.length) pan.veg.push('veggies');
      var g = goalIn(text); if (g) pan.goal = g;
      var undercooked = fx && fx.id === 'undercooked';

      if (pan.asked === 'meat' && p) {
        pan.asked = null;
        var f0 = plan(), pp = P();
        var mw = pan.meatWord || pp.name; var html = '<p><b>' + esc(mw.charAt(0).toUpperCase() + mw.slice(1)) + ', got it.</b> ' + esc(pp.finish) + '</p><p>' + tempLine() + '</p>' + (pp.tip ? '<p>Tip: ' + esc(pp.tip) + '</p>' : '');
        if (f0) { var nx0 = nextStep(f0); if (nx0) html += '<p><b>Next:</b> ' + esc(heatWord(nx0.heat)) + esc(nx0.text) + '</p>'; }
        return out(html, ['house'].concat(pp.src || []));
      }
      if (fx && !undercooked) return fixAnswer(fx);
      if (/\b(is it done|done yet|how do i know|how can i tell|ready yet|is it ready|it done)\b/.test(t)) return doneCheck();
      var panEmpty = !pan.protein && !pan.meatWord && !pan.veg.length;
      if (!plan() && panEmpty && !undercooked && /what (can|should) i (make|cook)|idea|snack|hungry|dinner|lunch|breakfast|dessert|recipe|pick another|in \d+ min/.test(t)) return ideas(text);
      if (!plan()) {
        var asksFinish = any(t, ['over rice', 'finish', 'turn it into', 'make it into', 'something i can', 'now what', 'what do i', 'what can i make', 'sauce', 'for tacos', 'into soup', 'with pasta']) || undercooked || !!kb.finishIn(text);
        if (asksFinish && (!panEmpty || undercooked)) return firstPlan(text, undercooked);
        if (asksFinish) return out('<p>What\u2019s in the pan right now, and where is it at? For example: \u201cchicken thighs and onions, chicken still pink.\u201d</p>');
        if (p) {
          return out('<p><b>' + esc(p.name) + '.</b></p><p><b>Sear or sauté:</b> ' + esc(p.sear) + '</p><p><b>Finish:</b> ' + esc(p.finish) + '</p><p>' + tempLine() + '</p>' + (p.tip ? '<p>Tip: ' + esc(p.tip) + '</p>' : '') +
            '<p>Want to turn it into something? Tell me what it goes with (rice, pasta, tortillas) and what you have.</p>', ['house'].concat(p.src || []));
        }
        if (v.length) return out('<p>' + vegLines() + '</p><p>Tell me what else is in the pan and what you want it to become.</p>', ['house']);
        var o = out('<p><b>That isn\u2019t in ButterLore\u2019s kitchen notes yet, so I won\u2019t guess.</b> The notes cover cooking meat, seafood, tofu, eggs and veggies, turning a pan into a sauce or meal, and fixing sauces. Tell me what\u2019s in the pan, where it\u2019s at, and what you want to end up with, or tap one below.</p>');
        o.chips = alternatives(); return o;
      }
      return followAlong(text);
    }
    return { reply: reply, sorry: sorry, pan: function () { return pan; }, panName: panName, chips: chips };
  }

  /* Tap planner (same rules as OnTheFly.plan in the iPhone app). */
  function plan(kb, o) {
    var p = kb.proteinById(o.protein);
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
    var sauce = fs.map(function (s) { return { heat: s.heat === 'off' ? '' : s.heat, min: s.min, text: s.text, why: s.why }; });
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

  /* Plain answer for a single question (used by other pages). */
  function quick(kb, text) { return Chef(kb).reply(text).html; }

  root.BLFly = { KB: KB, Chef: Chef, newPan: newPan, plan: plan, quick: quick, minutesIn: minutesIn, autoStyle: autoStyle, wordsIn: wordsIn, mount: mount };
  if (typeof document === 'undefined') return;

  /* ---------- page: BLFly.mount(el, {starter, pantry, recipes}) ---------- */
  var KEY = 'butterlore.cooknow';
  var KBP = null; // knowledge loads once, then every mount is instant
  function loadKB() { return KBP || (KBP = fetch('/butterlore/kitchen/kitchen-knowledge.json?v=11').then(function (r) { return r.json(); }).then(KB)); }
  if (window.requestIdleCallback) requestIdleCallback(loadKB); else setTimeout(loadKB, 800);

  var TEMPLATE = '<h1>Cook now 🔥</h1>' +
    '<p class="lead">Cooking right now? Talk to the chef like you would a friend at the stove. It remembers what\u2019s in your pan, answers for your exact ingredients with heat, minutes and how to tell it\u2019s done, and shows its sources.</p>' +
    '<div class="fly-chat"><div class="fly-top"><span class="chefid"><img src="/butterlore/kitchen/img/chef-butter.svg" width="48" height="48" alt=""><span><b>Chef Butter</b><small>Arms crossed until you tell him what\u2019s cooking.</small></span></span><span data-f="pan" class="small"></span><button data-f="new" class="btn sm ghost" type="button">New dish</button></div>' +
    '<div data-f="log" class="fly-log" aria-live="polite"></div><div data-f="chips" class="fly-chips"></div>' +
    '<form data-f="form" class="fly-input" autocomplete="on"><input data-f="ask" name="cooknow" list="flyWords" type="text" enterkeyhint="send" autocomplete="on" autocapitalize="sentences" placeholder="What\u2019s in the pan? What\u2019s happening?" aria-label="Tell the chef what\u2019s happening">' +
    '<datalist id="flyWords"></datalist><button data-f="mic" class="mic" type="button" aria-label="Talk to the chef" aria-pressed="false"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12z"/></svg></button><button class="send" type="submit" aria-label="Send"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 4l-7 7h4.5v9h5v-9H19z"/></svg></button></form>' +
    '<p class="small">Your chat stays in this browser. Voice typing uses your browser\u2019s own speech service. Check meat with a thermometer; leftovers go in the fridge within 2 hours.</p></div>' +
    '<details data-f="planner" class="fly-planner"><summary>Rather tap than type? Build the whole plan</summary>' +
    '<label class="fly-field">Main <select data-f="protein"></select></label><div data-f="veg"></div>' +
    '<label class="fly-field">Where it\u2019s at <select data-f="stage"></select></label>' +
    '<div class="row wrap" role="radiogroup" aria-label="Serve with">' + [['rice', 'Over rice'], ['pasta', 'With pasta'], ['tortillas', 'In tortillas'], ['soup', 'As soup']].map(function (g, i) { return '<label class="ing' + (i ? '' : ' on') + '"><input type="radio" name="flyGoal" value="' + g[0] + '"' + (i ? '' : ' checked') + '>' + g[1] + '</label>'; }).join('') + '</div>' +
    '<label class="fly-field" data-f="riceRow"><input type="checkbox" data-f="rice"> Rice is already going</label>' +
    '<label class="fly-field">Flavor <select data-f="style"></select></label><p class="small">You have:</p><div data-f="have"></div>' +
    '<h2 data-f="planTitle">Your plan</h2><p class="small" data-f="needs"></p><ol data-f="plan" class="fly-plan"></ol><p class="small" data-f="done"></p></details>' +
    '<div data-f="timers" class="fly-timers" aria-live="polite"></div>';

  var VEG = ['onion', 'bell pepper', 'garlic', 'celery', 'carrot', 'potato', 'broccoli', 'mushroom', 'zucchini', 'tomato', 'spinach', 'corn', 'green beans', 'okra'];
  var HAVE = ['water', 'broth', 'milk', 'cream', 'canned tomatoes', 'tomato sauce', 'coconut milk', 'soy sauce', 'flour', 'cornstarch', 'Creole seasoning', 'curry powder', 'chili powder', 'cheese', 'butter'];
  var STAGES = [['raw', "Haven't started / raw"], ['browning', 'Just started browning'], ['undercooked', 'Veggies soft, meat still undercooked'], ['cooked', "Everything's cooked through"]];
  var localTimers = [];

  // Same words as ChefSafety in the iPhone app: when in doubt, the question is free.
  var SAFE_WORDS = 'safe safety unsafe raw pink undercooked done temp temperature temperatures thermometer sick ill vomit vomiting diarrhea bad rotten moldy mold mould slimy smells expired leftover leftovers nut nuts peanut peanuts gluten celiac coeliac shellfish sesame soy lactose dairy epipen anaphylaxis hives choking burn burned burnt fire grease cut bleeding pregnant baby honey'.split(' ');
  var SAFE_STEMS = ['allerg', 'poison', 'contamin', 'undercook', 'botul', 'salmonell', 'listeri', 'e. coli', 'spoil', 'expir', 'intoleran', 'thermomet', 'food safe', 'go bad', 'gone off', '°'];
  function isSafety(text) {
    var t = String(text).toLowerCase();
    return SAFE_STEMS.some(function (s) { return t.indexOf(s) >= 0; }) || t.split(/[^a-z']+/).some(function (w) { return SAFE_WORDS.indexOf(w) >= 0; });
  }

  function mount(el, opts) {
    opts = opts || {};
    var K = window.BLKitchen || {};
    if (!document.querySelector('link[data-fly-css]')) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/butterlore/kitchen/fly.css?v=6'; l.setAttribute('data-fly-css', '');
      document.head.appendChild(l);
    }
    el.innerHTML = TEMPLATE;
    var q = function (n) { return el.querySelector('[data-f="' + n + '"]'); };
    var kb = null, chef = null, log = [];
    var saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ pan: chef.pan(), log: log.slice(-30) })); } catch (e) {} }

    function sourceHtml(ids) {
      var seen = {}, items = [];
      ids.forEach(function (id) { var s = kb.sources[id]; if (!s || seen[id]) return; seen[id] = 1; items.push(s.brothlore ? '<a href="' + esc(s.brothlore) + '">' + esc(s.title) + '</a> <span class="why">on BrothLore</span>' : s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a>' : esc(s.title)); });
      return items.length ? '<details class="src"><summary>Sources</summary><ul><li>' + items.join('</li><li>') + '</li></ul></details>' : '';
    }
    function bubble(m) {
      if (m.who === 'me') return '<div class="msg me">' + esc(m.text) + '</div>';
      var t = (m.timers || []).map(function (n) { return '<button type="button" class="btn sm ghost" data-timer="' + n + '">⏱ ' + n + ' min</button>'; }).join('');
      return '<div class="msg chef">' + m.html + (t ? '<div class="tline">' + t + '</div>' : '') + sourceHtml(m.sources || []) + (m.noNwym ? '' : '<button type="button" class="nwym" data-nwym>Not what you meant?</button>') + '</div>';
    }
    function render(scroll) {
      q('log').innerHTML = log.length ? log.map(bubble).join('') : '<p class="cs-h">Chef\u2019s Special</p><button type="button" class="cs-card" data-ask="Lil\u2019 Donies"><img src="/butterlore/kitchen/img/special-lil-donies.webp" alt="" title="Photo: Evan-Amos, public domain (Wikimedia Commons)"><span>Lil\u2019 Donies, made at homie</span></button><div class="msg chef"><p><b>Cooking right now?</b> Tell me what\u2019s in the pan, where it\u2019s at, and what you want it to become. I\u2019ll keep up with every step: heat, minutes, how to tell it\u2019s done, and why.</p><p>Baking instead? Ask for cookies, brownies, pancakes, biscuits, bread, pie crust or mini donuts from scratch. Or say \u201cpick a dinner\u201d and I\u2019ll pick one. I also know how to saut\u00e9, sear, make jerky, the French mother sauces, and dishes from French, Creole, Korean, Chinese, Japanese, Vietnamese, Thai, American, Italian, German, Arabic and Iranian kitchens. Ask how to braise, blanch, temper eggs or thaw safely, or \u201ctips for\u201d any recipe.</p><p>\ud83d\udcda <a href="/brothlore/">Chef Butter\u2019s bookshelf: free, open cookbooks on BrothLore</a></p></div>';
      var pan = chef.pan();
      q('pan').textContent = pan.protein || pan.meatWord || pan.veg.length ? 'In your pan: ' + chef.panName() + (pan.plan ? ' \u00b7 ' + kb.finishById(pan.plan).name : '') : '';
      var lastMsg = log[log.length - 1], ch = lastMsg && lastMsg.chips ? lastMsg.chips : chef.chips();
      q('chips').innerHTML = ch.map(function (c) { return '<button type="button" class="chip">' + esc(c) + '</button>'; }).join('');
      if (scroll) { var last = q('log').lastElementChild; if (last && last.scrollIntoView) last.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    }
    // Suggested answers (chips), "Start over" and food safety or allergy questions never count toward the free questions.
    function counts(text) { return !/^start over$/i.test(text) && !isSafety(text); }
    function send(text, chip) {
      text = String(text || '').trim(); if (!text || !chef) return;
      if (!chip && K.plus && counts(text) && !K.plus.use('chef', K.FREE.chef, 'That was your ' + K.FREE.chef + ' free chef questions for today. More tomorrow, or ask as much as you like with Plus. Food safety and allergy questions are always free.')) return;
      log.push({ who: 'me', text: text });
      var r = chef.reply(text);
      if (/^start over$/i.test(text)) log = [{ who: 'me', text: text }];
      log.push({ who: 'chef', html: r.html, sources: r.sources, timers: r.timers, chips: r.chips });
      save(); render(true); q('ask').value = '';
    }

    function startTimer(min) {
      if (K.addTimer) { K.addTimer(min, 'Chef timer'); return; }
      localTimers.push({ end: Date.now() + min * 60000 }); tick();
    }
    function tick() {
      var box = q('timers'); if (!box || !box.isConnected) return;
      var now = Date.now();
      box.innerHTML = localTimers.map(function (t, i) {
        var left = Math.max(0, Math.round((t.end - now) / 1000));
        return '<span class="timer' + (left ? '' : ' due') + '">⏱ ' + (left ? Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2) : 'Check it!') + ' <button type="button" data-stop="' + i + '" aria-label="Stop timer">✕</button></span>';
      }).join('');
      localTimers.forEach(function (t) { if (!t.rang && t.end <= now) { t.rang = true; try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {} try { var a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.6); } catch (e) {} } });
    }
    if (!K.addTimer) { var iv = setInterval(function () { if (!el.isConnected) { clearInterval(iv); return; } if (localTimers.length) tick(); }, 1000); }

    function setupVoice() {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition, btn = q('mic');
      if (!SR) { btn.hidden = true; return; }
      var rec = null, on = false;
      btn.addEventListener('click', function () {
        if (on) { rec && rec.stop(); return; }
        rec = new SR(); rec.lang = document.documentElement.lang || 'en-US'; rec.interimResults = true;
        var base = q('ask').value ? q('ask').value + ' ' : '';
        rec.onresult = function (e) { var s = ''; for (var i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; q('ask').value = base + s; if (e.results[e.results.length - 1].isFinal) send(q('ask').value); };
        rec.onend = rec.onerror = function () { on = false; btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false'); };
        on = true; btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); rec.start();
      });
    }

    var state = { protein: 'chicken', veg: ['onion', 'bell pepper'], stage: 'undercooked', goal: 'rice', style: 'auto', have: ['water', 'canned tomatoes'], riceGoing: false };
    function boxes(listx, sel, name) { return listx.map(function (x) { var on = sel.indexOf(x) >= 0; return '<label class="ing' + (on ? ' on' : '') + '"><input type="checkbox" data-k="' + name + '" value="' + esc(x) + '"' + (on ? ' checked' : '') + '>' + esc(x) + '</label>'; }).join(''); }
    function renderPlan() {
      var pl = plan(kb, state);
      q('planTitle').textContent = 'Your plan: ' + pl.title;
      q('needs').textContent = 'You need: ' + pl.needs;
      q('plan').innerHTML = pl.steps.map(function (s) {
        return '<li>' + (s.heat ? '<span class="heat heat-' + esc(s.heat) + '">' + esc(s.heat) + '</span>' : '') + (s.min ? ' <button type="button" class="btn sm ghost" data-timer="' + s.min + '">⏱ ' + s.min + ' min</button>' : '') + '<div>' + esc(s.text) + (s.why ? ' <span class="why">Why: ' + esc(s.why) + '</span>' : '') + '</div></li>';
      }).join('');
      q('done').innerHTML = pl.done.map(esc).join('<br>');
    }
    var planBuilt = false;
    function buildPlanner() {
      if (planBuilt) return; planBuilt = true;
      q('protein').innerHTML = '<option value="none">Just veggies</option>' + kb.proteins.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('');
      q('protein').value = state.protein;
      q('stage').innerHTML = STAGES.map(function (s) { return '<option value="' + s[0] + '">' + esc(s[1]) + '</option>'; }).join('');
      q('stage').value = state.stage;
      q('style').innerHTML = '<option value="auto">Pick for me</option>' + kb.finishes.map(function (f) { return '<option value="' + f.id + '">' + esc(f.name) + '</option>'; }).join('');
      q('veg').innerHTML = boxes(VEG, state.veg, 'veg');
      q('have').innerHTML = boxes(HAVE, state.have, 'have');
      renderPlan();
    }

    q('form').addEventListener('submit', function (e) { e.preventDefault(); send(q('ask').value); });
    q('chips').addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (b) send(b.textContent, true); });
    q('log').addEventListener('click', function (e) { var b = e.target.closest('.cs-card'); if (b) send(b.getAttribute('data-ask'), true); });
    q('new').addEventListener('click', function () { send('Start over'); });
    q('planner').addEventListener('toggle', function () { if (this.open && kb) buildPlanner(); });
    el.addEventListener('change', function (e) {
      var t = e.target; if (!t.closest('[data-f="planner"]')) return;
      var f = t.getAttribute('data-f');
      if (f === 'protein') state.protein = t.value;
      else if (f === 'stage') state.stage = t.value;
      else if (f === 'style') state.style = t.value;
      else if (f === 'rice') state.riceGoing = t.checked;
      else if (t.name === 'flyGoal') { state.goal = t.value; el.querySelectorAll('input[name=flyGoal]').forEach(function (r) { r.parentNode.classList.toggle('on', r.checked); }); }
      else if (t.dataset.k) {
        var arr = state[t.dataset.k];
        if (t.checked) { if (arr.indexOf(t.value) < 0) arr.push(t.value); } else state[t.dataset.k] = arr.filter(function (x) { return x !== t.value; });
        t.parentNode.classList.toggle('on', t.checked);
      }
      q('riceRow').hidden = state.goal !== 'rice';
      renderPlan();
    });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-timer]'); if (b) startTimer(+b.dataset.timer);
      var s = e.target.closest('[data-stop]'); if (s) { localTimers.splice(+s.dataset.stop, 1); tick(); }
      if (e.target.closest('[data-nwym]') && chef) {
        var r = chef.sorry();
        log.push({ who: 'chef', html: r.html, sources: [], timers: [], chips: r.chips, noNwym: true });
        save(); render(true); q('ask').focus();
      }
    });
    setupVoice();

    loadKB().then(function (k) {
      kb = k;
      var pan = saved && saved.pan;
      if (opts.starter) pan = null; // a new question from another page starts a fresh pan
      chef = Chef(kb, pan, { recipes: opts.recipes, pantry: opts.pantry });
      log = (!opts.starter && saved && saved.log) || [];
      // What's in the pantry nudges which sauce the chef suggests.
      if (opts.pantry && opts.pantry.length) {
        var w = wordsIn(opts.pantry.join(', '));
        if (!pan) chef.pan().have = w;
      }
      var words = {};
      kb.proteins.forEach(function (p) { p.aliases.forEach(function (a) { words[a] = 1; }); });
      kb.vegetables.forEach(function (v) { v.names.forEach(function (n) { words[n] = 1; }); });
      HAVE.concat(opts.pantry || []).forEach(function (h) { words['I added ' + String(h).toLowerCase()] = 1; });
      el.querySelector('#flyWords').innerHTML = Object.keys(words).sort().map(function (x) { return '<option value="' + esc(x) + '">'; }).join('');
      render(false);
      if (opts.starter) send(opts.starter);
    });
  }
  // Older kitchen page (static #v-fly, without the five-tab shell): mount on load.
  function autoMount() { var el = document.getElementById('v-fly'); if (el && !window.BLKitchen && !el.hasAttribute('data-mounted')) { el.setAttribute('data-mounted', ''); mount(el, {}); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount); else setTimeout(autoMount, 0);
})(typeof window !== 'undefined' ? window : globalThis);
