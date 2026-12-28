// The screen. Nothing typed, spoken, hummed or picked is saved, and none of it is sent anywhere:
// looking a name up downloads one numbered group of the public list and compares on the device.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var native = window.TM_NATIVE || null;       // set by the iPhone and Mac shells
  if (window.Phone) native = { speech: true, line: true, speak: true, share: window.Phone.canShare(), lineOn: window.Phone.lineOn(), post: function (m) { window.Phone.post(JSON.stringify(m)); } }; // Android
  var tab = 'name', close = null, flow = null, empties = 0, seen = {}, turn = 0, timer = 0, heard = [], shown = 0, takes = 0;
  var USES = [['Apps', ['9', '42']], ['Books and stickers', ['16']], ['Mugs', ['21']], ['Clothes', ['25']], ['Shows and lessons', ['41']], ['Anything', []]];
  var uses = {};
  var TABS = ['name', 'picture', 'jingle', 'more'];
  var WORD = { R: 'Registered', P: 'Pending', D: 'Closed' };

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) if (k === 'text') n.textContent = attrs[k]; else if (k === 'on') n.addEventListener('click', attrs[k]); else n.setAttribute(k, attrs[k]);
    (kids || []).forEach(function (c) { if (c) n.append(c); });
    return n;
  }
  // Words for a screen reader, which can't see that an answer appeared further down. Emptied first, so the same words twice are said twice.
  function tell(t) { clearTimeout(tell.t); $('told').textContent = ''; if (t) tell.t = setTimeout(function () { $('told').textContent = t; }, 120); }
  // A short note at the bottom. Without a time it stays until the next tap or key, so nobody has to read against a clock.
  function say(t, ms, quiet) { $('say').textContent = t; $('say').hidden = !t; clearTimeout(say.t); say.till = 0; if (t && !quiet) tell(t); if (t && ms) say.t = setTimeout(function () { $('say').hidden = true; }, ms); }
  function sayStay(t) { say(t); say.till = Date.now() + 1000; }
  ['pointerdown', 'keydown'].forEach(function (k) { document.addEventListener(k, function () { if (say.till && Date.now() > say.till) say(''); }, true); });
  function out() { $('out').replaceChildren.apply($('out'), Array.prototype.filter.call(arguments, Boolean)); }
  function link(url, attrs, kids) {
    var a = el('a', Object.assign({ href: url, target: '_blank', rel: 'noopener' }, attrs), kids);
    a.addEventListener('click', function (e) { if (native) { e.preventDefault(); native.post({ type: 'open', url: url }); } });
    return a;
  }

  function day(d) { return /^\d{8}$/.test(d) ? new Date(+d.slice(0, 4), d.slice(4, 6) - 1, +d.slice(6)).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : ''; }

  // ---- shared pieces ----
  function objectBy(r) {
    var d = TM.objectBy(r);
    return !d ? '' : 'published for opposition, objections due by ' + d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function row(r, why) {
    var facts = [why, objectBy(r), r[6], r[5] && 'filed ' + day(r[5]), r[4] && 'class ' + r[4].replace(/,/g, ', ')].filter(Boolean).join(', ');
    return el('li', {}, [link(TM.statusUrl(r[1]), {}, [el('span', { class: 'who' }, [el('b', { text: r[0] }), el('small', { text: facts })]), el('span', { class: 'pill ' + r[2], text: WORD[r[2]] })])]);
  }
  function list(title, rows, first) {
    if (!rows.length) return null;
    var box = el('section', {}, [el('h2', { text: title })]), ul = el('ul', { class: 'rows' }), at = 0;
    var more = el('button', { class: 'more', type: 'button', on: function () { add(20); } });
    function add(n) {
      var from = at; rows.slice(at, at + n).forEach(function (r) { ul.append(r.row ? row(r.row, r.how) : row(r)); }); at += n;
      if (from) ul.children[from].querySelector('a').focus();   // the button may go away, and the new ones are what was asked for
      more.hidden = at >= rows.length; more.textContent = 'Show more (' + (rows.length - at) + ' left)';
    }
    add(first); box.append(ul, more); return box;
  }
  function registries(name, all) {
    var groups = window.TM_REGISTRIES;
    function ul(items) {
      return el('ul', { class: 'rows' }, items.map(function (it) {
        var a = link(it.url.replace('{q}', encodeURIComponent(name || '')), {}, [el('span', { class: 'who' }, [el('b', { text: it.name }), el('small', { text: it.by })])]);
        // Copying has to start inside the tap, before the other site opens.
        if (name) a.addEventListener('click', function () { copy(name, it.url.indexOf('{q}') < 0); });
        return el('li', {}, [a]);
      }));
    }
    var rest = el('details', {}, [el('summary', { text: 'More countries' })]);
    groups.slice(1).forEach(function (g) { rest.append(el('h2', { text: g.group }), ul(g.items)); });
    return el('section', {}, [el('h2', { text: all || 'Check the official sites' }), ul(groups[0].items), rest]);
  }
  function copy(text, hint) {
    if (native) native.post({ type: 'copy', text: text });
    else if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function () {});
    if (hint) sayStay('Name copied. Paste it in the search box there.');
  }
  function face(v) {
    var p = $('pal'); p.classList.remove('go'); void p.getBoundingClientRect(); if (v) p.classList.add('go');
  }
  function verdict(kind, word, note) {
    face(kind);
    return el('div', { class: 'verdict ' + kind }, [el('h2', { class: 'ink hit', text: word }), el('p', { text: note })]);
  }
  // Why there is no answer, from the error lookup.js threw.
  function whyNot(e) {
    var code = e && e.code;
    if (code === 'unreadable') return 'Not checked. The US list is kept in plain English letters, so try the name the way it sounds.';
    if (code === 'partial') return 'Not checked. The US list is still loading. We haven’t found a match so far, but some marks aren’t in it yet.';
    if (code === 'rules') return 'Not checked. This app and the US list are different versions. Update the app, or try again later.';
    return navigator.onLine === false ? 'Not checked, because you are offline.' : 'Not checked. The US list can’t be reached right now.';
  }
  function noList(name, e) {
    face(''); tell(whyNot(e));
    out(el('p', { class: 'note', text: whyNot(e) + ' The official sites below are always up to date.' }), registries(name));
  }

  // ---- Plus ----
  var Plus = window.TMPlus;
  Plus.counted = function (day) { if (native) native.post({ type: 'counted', day: day }); };
  var STUCK = 'Plus can’t be bought right now, because the App Store isn’t answering. Your free uses still come back every day.', retried = false;
  function buy() { return [el('div', { class: 'buy' }, offers())]; }
  function offers() {
    var s = Plus.state();
    if (s.failed && !s.inside) return [el('p', { class: 'note', text: STUCK }), el('button', { type: 'button', class: 'more', text: 'Try again', on: function () { retried = true; tell('Asking the App Store…'); native.post({ type: 'prices' }); } })];
    if (s.inside) return [el('p', { class: 'note', text: 'Open the ' + window.TM_CONFIG.name + ' app to get Plus.' })];
    // The website can't sell Plus, so it sends people to the app instead.
    var go = s.url ? [el('p', {}, [el('a', { class: 'more', href: s.url, target: '_blank', rel: 'noopener', text: s.urlText || 'Get the app' })])] : (s.plans || [{ text: 'See Plus' }]).map(function (p) { return el('button', { type: 'button', class: 'big', text: p.text, on: function () { native.post({ type: 'plus', plan: p.id || '' }); } }); });
    return [s.price ? el('p', { text: s.price }) : null, s.trial ? el('p', { class: 'note', text: s.trial }) : null].concat(go);
  }
  // One allowance covers everything: a name, picture or jingle checked, or a tool opened. Each answer brings its links along.
  // Shown in place of an answer when today's free uses are gone. Only the official sites stay open.
  var MORE = 'You get ' + Plus.FREE + ' more tomorrow. Plus takes the daily limit off checks, tools and links.';
  function wall(name) {
    face(''); tell('You’ve had today’s ' + Plus.FREE + ' free uses. ' + MORE);
    out.apply(null, [el('h1', { text: 'You’ve had today’s ' + Plus.FREE + ' free uses' }), el('p', { class: 'note', text: MORE })].concat(buy(), [registries(name)]));
  }
  function left() {
    if (!Plus.limited()) return null;
    var n = Plus.left(); return el('p', { class: 'note', text: n ? n + ' free ' + (n === 1 ? 'use' : 'uses') + ' left today.' : 'That was your last free use today.' });
  }
  Plus.changed(function () {
    var s = Plus.state(), box = $('out').querySelector('.buy'), had = box && box.contains(document.activeElement), asked = retried;
    retried = false;
    // Only the buying part is drawn again, so the rest of the page and the cursor stay where they are.
    if (box && !s.member && (asked || tab !== 'more' || close)) {
      box.replaceChildren.apply(box, offers().filter(Boolean));
      if (had && box.querySelector('button')) box.querySelector('button').focus();
      if (asked) tell(s.failed ? STUCK : 'Plus can be bought again.');
      return;
    }
    if (tab === 'more' && !close) home(); else if (s.member && $('q').value) run();
  });

  // ---- name ----
  function classes() {
    var all = []; USES.forEach(function (u) { if (uses[u[0]]) all = all.concat(u[1]); });
    return uses.Anything ? [] : all;
  }
  function drawUses() {
    if ($('uses').firstChild) { USES.forEach(function (u, i) { $('uses').children[i].setAttribute('aria-pressed', !!uses[u[0]]); }); return; }
    $('uses').replaceChildren.apply($('uses'), USES.map(function (u) {
      return el('button', { type: 'button', 'aria-pressed': !!uses[u[0]], text: u[0], on: function () {
        if (u[0] === 'Anything') uses = { Anything: true }; else { delete uses.Anything; if (uses[u[0]]) delete uses[u[0]]; else uses[u[0]] = true; }
        if (!Object.keys(uses).length) uses = { Anything: true };
        drawUses(); if ($('q').value) run();
      } });
    }));
  }
  var CAUTION = 'This is a register search, not legal clearance. A trademark lawyer should check the final name before money goes into it.';

  async function checkName(name) {
    var me = ++turn;
    if (!name) { Plus.done('name'); face(''); home(); return; }
    seen.name = name;
    var c;
    try { c = await TM.check(name, classes()); }
    catch (e) { if (me === turn) noList(name, e); return; }
    if (me !== turn) return;
    if (!Plus.allow('name', name)) { wall(name); return; }
    var same = c.same && { R: 'This exact name is registered.', P: 'This exact name has a pending application.', D: 'This exact name was filed before and is closed.' }[c.same.row[2]];
    var why = {
      TAKEN: 'The same or nearly the same name is live on the kind of things you picked.',
      CLOSE: 'Something similar is live, or the same word is used on other things. Safest is to leave this one out.',
      CLEAR: 'Nothing the same or close is live on the US list. This is a register search, not legal clearance. Names in use without being registered can still have rights, so look outside the list too.'
    }[c.group];
    var v = verdict(c.group, { TAKEN: 'Taken', CLOSE: 'Close', CLEAR: 'We didn’t find a match' }[c.group], [same, why, 'US list as of ' + day(c.asOf) + (c.partial ? ', still loading, so there may be closer ones.' : '.')].filter(Boolean).join(' '));
    tell(name + ': ' + v.firstChild.textContent + '. ' + [same, why].filter(Boolean).join(' '));
    var busy = c.crowded.map(function (w) { return el('p', { class: 'note', text: '“' + w.word + '” is in ' + w.count.toLocaleString() + ' live US marks, so it is a crowded word.' }); });
    var dead = c.hits.filter(function (h) { return !h.live; });
    out.apply(null, [v, left(), window.TMUI.whose(name), crowd(c.live), list('Live marks to look at', c.live, 5)].concat(busy, [list('Closed ones', dead, 3), outside(name), books(name), registries(name),
      el('p', { class: 'note', text: 'Checked: ' + c.versions.map(function (x) { return x.text; }).join(', ') + ', and names that sound like them. ' + CAUTION }),
      el('button', { class: 'more', type: 'button', text: 'Copy this result', on: function () { copy(report(name, c)); say('Result copied', 4000); } })]));
  }
  // How crowded each kind of thing is with live marks like this one.
  function crowd(live) {
    var by = {}, name = { 9: 'Apps', 42: 'Apps', 16: 'Books and stickers', 21: 'Mugs', 25: 'Clothes', 41: 'Shows and lessons' };
    live.forEach(function (h) { var mine = {}; String(h.row[4]).split(',').forEach(function (k) { mine[name[k] || 'Other things'] = 1; }); Object.keys(mine).forEach(function (k) { by[k] = (by[k] || 0) + 1; }); });
    var keys = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }); if (live.length < 3) return null;
    return el('section', {}, [el('h2', { text: 'Where it is crowded' }), el('ul', { class: 'bars' }, keys.map(function (k) { var bar = el('i'); bar.style.width = Math.max(2, 100 * by[k] / by[keys[0]]) + '%'; return el('li', {}, [el('span', { text: k }), el('span', { class: 'track' }, [bar]), el('b', { text: by[k] })]); }))]);
  }
  function report(name, c) {
    var top = c.live[0] || c.hits[0], lines = [name + ': ' + { TAKEN: 'Taken', CLOSE: 'Close', CLEAR: 'We didn’t find a match' }[c.group]];
    if (top) lines.push('Closest match: ' + top.row[0] + ' (' + WORD[top.row[2]].toLowerCase() + '), owner ' + (top.row[6] || 'not listed') + ', class ' + top.row[4].replace(/,/g, ', ') + ', serial number ' + top.row[1], TM.statusUrl(top.row[1]));
    if (top && objectBy(top.row)) lines.push('It is ' + objectBy(top.row) + '.');
    lines.push('Searched ' + new Date().toLocaleDateString(undefined, { dateStyle: 'long' }) + ', US list as of ' + day(c.asOf) + '.', CAUTION);
    return lines.join('\n');
  }

  // Stores, web, domains and social pages. These do send the name out, so each one waits for a tap.
  function outside(name) {
    var q = encodeURIComponent(name), tag = TM.normalize(name).replace(/ /g, '');
    var res = el('div', {}), row = el('div', { class: 'outs' }, [
      el('button', { type: 'button', text: 'App Store and domains', on: function () { if (this.getAttribute('aria-disabled')) return; this.setAttribute('aria-disabled', 'true'); stores(name, tag, res); } })].concat([
      [window.TM_NATIVE ? 'Other app stores' : 'Google Play', 'https://play.google.com/store/search?c=apps&q=' + q], ['Web', 'https://www.google.com/search?q=%22' + q + '%22'],
      ['Instagram', 'https://www.instagram.com/' + tag + '/'], ['TikTok', 'https://www.tiktok.com/@' + tag], ['YouTube', 'https://www.youtube.com/@' + tag], ['X', 'https://x.com/' + tag]
    ].map(function (l) { return link(l[1], { text: l[0] }); })));
    return el('section', {}, [el('h2', { text: 'Look outside the list' }), el('p', { class: 'note', text: 'Tapping one of these sends the name to that site.' }), row, res]);
  }
  // Reference sites, folded into one line. {q}, {-}, {_} and {+} are the word with its spaces written the way that site wants.
  var BOOKS = [
    ['Thesauruses', [['Thesaurus.com', 'https://www.thesaurus.com/browse/{q}'], ['Merriam-Webster', 'https://www.merriam-webster.com/thesaurus/{q}'], ['Cambridge', 'https://dictionary.cambridge.org/thesaurus/{-}'], ['Collins', 'https://www.collinsdictionary.com/dictionary/english-thesaurus/{-}'],
      ['Power Thesaurus', 'https://www.powerthesaurus.org/{_}/synonyms'], ['WordHippo', 'https://www.wordhippo.com/what-is/another-word-for/{_}.html'], ['OneLook', 'https://www.onelook.com/thesaurus/?s={q}'], ['Reverso', 'https://synonyms.reverso.net/synonym/en/{q}'],
      ['Free Thesaurus', 'https://www.freethesaurus.com/{+}'], ['YourDictionary', 'https://thesaurus.yourdictionary.com/{-}'], ['Synonym.com', 'https://www.synonym.com/synonyms/{-}'], ['Related Words', 'https://relatedwords.org/relatedto/{q}']]],
    ['Encyclopedias', [['Wikipedia', 'https://en.wikipedia.org/w/index.php?search={q}'], ['Simple Wikipedia', 'https://simple.wikipedia.org/w/index.php?search={q}'], ['Britannica', 'https://www.britannica.com/search?query={q}'], ['Encyclopedia.com', 'https://www.encyclopedia.com/gsearch?q={q}'],
      ['Free Dictionary', 'https://encyclopedia.thefreedictionary.com/{+}'], ['New World', 'https://www.newworldencyclopedia.org/entry/Special:Search?search={q}'], ['World History', 'https://www.worldhistory.org/search/?q={q}'], ['Canadian', 'https://www.thecanadianencyclopedia.ca/en/search?search={q}'],
      ['Jewish', 'https://www.jewishencyclopedia.com/search?keywords={q}'], ['Stanford Philosophy', 'https://plato.stanford.edu/search/searcher.py?query={q}']]],
    ['Dictionaries', [['Merriam-Webster', 'https://www.merriam-webster.com/dictionary/{q}'], ['Dictionary.com', 'https://www.dictionary.com/browse/{q}'], ['American Heritage', 'https://www.ahdictionary.com/word/search.html?q={q}'], ['Wiktionary', 'https://en.wiktionary.org/w/index.php?search={q}'],
      ['Wordnik', 'https://www.wordnik.com/words/{q}'], ['Etymonline', 'https://www.etymonline.com/search?q={q}']]]
  ];
  // These books list single words, so a name of several words starts on its first one.
  function books(name) {
    var whole = name.trim().replace(/\s+/g, ' '), words = whole.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^\p{L}\p{N}'’]+/u).filter(function (w) { return w.length > 2; }).slice(0, 4);
    if (words.length > 1) words.push(whole); else words = [whole];
    var picks = el('div', { class: 'uses', role: 'group', 'aria-label': 'Word to look up' }), rows = el('div', {});
    function show(w) {
      if (picks.firstChild) words.forEach(function (x, i) { picks.children[i].setAttribute('aria-pressed', x === w); });
      else if (words.length > 1) picks.append.apply(picks, words.map(function (x) { return el('button', { type: 'button', 'aria-pressed': x === w, text: x, on: function () { show(x); } }); }));
      rows.replaceChildren.apply(rows, BOOKS.map(function (b) {
        return el('p', { class: 'refs' }, [el('b', { text: b[0] })].concat(b[1].map(function (l) {
          return link(l[1].replace(/\{(.)\}/, function (_, how) { return encodeURIComponent(how === 'q' ? w : w.toLowerCase()).replace(/%20/g, how === 'q' ? '%20' : how); }), { text: l[0] });
        })));
      }));
    }
    show(words[0]); if (words.length < 2) picks.hidden = true;
    return el('details', {}, [el('summary', { text: 'Thesaurus and encyclopedia links' }), el('p', { class: 'note', text: 'Tapping one of these sends the word to that site.' }), picks, rows]);
  }
  async function stores(name, tag, box) {
    box.replaceChildren(el('p', { class: 'note', text: 'Checking…' })); tell('Checking the App Store and domains');
    var parts = [];
    var ask = function (kind) { return fetch('https://itunes.apple.com/search?limit=5&country=US&' + kind + '&term=' + encodeURIComponent(name)).then(function (r) { return r.json(); }); };
    var dom = function (tld, url) { return fetch(url + tag + '.' + tld).then(function (r) { return r.ok ? 'registered' : r.status === 404 ? 'open' : 'unknown'; }).catch(function () { return 'unknown'; }); };
    var got = await Promise.allSettled([ask('entity=software'), ask('media=podcast'), dom('com', 'https://rdap.verisign.com/com/v1/domain/'), dom('net', 'https://rdap.verisign.com/net/v1/domain/')]);
    ['Apps', 'Podcasts'].forEach(function (t, i) {
      var g = got[i], ul = el('ul', { class: 'rows' });
      if (g.status !== 'fulfilled') { parts.push(el('p', { class: 'note', text: t + ': the App Store didn’t answer.' })); return; }
      parts.push(el('h2', { text: t + (g.value.results.length ? ' that come up' : ': nothing came up') }));
      g.value.results.forEach(function (a) { var u = a.trackViewUrl || a.collectionViewUrl; if (/^https:/.test(u)) ul.append(el('li', {}, [link(u, {}, [el('span', { class: 'who' }, [el('b', { text: a.trackName || a.collectionName }), el('small', { text: a.artistName })])])])); });
      if (ul.children.length) parts.push(ul);
    });
    var words = { registered: ' is registered.', open: ' looks open.', unknown: ' couldn’t be checked.' };
    parts.push(el('p', { class: 'note', text: tag + '.com' + words[got[2].value] + ' ' + tag + '.net' + words[got[3].value] }));
    box.replaceChildren.apply(box, parts); tell(parts.filter(function (p) { return p.tagName !== 'UL'; }).map(function (p) { return p.textContent; }).join('. '));
  }

  // ---- picture ----
  function logos(serials) {
    return el('ul', { class: 'logos' }, serials.map(function (s) { return el('li', {}, [link(TM.statusUrl(s), {}, [el('img', { src: TM.imageUrl(s), alt: 'Logo filed under US number ' + s, loading: 'lazy' }), document.createTextNode(s)])]); }));
  }
  async function checkPicture(words) {
    var me = ++turn, ts = TM.terms(words); seen.pictureWords = words || seen.pictureWords;
    var image = registries('', 'Search by the picture itself');
    image.querySelector('details').remove(); image.querySelectorAll('li')[0].remove();
    image.append(el('p', { class: 'note', text: 'Both of these let you upload your picture and find logos that look like it.' }));
    if (!ts.length) { Plus.done('picture'); face(''); out(el('p', { class: 'note', text: 'Say or type what is in the picture, like “cat, moon”, to see logos that have the same things in them.' }), image); return; }
    var got;
    try { got = await TM.pictures(ts); } catch (e) { if (me === turn) { noList('', e); $('out').lastChild.replaceWith(image); } return; }
    if (me !== turn) return;
    if (!Plus.allow('picture', words)) { wall(''); return; }
    var hits = got.hits;
    face(hits.length ? 'P' : 'N');
    var ul = logos([]), at = 0;
    var more = el('button', { class: 'more', type: 'button', text: 'Show more logos', on: add });
    function add() {
      var from = at; ul.append.apply(ul, logos(hits.slice(at, at + 24)).childNodes); at += 24; if (from) ul.children[from].firstChild.focus(); more.hidden = at >= hits.length;
    }
    add(); tell(hits.length ? hits.length + ' live US logos with ' + ts.join(', ') : 'Nothing live is described with ' + ts.join(', '));
    out(el('h2', { text: hits.length ? 'Live US logos with ' + ts.join(', ') : 'Nothing live is described with ' + ts.join(', ') }),
      hits.length ? el('p', { class: 'note', text: got.matched > 1 ? 'The ones that match the most words come first.' : 'Newest first.' }) : null, ul, more, image);
  }
  function takePicture(file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      seen.picture = fr.result; seen.pictureWords = $('q').value; $('shot').src = fr.result; $('shot').hidden = false; $('pickText').textContent = 'Change picture';
      if (native && native.ocr) native.post({ type: 'ocr', data: String(fr.result).split(',')[1] });
    };
    fr.readAsDataURL(file);
    if (!$('q').value) checkPicture('');
  }
  // Words found in the picture by the phone itself.
  var reader = null;
  function read(file, done) { var fr = new FileReader(); reader = done; fr.onload = function () { native.post({ type: 'ocr', data: String(fr.result).split(',')[1] }); }; fr.readAsDataURL(file); }
  window.tmOcr = function (words) {
    if (reader) { var r = reader; reader = null; r(words); return; }
    if (tab !== 'picture' || !words) return;
    var old = $('ocr'); if (old) old.remove();
    $('out').prepend(el('button', { class: 'more', id: 'ocr', type: 'button', text: 'Check the words in it: ' + words, on: function () { pick('name'); $('q').value = words; run(); } }));
  };

  // ---- jingle ----
  async function checkJingle(words) {
    var me = ++turn, ts = TM.terms(words), notes = heard.slice(); if (notes.length > 2) seen.notes = notes;
    $('tune').replaceChildren.apply($('tune'), notes.map(function (n) { return el('span', { text: TM.noteName(n) }); }));
    $('tune').hidden = !notes.length;
    var sites = registries(words);
    if (!ts.length && notes.length < 3) { Plus.done('jingle'); face(''); out(el('p', { class: 'note', text: notes.length ? 'Keep going, three notes or more.' : 'Press the microphone and hum your jingle, or type its words.' }), notes.length ? null : soundFile()); return; }
    var all;
    try { all = await TM.sounds(); } catch (e) { if (me === turn) noList(words, e); return; }
    if (me !== turn) return;
    if (!Plus.allow('jingle', words || 'hummed ' + takes)) { stop(); wall(words); return; }
    var hits = all.map(function (r) {
      var text = ' ' + TM.normalize(r[0] + ' ' + r[7]) + ' ', s = 0;
      ts.forEach(function (t) { if (text.indexOf(' ' + t) >= 0) s += 1 / ts.length; });
      var tune = notes.length > 2 ? Math.max.apply(null, [0].concat(TM.notesInText(r[7]).map(function (run) { return TM.tuneScore(notes, run); }))) : 0;
      return { r: r, s: Math.max(s >= 0.5 ? s : 0, tune >= 0.7 ? tune : 0) };
    }).filter(function (h) { return h.s; }).sort(function (a, b) { return b.s - a.s; });
    if (!hits.length && all.partial) { noList(words, { code: 'partial' }); return; }
    face(hits.length ? 'P' : 'N'); sum = hits.length ? Math.min(30, hits.length) + ' sound marks come close' : 'Nothing close among the US sound marks'; if (!on) tell(sum);
    var ul = el('ul', { class: 'rows' });
    hits.slice(0, 30).forEach(function (h) {
      var r = h.r;
      ul.append(el('li', {}, [link(TM.statusUrl(r[1]), {}, [el('span', { class: 'who' }, [el('b', { text: r[0] || r[6] || 'Sound mark ' + r[1] }), el('small', { text: r[7].length > 220 ? r[7].slice(0, 220) + '…' : r[7] })]), el('span', { class: 'pill ' + r[2], text: WORD[r[2]] })])]));
    });
    out(el('h2', { text: hits.length ? 'Sound marks that come close' : 'Nothing close among the US sound marks' }), hits.length ? ul : null,
      el('p', { class: 'note', text: 'This compares with the written descriptions of ' + all.length.toLocaleString() + ' US sound marks. Many don’t list their notes, and a song can be protected by copyright without being a trademark.' }), left(), sites);
  }

  // A recording works too. It is opened on the device and only its notes are used.
  function soundFile() {
    var input = el('input', { type: 'file', accept: 'audio/*', id: 'soundFile' }), text = el('span', { text: 'Or choose a sound file' });
    input.addEventListener('change', async function () {
      if (!this.files[0]) return;
      text.textContent = 'Listening to it…'; tell(text.textContent);
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      try {
        var b = await ctx.decodeAudioData(await this.files[0].arrayBuffer()), d = b.getChannelData(0), k = Math.max(1, Math.round(b.sampleRate / 11025)), rate = b.sampleRate / k, n = Math.round(rate * 0.046), t = new TM.NoteTracker(), f = new Float32Array(n);
        for (var at = 0; at + n * k <= d.length && at < b.sampleRate * 30; at += n * k) { for (var i = 0; i < n; i++) { var s = 0; for (var j = 0; j < k; j++) s += d[at + i * k + j]; f[i] = s / k; } t.push(TM.pitch(f, rate)); }
        takes++; Plus.done('jingle'); heard = t.notes.slice(0, 24);
        if (heard.length > 2) checkJingle(''); else tell(text.textContent = 'I couldn’t pick out a clear tune. One voice or instrument works best.');
      } catch (e) { tell(text.textContent = 'This file couldn’t be opened. Try MP3 or WAV.'); }
      ctx.close();
    });
    return el('label', { class: 'pick' }, [text, input]);
  }

  // ---- speaking and humming ----
  var on = false, rec = null, audio = null, level = 0, frame = 0, tracker = null, sum = '', spare = new Float32Array(0);
  function wave() {
    if (!on || matchMedia('(prefers-reduced-motion:reduce)').matches) { $('wave').setAttribute('d', 'M20 24H240'); return; }   // the line still turns gold
    frame++;
    var a = 2 + Math.min(1, level * 9) * 11, d = 'M20 18';
    for (var x = 28; x <= 240; x += 8) d += 'L' + x + ' ' + (18 + Math.sin(x / 13 + frame / 6) * a * Math.sin((x - 20) / 70)).toFixed(1);
    $('wave').setAttribute('d', d); level *= 0.94; requestAnimationFrame(wave);
  }
  function setOn(v, text) {
    if (on === v) return;
    on = v; $('app').classList.toggle('on', v); 
    document.querySelectorAll('.mic').forEach(function (m) { m.setAttribute('aria-pressed', v); });
    say(v ? text : '', 0, true); if (v) wave();   // not read out, or the microphone would hear it
  }
  function start() {
    if (on) return;
    if (tab === 'jingle') return hum();
    empties = 0; hear();
  }
  function hear() {
    if (native && native.speech) { setOn(true, flow ? 'Listening, press again when done' : 'Listening'); native.post({ type: 'listen' }); return; }
    var S = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!S) { $('q').focus(); sayStay('Speaking isn’t available in this browser. Try Chrome or Safari, or type it.'); return; }
    rec = new S(); rec.interimResults = true; rec.continuous = !!flow; rec.lang = navigator.language || 'en-US';
    rec.onresult = function (e) { var r = e.results[e.results.length - 1]; level = 0.8; window.tmHeard(r[0].transcript, r.isFinal); };
    rec.onerror = function (e) { setOn(false); if (e.error !== 'aborted') sayStay({ 'not-allowed': 'Microphone access is off for this page. Allow it in your browser’s settings.', 'service-not-allowed': 'Turn on Dictation in this device’s settings, then try again.', 'audio-capture': 'I can’t find a microphone.', network: 'Speaking isn’t available in this browser. Try Chrome or Safari, or type it.' }[e.error] || 'I didn’t catch that. Press the microphone to try again.'); };
    rec.onend = function () { setOn(false); };
    setOn(true, flow ? 'Listening, press again when done' : 'Listening'); rec.start();
  }
  var asking = false; // waiting for the person to allow the microphone
  async function hum() {
    if (asking) return;
    takes++; Plus.done('jingle'); heard = []; tracker = new TM.NoteTracker(); spare = new Float32Array(0); $('q').value = ''; $('clear').hidden = true; checkJingle('');
    if (native && native.speech) { setOn(true, 'Hum your jingle, press again when done'); native.post({ type: 'hum' }); return; }
    try {
      asking = true;
      var stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
      var ctx = new (window.AudioContext || window.webkitAudioContext)(), an = ctx.createAnalyser(), buf;
      await ctx.resume(); an.fftSize = 2048; buf = new Float32Array(an.fftSize);
      ctx.createMediaStreamSource(stream).connect(an);
      audio = { stop: function () { clearInterval(audio.id); stream.getTracks().forEach(function (t) { t.stop(); }); ctx.close(); audio = null; } };
      audio.id = setInterval(function () { an.getFloatTimeDomainData(buf); listenTo(buf, ctx.sampleRate); }, 45);
      setOn(true, 'Hum your jingle, press again when done');
    } catch (e) { sayStay('The microphone isn’t available. You can type the words of the jingle instead.'); }
    asking = false;
  }
  function listenTo(buf, rate) {
    // Voices sit well under 1 kHz, so work at about 11 kHz to keep this light.
    var k = Math.max(1, Math.round(rate / 11025)), small = new Float32Array(Math.floor(buf.length / k)), e = 0;
    for (var i = 0; i < small.length; i++) { var s = 0; for (var j = 0; j < k; j++) s += buf[i * k + j]; small[i] = s / k; e += small[i] * small[i]; }
    level = Math.max(level, Math.sqrt(e / small.length) * 3);
    if (tracker.push(TM.pitch(small, rate / k))) { heard = tracker.notes.slice(-24); checkJingle(''); }
  }
  // Sound from the phone shell: base64 of 16-bit samples.
  window.tmAudio = function (b64, rate) {
    if (!on || !tracker) return;
    var s = atob(b64), n = s.length >> 1, a = new Float32Array(spare.length + n), i, size = Math.round(rate * 0.046);
    a.set(spare);
    for (i = 0; i < n; i++) { var v = s.charCodeAt(2 * i) | s.charCodeAt(2 * i + 1) << 8; a[spare.length + i] = (v > 32767 ? v - 65536 : v) / 32768; }
    for (i = 0; i + size <= a.length; i += size) listenTo(a.subarray(i, i + size), rate);
    spare = a.slice(i);
  };
  window.tmLevel = function (v) { level = Math.max(level, v); };
  function stop() {
    if (!on) return;
    if (native && native.speech) native.post({ type: 'stop' }); else if (audio) audio.stop(); else if (rec) rec.stop();
    setOn(false); if (tab === 'jingle' && heard.length > 2) tell(sum);
  }
  // Short spoken filler is dropped, so "what about Moon Pocket" checks Moon Pocket.
  window.tmHeard = function (text, final) {
    if (tab === 'jingle') return;
    if (flow) { if (final) { empties = 0; if (text) flow(String(text)); if (native && on) native.post({ type: 'listen' }); } else say(String(text).slice(-60), 0, true); return; }
    text = String(text).trim().replace(/^(?:(?:um+|uh+|okay|ok|so|check|search(?: for)?|look up|what about|how about|is)\s+)+(?=\S)/i, '').replace(/[.?!]+$/, '');
    if (!text) { if (final) stop(); return; }
    $('q').value = text; $('clear').hidden = false; if (final) { stop(); run(); }
  };
  window.tmStopped = function (why) {
    // While thinking out loud, a pause is not the end.
    if (flow && on && ++empties < 4) { native.post({ type: 'listen' }); return; } setOn(false); if (why) sayStay(why); };
  window.tmLine = function (v) { native.lineOn = v; if (tab === 'name' && !$('q').value) home(); };
  window.tmStart = function (mode) { hideCards(true); if (flow) { start(); return; } if (mode && mode !== tab) pick(mode); start(); };

  // The microphone people can see: one press starts, the next one stops. The second half of a double press is ignored.
  function mic(words) {
    if (native && !native.speech) return null;
    var b = el('button', { class: words ? 'mic words' : 'mic', type: 'button', 'aria-label': words || 'Speak', 'aria-pressed': 'false', title: words || 'Speak' }), then = 0;
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
    if (words) b.append(words);
    b.addEventListener('click', function () { var now = Date.now(); if (now - then < 450) return; then = now; if (on) stop(); else start(); });
    return b;
  }
  // On the line, only a double tap starts or stops, so a stray thumb does nothing. Keyboards, switches and screen readers use the microphone in the box, which does the same.
  var last = 0;
  $('line').addEventListener('click', function (e) {
    if (e.detail === 0) { if (on) stop(); else start(); return; }
    var now = Date.now();
    if (now - last < 450) { last = 0; if (on) stop(); else start(); }
    else { last = now; if (!on && shown < 2) { shown++; setTimeout(function () { if (last && !on) say('Double tap the line to ' + (tab === 'jingle' ? 'hum' : 'speak'), 4000, true); }, 460); } }
  });

  // ---- wiring ----
  function tools() {
    var locked = Plus.limited(), s = Plus.state();
    out(locked ? el('p', { class: 'note', text: Plus.left() ? 'Opening a tool is one of your ' + Plus.FREE + ' free uses a day. You have ' + Plus.left() + ' left.' : 'You’ve had today’s ' + Plus.FREE + ' free uses. ' + MORE }) : null, el('ul', { class: 'rows' }, window.TMUI.tools.map(function (t) {
      return el('li', {}, [el('button', { class: 'link', type: 'button', on: function () { Plus.next('count'); if (Plus.allow('tool', t[0])) tool(t); else offer(t); } }, [el('span', { class: 'who' }, [el('b', { text: t[0] }), el('small', { text: t[1] })])])]);
    })), locked ? el('section', {}, [el('h2', { text: 'Plus: unlimited checks and tools' })].concat(buy())) :
      s.member ? el('section', {}, [el('h2', { text: 'Plus is on. Thank you!' }), s.inside ? null : el('button', { class: 'more', type: 'button', text: 'Manage my plan', on: function () { native.post({ type: 'plan' }); } })]) : null,
      native && native.cards ? el('button', { class: 'more', type: 'button', text: 'How to check from other apps', on: showCards }) : null,
      // Both stores ask for the policy inside the app, and Google for who the list comes from.
      native ? el('section', {}, [el('p', { class: 'note', text: 'The list comes from public files of the US Patent and Trademark Office, which doesn\u2019t run or endorse this app.' }), link('https://brunchlore.com/privacy/#bilklore', { class: 'more', text: 'Privacy policy' })]) : null);
  }
  function offer(t) {
    from = t[0];
    out.apply(null, [el('button', { class: 'more', type: 'button', text: '‹ All tools', on: back }), el('h1', { text: t[0], tabindex: '-1' }), el('p', { class: 'note', text: 'You’ve had today’s ' + Plus.FREE + ' free uses. ' + MORE })].concat(buy()));
    scrollTo(0, 0); $('out').querySelector('h1').focus();
  }
  var from = '';   // the tool that was open, to go back to its place in the list
  function back() { pick('more'); Array.prototype.forEach.call($('out').querySelectorAll('button.link'), function (b) { if (b.querySelector('b').textContent === from) b.focus(); }); }
  function tool(t) {
    var box = el('div', { class: 'tool' });
    out(el('button', { class: 'more', type: 'button', text: '‹ All tools', on: back }), el('h1', { text: t[0], tabindex: '-1' }), left(), box);
    from = t[0]; close = t[2](box) || null; scrollTo(0, 0); $('out').querySelector('h1').focus();
  }
  function home() {
    if (tab === 'more') return tools();
    out(tab === 'name' ? registries('', 'Or go straight to the official sites') : null);
    if (tab === 'name' && native && native.line) {
      $('out').append(el('button', { class: 'more', type: 'button', text: native.lineOn ? 'Hide the line over other apps' : 'Show the line over other apps', on: function () { native.post({ type: 'line' }); } }));
    }
    if (tab === 'picture') checkPicture(''); if (tab === 'jingle') checkJingle('');
  }
  // Three cards the first time the iPhone app opens. Sharing comes first: it works from any app. More shows them again.
  var SEEN = 'bilklore.cards', cards = null, opener = null;
  function scene(kids) { return el('div', { class: 'scene', 'aria-hidden': 'true' }, kids); }
  function showCards() {
    var app = window.TM_CONFIG.name, name = 'Gwimbleforth', at = 0;
    var said = function () { return el('div', { class: 'said', text: 'We didn\u2019t find a match' }); };
    var pen = document.createElement('div'); pen.innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
    var note = el('div', { text: 'What about ' }); note.append(el('mark', { text: name }), ' for the shop?');
    var keys = ['qwertyuiop', 'asdfghjkl'].map(function (r) { return el('span', {}, r.split('').map(function (c) { return el('i', { text: c }); })); });
    var all = [
      ['Check a name from any app', ['Select a name, tap Share, then tap ' + app + '. The answer opens right there. Pictures work too.', 'Don\u2019t see Share? Tap the arrow in the small menu. Don\u2019t see ' + app + '? Swipe along the apps and tap More.'],
        [note, el('div', { class: 'step', text: 'Share' }), el('div', { class: 'via' }, [el('img', { src: 'icon.png', alt: '' }), el('span', { text: app })]), said()]],
      ['Say it from your Home Screen', ['Tap the ' + app + ' widget and say your idea. In the app, press the microphone or type it.', 'To add it, touch and hold the Home Screen, tap Edit, then Add Widget, and search for ' + app + '.'],
        [el('div', { class: 'widget' }, [el('b', { text: 'Check a name' }), el('i')]), el('div', { class: 'typed' }, [el('span', { text: name }), pen.firstChild])]],
      ['Check while you type', ['Add the ' + app + ' keyboard, and tap a name above the keys to check it.', 'In Settings, open General, Keyboard, Keyboards, Add New Keyboard and pick ' + app + '. Then tap ' + app + ' and turn on Allow Full Access, so it can look at the list.'],
        [el('div', { text: 'Dear ' + name + ',' }), el('div', { class: 'board' }, [el('b', { text: name })].concat(keys))]]
    ].map(function (c, i) { return el('section', { class: 'card', 'aria-label': 'Card ' + (i + 1) + ' of 3' }, [el('div', {}, [scene(c[2]), el('h2', { text: c[0], tabindex: '-1' })].concat(c[1].map(function (t) { return el('p', { text: t }); })))]); });
    var deck = el('div', { class: 'deck' }, all), dots = el('div', { class: 'dots', 'aria-hidden': 'true' }, all.map(function () { return el('i'); }));
    var next = el('button', { class: 'big', type: 'button', on: function () { if (at === all.length - 1) return hideCards(); turnTo(at + 1); } });
    function mark(i) {
      at = i; next.textContent = i === all.length - 1 ? 'Start checking' : 'Next';
      all.forEach(function (c, k) { c.inert = k !== i; dots.children[k].className = k === i ? 'at' : ''; });
    }
    function turnTo(i) { mark(i); deck.scrollTo({ left: i * deck.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); all[i].querySelector('h2').focus({ preventScroll: true }); }
    var rest = 0; deck.addEventListener('scroll', function () { clearTimeout(rest); rest = setTimeout(function () { var i = Math.round(deck.scrollLeft / deck.clientWidth); if (i !== at) mark(i); }, 120); });
    cards = el('div', { class: 'cards', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'How ' + app + ' works' }, [el('button', { class: 'more skip', type: 'button', text: 'Skip', on: hideCards }), deck, dots, next]);
    cards.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideCards(); });
    opener = document.activeElement; $('app').inert = true; document.body.append(cards); mark(0); all[0].querySelector('h2').focus({ preventScroll: true });
  }
  // later: the widget or Siri opened the app, so the cards wait for the next opening.
  function hideCards(later) {
    if (!cards) return;
    cards.remove(); cards = null; $('app').inert = false; (opener && opener !== document.body && opener.isConnected ? opener : $('t-' + tab)).focus();
    if (later !== true) try { localStorage.setItem(SEEN, '1'); } catch (e) { /* they show again next time */ }
  }
  function firstTime() { try { return !localStorage.getItem(SEEN); } catch (e) { return false; } }
  function run() { clearTimeout(timer); var v = $('q').value.trim(); $('clear').hidden = !v; if (tab === 'name') checkName(v); else if (tab === 'picture') checkPicture(v); else checkJingle(v); }
  function pick(t) {
    stop(); if (close) { close(); close = null; } tab = t; turn++; heard = []; $('ask').hidden = $('lab').hidden = t === 'more'; $('out').setAttribute('aria-labelledby', 't-' + t); tell(''); $('line').parentNode.hidden = t === 'more';
    TABS.forEach(function (k) { $('t-' + k).setAttribute('aria-selected', k === t); $('t-' + k).tabIndex = k === t ? 0 : -1; });
    $('pick').hidden = t !== 'picture'; $('uses').hidden = t !== 'name'; $('tune').hidden = true;
    var label = { name: 'Your name idea', picture: 'What’s in the picture?', jingle: 'Words in the jingle', more: '' }[t];
    $('lab').textContent = label; $('q').value = ''; $('clear').hidden = true;
    if (t !== 'picture') { $('shot').hidden = true; $('shot').removeAttribute('src'); $('file').value = ''; $('pickText').textContent = 'Choose a picture or take one'; }
    face(''); home();
  }
  TABS.forEach(function (k, i, all) {
    $('t-' + k).addEventListener('click', function () { pick(k); });
    $('t-' + k).addEventListener('keydown', function (e) { var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -i, End: all.length - 1 - i }[e.key]; if (d !== undefined) { e.preventDefault(); var n = all[(i + d + all.length) % all.length]; pick(n); $('t-' + n).focus(); } });
  });
  $('q').addEventListener('input', function () { if (tab === 'jingle') heard = []; clearTimeout(timer); timer = setTimeout(run, 700); $('clear').hidden = !$('q').value; });
  $('ask').addEventListener('submit', function (e) { e.preventDefault(); run(); $('q').blur(); });
  $('clear').addEventListener('click', function () { $('q').value = ''; run(); $('q').focus(); });
  $('file').addEventListener('change', function () { takePicture(this.files[0]); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  // Shared with ideas.js, which adds the tools and then calls start().
  window.TMUI = {
    el: el, link: link, list: list, logos: logos, whyNot: whyNot, classes: classes, read: read, native: native, last: seen, tools: [], whose: function () { return null; },
    checkName: function (n) { window.tmCheck(n); scrollTo(0, 0); $('out').focus({ preventScroll: true }); }, tell: tell,
    flow: function (f) { stop(); flow = f; $('line').parentNode.hidden = !f; },
    mic: mic, books: books,
    start: boot
  };
  function boot() {
    var wide = matchMedia('(min-width:880px)'), turned = function () { $('tabs').setAttribute('aria-orientation', wide.matches ? 'vertical' : 'horizontal'); }; wide.addEventListener('change', turned); turned();
    USES.slice(0, 5).forEach(function (u) { uses[u[0]] = true; }); drawUses();
    document.title = window.TM_CONFIG.name || document.title;
    $('brand').textContent = document.title; $('motto').textContent = window.TM_CONFIG.subtitle || '';
    if (mic()) $('mic').replaceWith(mic());
    pick('name');
  // index.html#q=Moon%20Pocket opens with the name filled in and checked.
  function fromAddress() {
    var q = new URLSearchParams(location.hash.slice(1)).get('q');
    if (q) { if (tab !== 'name') pick('name'); $('q').value = q.trim().slice(0, 120); run(); }
  }
  window.addEventListener('hashchange', fromAddress); fromAddress();
  window.tmCheck = function (name) { if (tab !== 'name') pick('name'); $('q').value = String(name).trim().slice(0, 120); run(); };
  if (native && native.cards && firstTime()) showCards();
  if (native) native.post({ type: 'ready' });
  }
})();
