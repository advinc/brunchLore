// Name matching, shared by the app pages and the tests. No network, no storage.
// index/build.py has the same normalize / soundKey / shard rules. tests/parity checks that they agree.
(function (root) {
  'use strict';
  // Raise this here and in index/build.py whenever normalize, soundKey, fold, shard or the row order changes.
  var RULES = 2;
  function normalize(s) {
    return String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/&/g, ' and ').replace(/['\u2019.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  // Marks that sound alike share a key: KWIK KOPY and QUICK COPY both give kp, NETFLIX and NETFLICKS both give ntflks.
  function soundKey(s) {
    var t = normalize(s).replace(/ /g, '');
    if (!t) return '';
    t = t.replace(/^(kn|gn|pn)/, 'n').replace(/^gh/, 'g').replace(/^wr/, 'r').replace(/^x/, 's').replace(/x/g, 'ks')
      .replace(/tion/g, 'xn').replace(/sch|sh|ch/g, 'x').replace(/ph/g, 'f').replace(/gh/g, '')
      .replace(/th/g, '0').replace(/ck/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/dg/g, 'j')
      .replace(/qu/g, 'k').replace(/kw/g, 'k').replace(/[cqk]/g, 'k').replace(/z/g, 's').replace(/v/g, 'f');
    if (!t) return '';
    var first = /[aeiouy]/.test(t[0]) ? 'a' : t[0];
    var rest = t.slice(1).replace(/[aeiouywh]/g, '');
    return (first + rest).replace(/(.)\1+/g, '$1').slice(0, 24);
  }
  // FNV-1a, so the app asks for a numbered group of names and never sends the name itself.
  // Letters people mix up (m and n, b and p, d and t, g and k, l and r) land in the same group,
  // so one download also covers NOON POCKET next to MOON POCKET.
  function fold(key) {
    return key.replace(/m/g, 'n').replace(/b/g, 'p').replace(/[d0]/g, 't').replace(/g/g, 'k').replace(/l/g, 'r').replace(/[jx]/g, 's').replace(/(.)\1+/g, '$1');
  }
  function shard(key, count) {
    key = fold(key);
    var h = 0x811c9dc5;
    for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h % count;
  }
  // The name as it is said, vowels included: QUICK COPY and KWIK KOPY both give "kikopi".
  function spoken(s) {
    return normalize(s).replace(/ /g, '').replace(/^(kn|gn|pn)/, 'n').replace(/^gh/, 'g').replace(/^wr/, 'r').replace(/^x/, 's').replace(/x/g, 'ks')
      .replace(/tion/g, 'xn').replace(/sch|sh|ch/g, 'x').replace(/ph/g, 'f').replace(/gh/g, '').replace(/ck/g, 'k')
      .replace(/c(?=[eiy])/g, 's').replace(/dg/g, 'j').replace(/qu|kw/g, 'k').replace(/[cq]/g, 'k').replace(/z/g, 's').replace(/v/g, 'f')
      .replace(/oo|ou|ue|ew/g, 'u').replace(/ee|ea|ie|ey|y/g, 'i').replace(/ai|ei/g, 'a').replace(/(.)\1+/g, '$1').replace(/([^aeiou])e(s?)$/, '$1$2');
  }
  // 0 for names said the same way, towards 1 for names that share little.
  function apart(a, b) {
    var x = spoken(a), y = spoken(b), n = Math.max(x.length, y.length);
    return n ? distance(x, y, n) / n : 1;
  }
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var p = [], i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var prev = p[0], low = p[0] = i;
      for (j = 1; j <= b.length; j++) {
        var keep = p[j];
        p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = keep; if (p[j] < low) low = p[j];
      }
      if (low > max) return max + 1;
    }
    return p[b.length];
  }
  // Beats in a name as it is said: BERRY COLORS has four and BRICOLORE three.
  function beats(s) { return (spoken(s).match(/[aeiou]+/g) || []).length; }
  // How far apart two names may be said: nearly the same name, and worth showing as similar.
  var NEARLY = 0.2, ALIKE = 0.34;
  var RANK = { R: 0, P: 1, D: 2 };
  // rows: [mark, serial, state R|P|D, registration number, classes, filing date yyyymmdd, owner, registration date, published for opposition]
  function judge(name, rows) {
    var n = normalize(name), flat = n.replace(/ /g, ''), key = soundKey(name), seen = {};
    var exact = [], alike = [], inside = [];
    rows.forEach(function (r) {
      if (seen[r[1]]) return; seen[r[1]] = 1;
      var m = normalize(r[0]), mf = m.replace(/ /g, '');
      if (mf === flat) exact.push(r);
      else if ((' ' + m + ' ').indexOf(' ' + n + ' ') >= 0) inside.push(r);
      else {
        // A sound key leaves the vowels out, so BILK LORE shares one with BLUEKOLAR. Such a match also has to be said alike,
        // and short keys, shared by the most words (COPY, CAPE), need closer spelling too.
        var d = distance(mf, flat, 12), near = flat.length > 7 ? 2 : flat.length > 3 ? 1 : 0, far = apart(r[0], n);
        if (d <= near || (soundKey(r[0]) === key && far <= ALIKE && (key.length > 3 || d <= Math.ceil(flat.length * 0.45)))) {
          r = r.slice(); r.d = d; r.far = far; r.beat = beats(r[0]) === beats(n); alike.push(r);
        }
      }
    });
    function order(a, b) { return RANK[a[2]] - RANK[b[2]] || (a.d || 0) - (b.d || 0) || String(b[5]).localeCompare(String(a[5])); }
    exact.sort(order); alike.sort(order); inside.sort(order);
    var word = exact.length ? { R: 'registered', P: 'pending', D: 'closed' }[exact[0][2]] : 'none';
    return { verdict: word, exact: exact, alike: alike, inside: inside };
  }

  // ---- The full check: every version of a name, compared together with what it is for ----
  var SMALL = /^(the|a|an|and|of|for|my|your|our|in|on|at|to|by|with|co|inc|llc|company)$/;
  function plural(w) { return /(s|x|z|ch|sh)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'; }
  function single(w) { return /ies$/.test(w) && w.length > 4 ? w.slice(0, -3) + 'y' : /(sses|xes|zes|ches|shes)$/.test(w) ? w.slice(0, -2) : /[^s]s$/.test(w) && w.length > 3 ? w.slice(0, -1) : w; }
  // BilkLore is read as Bilk Lore. Returns the whole name, its main words, and singular and plural forms.
  function versions(name) {
    var spaced = String(name).replace(/([a-z])([A-Z])/g, '$1 $2'), n = normalize(spaced), seen = {}, all = [];
    var words = n.split(' ').filter(function (w) { return w.length > 2 && !SMALL.test(w); });
    function add(text, kind) { var k = text.replace(/ /g, ''); if (k && !seen[k]) { seen[k] = 1; all.push({ text: text, kind: kind }); } }
    if (!n) return all;
    add(n, 'name');
    var last = n.split(' ').pop(), lead = n.slice(0, n.length - last.length);
    add(lead + plural(single(last)), 'name'); add(lead + single(last), 'name');
    if (n.indexOf(' ') > 0) words.forEach(function (w) { add(w, 'word'); });
    return all;
  }
  // fetchRows(soundKey, version) gives the rows that sound like it. For a version of kind 'word' only the same word matters. forClasses: ['9', '25', ...], or empty for anything.
  // Throws (code 'unreadable') for a name with letters or digits normalize would drop, even in part (BLORP 東京, SØREN), or with nothing to look up, so it never reads as Clear.
  async function fullCheck(name, forClasses, fetchRows, common) {
    if (!soundKey(name) || /[^\P{L}a-z]|[^\P{N}0-9]/u.test(String(name).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase())) { var bad = new Error('this name has nothing the US list can be searched by'); bad.code = 'unreadable'; throw bad; }
    var list = versions(name), got = await Promise.all(list.map(function (v) { var k = soundKey(v.text); return k ? fetchRows(k, v) : []; }));
    var hits = {}, crowded = [];
    function note(r, how, close) {
      var h = hits[r[1]];
      if (!h) h = hits[r[1]] = { row: r, how: how, close: close, d: r.d || 0 };
      else if (close > h.close) { h.close = close; h.how = how; h.d = r.d || 0; }
    }
    list.forEach(function (v, i) {
      var j = judge(v.text, got[i]);
      if (v.kind === 'name') {
        j.exact.forEach(function (r) { note(r, i ? 'Singular or plural of your name' : 'Same name', i ? 3 : 4); });
        j.alike.forEach(function (r) { note(r, 'Sounds or looks close', (r.d <= 1 ? r.far <= 0.25 : r.far <= NEARLY && r.beat) ? 3 : 2); });
        j.inside.forEach(function (r) { note(r, 'Contains your name', 2); });
      } else {
        j.exact.forEach(function (r) { note(r, 'Same as your word \u201c' + v.text + '\u201d', 1); });
        if (common && common[v.text]) crowded.push({ word: v.text, count: common[v.text] });
      }
    });
    var rows = Object.keys(hits).map(function (k) {
      var h = hits[k], c = String(h.row[4]).split(',');
      h.related = !forClasses.length || c.some(function (x) { return forClasses.indexOf(x) >= 0; });
      h.live = h.row[2] !== 'D';
      return h;
    }).sort(function (a, b) { return b.live - a.live || b.close - a.close || b.related - a.related || (a.row.far || 0) - (b.row.far || 0) || a.d - b.d || RANK[a.row[2]] - RANK[b.row[2]] || String(b.row[5]).localeCompare(String(a.row[5])); });
    var live = rows.filter(function (h) { return h.live; });
    var group = live.some(function (h) { return h.close >= 3 && h.related; }) ? 'TAKEN' : live.length ? 'CLOSE' : 'CLEAR';
    return { group: group, hits: rows, live: live, crowded: crowded, versions: list, same: rows.filter(function (h) { return h.close === 4; })[0] || null };
  }

  // ---- Tunes ----
  var NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  // Finds runs of note names in a sound mark's description: "the notes G, E, C" gives [7, 4, 0].
  // With no octave written, each step takes the nearest direction, and matching allows for that.
  function notesInText(text) {
    var runs = [], run = [];
    var re = /\b([A-G])(?:[ -]?(sharp|flat)|([#\u266f\u266d]))?(\d)?(?![A-Za-z'])/g, m, end = -1;
    var s = String(text);
    while ((m = re.exec(s))) {
      var gap = end < 0 ? '' : s.slice(end, m.index);
      if (end >= 0 && !/^[\s,;\-\u2013]*(?:(?:and|then|to|followed by|note|the|an?|quarter|eighth|half|whole|sixteenth)[\s,;\-]*)*$/i.test(gap)) { if (run.length > 2) runs.push(run); run = []; }
      var acc = m[2] === 'sharp' || m[3] === '#' || m[3] === '\u266f' ? 1 : m[2] === 'flat' || m[3] === '\u266d' ? -1 : 0;
      run.push((NOTE[m[1].toLowerCase()] + acc + 12) % 12);
      end = re.lastIndex;
    }
    if (run.length > 2) runs.push(run);
    return runs;
  }
  function steps(notes) { var o = []; for (var i = 1; i < notes.length; i++) o.push((((notes[i] - notes[i - 1]) % 12) + 12) % 12); return o; }
  // 0..1, the same tune in any key scores 1.
  function tuneScore(heard, marked) {
    var a = steps(heard), b = steps(marked);
    if (a.length < 2 || b.length < 2) return 0;
    var small = a.length <= b.length ? a : b, big = small === a ? b : a, best = 0;
    for (var o = 0; o <= big.length - small.length; o++) {
      var hit = 0;
      for (var i = 0; i < small.length; i++) {
        var d = Math.abs(small[i] - big[o + i]); d = Math.min(d, 12 - d);
        hit += d === 0 ? 1 : d === 1 ? 0.5 : 0;
      }
      best = Math.max(best, hit / small.length);
    }
    return best * (0.6 + 0.4 * small.length / big.length);
  }
  // Pitch of one frame in Hz, or 0 when it is too quiet or not a clear note.
  function pitch(buf, rate) {
    var n = buf.length, e = 0, i, lag;
    for (i = 0; i < n; i++) e += buf[i] * buf[i];
    if (Math.sqrt(e / n) < 0.012) return 0;
    var lo = Math.floor(rate / 1000), hi = Math.min(Math.floor(rate / 75), n >> 1), c = [], top = 0;
    for (lag = lo; lag <= hi; lag++) {
      var s = 0, p = 0;
      for (i = 0; i < n - hi; i++) { s += buf[i] * buf[i + lag]; p += buf[i] * buf[i] + buf[i + lag] * buf[i + lag]; }
      c[lag] = p ? 2 * s / p : 0; if (c[lag] > top) top = c[lag];
    }
    if (top < 0.8) return 0;
    for (lag = lo + 1; lag < hi; lag++) {
      if (c[lag] >= top * 0.93 && c[lag] >= c[lag - 1] && c[lag] >= c[lag + 1]) {
        var q = c[lag - 1] - 2 * c[lag] + c[lag + 1], shift = q ? 0.5 * (c[lag - 1] - c[lag + 1]) / q : 0;
        return rate / (lag + shift);
      }
    }
    return 0;
  }
  // Turns a stream of frame pitches into notes. A note counts once it holds for three frames.
  function NoteTracker() { this.notes = []; this.cur = null; this.n = 0; this.quiet = 0; this.fresh = true; }
  NoteTracker.prototype.push = function (hz) {
    if (!hz) { if (++this.quiet >= 2) { this.cur = null; this.n = 0; this.fresh = true; } return false; }
    this.quiet = 0;
    var m = Math.round(69 + 12 * Math.log(hz / 440) / Math.LN2);
    if (m === this.cur) this.n++; else { this.cur = m; this.n = 1; }
    if (this.n === 3 && (this.fresh || this.notes[this.notes.length - 1] !== m)) { this.notes.push(m); this.fresh = false; return true; }
    return false;
  };
  var NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  function noteName(m) { return NAMES[((m % 12) + 12) % 12]; }

  root.TM = { RULES: RULES, normalize: normalize, soundKey: soundKey, shard: shard, distance: distance, spoken: spoken, apart: apart, judge: judge, versions: versions, fullCheck: fullCheck,
    notesInText: notesInText, tuneScore: tuneScore, pitch: pitch, NoteTracker: NoteTracker, noteName: noteName };
  if (typeof module !== 'undefined') module.exports = root.TM;
})(typeof window !== 'undefined' ? window : globalThis);
