// Reads the published US list. Nothing here touches the page. Load config.js and core.js first.
//
//   const r = await TM.check('Moon Pocket', ['25'])   classes the name is for, [] for anything
//     r.group     'TAKEN' | 'CLOSE' | 'CLEAR'
//     r.asOf      date of the list, yyyymmdd
//     r.same      { row, live, ... } for the exact name, or null
//     r.live      live marks to look at, closest first: { row, how, close, related }
//     r.hits      the same plus closed ones     r.crowded  [{ word, count }]     r.versions  [{ text, kind }]
//     row         [mark, serial, state R|P|D, registration number, classes, filed, owner, registered, published for opposition]
//   await TM.pictures(['cat', 'moon'])   { words, hits: [serial, ...], matched }
//   await TM.sounds()                    [[mark, serial, state, reg, classes, filed, owner, description], ...]
//   TM.statusUrl(serial), TM.imageUrl(serial), TM.objectBy(row)
//
//
// Every call rejects when there is no true answer. Say the name wasn't checked then; never show that as "Clear".
// The error's code says why: 'unreadable' (letters of another alphabet), 'partial' (the list is still loading and
// holds no match so far), 'rules' (the list and this copy of core.js differ, so the app needs an update), or none
// (the list can't be reached). r.partial is true for a match found in a list that is still loading.
(function (root) {
  'use strict';
  var TM = root.TM, cache = {};
  function base() { return (root.TM_CONFIG && root.TM_CONFIG.data) || ''; }
  function pad(n, w) { return String(n).padStart(w, '0'); }
  function load(path) {
    var url = base() + path;
    if (!base()) return Promise.reject(new Error('the list address is not set'));
    if (!cache[url]) cache[url] = read(url).catch(function (e) { delete cache[url]; throw e; });
    return cache[url];
  }
  async function read(url) {
    // no-store: nothing about a search is left on disk.
    var r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('the list answered ' + r.status);
    if (/json$/.test(url)) return r.json();
    // Some hosts unpack .gz on the way, so look at the first two bytes.
    var buf = await r.arrayBuffer(), head = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
    if (head[0] === 0x1f && head[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return JSON.parse(new TextDecoder().decode(buf));
  }
  // Read again every ten minutes, and each time until the list can be used, because apps stay open for days.
  var readAt = {};
  function current() {
    var url = base() + 'manifest.json';
    if (Date.now() - (readAt[url] || 0) > 600000) { delete cache[url]; readAt[url] = Date.now(); }
    return load('manifest.json').then(function (m) { if (!m || m.rules !== TM.RULES || m.complete !== true) delete cache[url]; return m; });
  }
  // The files sit in a folder named after the rules. If the list is replaced while a page is open, the page
  // gets an error for the old folder and says "Not checked"; it can't read a group made by other rules.
  function part(path) { return load('r' + TM.RULES + '/' + path); }
  async function manifest() {
    var m = await current();
    if (!m || !m.nameShards) throw new Error('the list is not ready');
    // An older app reading a list grouped by newer rules would look in the wrong group and miss matches.
    if ((m.rules || 1) !== TM.RULES) throw Object.assign(new Error('the list was built with other matching rules'), { code: 'rules' });
    return m;
  }
  // Separate words are common ones, like SUNNY, whose sound groups are the largest files, so they have small files of their own.
  function rows(m) { return function (key, v) { return v && v.kind === 'word' && m.wordShards ? part('words/' + pad(TM.shard(v.text, m.wordShards), 5) + '.gz') : part('names/' + pad(TM.shard(key, m.nameShards), 5) + '.gz'); }; }
  function loading() { return Object.assign(new Error('the list is still loading'), { code: 'partial' }); }
  TM.manifest = manifest;
  TM.check = async function (name, forClasses) {
    var m = await manifest(), r = await TM.fullCheck(name, forClasses || [], rows(m), await part('common.gz'));
    // Marks may be missing from a list that is still loading, so it can show a match but never the lack of one.
    if (m.complete !== true && r.group === 'CLEAR') throw loading();
    r.asOf = m.asOf; r.partial = m.complete !== true; return r;
  };
  TM.randomRows = async function () { var m = await manifest(); return part('names/' + pad(Math.floor(Math.random() * m.nameShards), 5) + '.gz'); };
  TM.terms = function (text) {
    var seen = {};
    return TM.normalize(text).split(' ').map(function (w) { return w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; })
      .filter(function (w) { return w.length > 2 && !/^(the|and|with|for)$/.test(w) && !seen[w] && (seen[w] = 1); }).slice(0, 6);
  };
  // Live logos whose filed description has these words. The ones with the most and rarest words come first.
  TM.pictures = async function (words) {
    var m = await manifest(), score = {};
    var found = await Promise.all(words.map(function (t) { return part('pictures/' + pad(TM.shard(t, m.pictureShards), 4) + '.gz').then(function (g) { return g[t] || null; }); }));
    found.forEach(function (f) { if (!f) return; var s = 0, w = Math.log(5e6 / f.n); f.s.forEach(function (gap, i) { s = i ? s - gap : gap; score[s] = (score[s] || 0) + w; }); });
    if (m.complete !== true && !Object.keys(score).length) throw loading();
    return { words: words, matched: found.filter(Boolean).length, hits: Object.keys(score).sort(function (a, b) { return score[b] - score[a] || b - a; }) };
  };
  // The array's partial is true while the list is still loading.
  TM.sounds = async function () { var m = await manifest(), all = await part('sounds.gz'); all.partial = m.complete !== true; return all; };
  TM.statusUrl = function (serial) { return 'https://tsdr.uspto.gov/#caseNumber=' + serial + '&caseSearchType=US_APPLICATION&caseType=DEFAULT&searchType=statusSearch'; };
  TM.imageUrl = function (serial) { return 'https://tsdr.uspto.gov/img/' + serial + '/large'; };
  // Objections to a published application are due within 30 days. A Date, or null.
  TM.objectBy = function (row) { var p = row[8]; return p ? new Date(+p.slice(0, 4), p.slice(4, 6) - 1, +p.slice(6) + 30) : null; };
})(typeof window !== 'undefined' ? window : globalThis);
