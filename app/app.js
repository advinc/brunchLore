/* BrunchLore for Android (and any browser). Reads the same cards as the iPhone app from /feed.json.
   Likes, saves and settings stay in this browser (localStorage). Nothing is sent anywhere. */
(function () {
  "use strict";

  // ---------- Colors: Brunch o'clock, same as the iPhone app and the website ----------
  var PALETTES = [
    { id: "yolkInk", when: "Sunrise", name: "Yolk & Ink", ground: "#14213D", card: "#FFC300", ink: "#14213D", text: "#FFFFFF", muted: "#C9D3E6", line: "#2E3D5E", num: "#FFC300", share: "#FFC300", onShare: "#14213D" },
    { id: "blueHour", when: "Midday", name: "Blue Hour", ground: "#0B2545", card: "#DFE8F3", ink: "#0B2545", text: "#FFFFFF", muted: "#B8C7DA", line: "#23406A", num: "#F29A7E", share: "#C8431F", onShare: "#FFFFFF" },
    { id: "berrySocial", when: "Golden hour", name: "Berry Social", ground: "#2A1A22", card: "#FBDCE4", ink: "#2A1A22", text: "#FFFFFF", muted: "#E4C9D2", line: "#4A3340", num: "#FF8FB1", share: "#C9184A", onShare: "#FFFFFF" },
    { id: "nightOwl", when: "Midnight snack", name: "Night Owl", ground: "#121417", card: "#FFB703", ink: "#121417", text: "#EDEAE4", muted: "#A9A49B", line: "#2C3036", num: "#FFB703", share: "#FFB703", onShare: "#121417" }
  ];
  var KEYS = ["ground", "card", "ink", "text", "muted", "line", "num", "share", "onShare"];

  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem("bl." + k)); localStorage.setItem("bl." + k, JSON.stringify(v)); } catch (e) { return null; } }
  var settings = Object.assign({ theme: "brunchOClock", afterHours: true }, store("settings") || {});
  var liked = store("liked") || [];
  var saved = store("saved") || [];

  function currentPalette() {
    var fixed = PALETTES.filter(function (p) { return p.id === settings.theme; })[0];
    if (fixed) return fixed;
    if (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches) return PALETTES[3];
    var h = new Date().getHours();
    return PALETTES[h >= 5 && h < 11 ? 0 : h >= 11 && h < 16 ? 1 : h >= 16 && h < 20 ? 2 : 3];
  }
  function applyTheme() {
    var p = currentPalette(), s = document.documentElement.style;
    KEYS.forEach(function (k) { s.setProperty("--" + k, p[k]); });
    document.querySelector('meta[name="theme-color"]').setAttribute("content", p.ground);
  }
  applyTheme();
  setInterval(applyTheme, 60000);

  // ---------- Topics, matching the iPhone app ----------
  var TOPICS = [
    { name: "History", blurb: "Who, when and why it went sideways" },
    { name: "Food", blurb: "The stories behind the menu" },
    { name: "DIY", blurb: "Clever fixes with old roots" },
    { name: "Science", blurb: "Everyday things, explained" },
    { name: "Words", blurb: "Where sayings come from" },
    { name: "Parents\u2019 Corner", blurb: "Lore to share at the dinner table" },
    { name: "After Hours", blurb: "Royal affairs, Victorian scandals and the history of the word \u201Crandy.\u201D Wit, never explicit.", cheeky: true }
  ];
  function topicMatches(topic, post) {
    var t = (post.topic || "").toLowerCase(), mine = topic.name.toLowerCase();
    if (t === mine) return true;
    if (topic.cheeky) return post.afterHours;
    if (mine.indexOf("parents") === 0) return t.indexOf("parent") === 0;
    if (mine === "history") return t.indexOf("history") >= 0 && !topicMatches(TOPICS[1], post);
    return t.indexOf(mine) >= 0;
  }

  // ---------- Feed ----------
  var posts = [], favorites = [], loadError = null, loaded = false;
  function toPost(it) {
    var m = it._brunchlore || {};
    return { id: it.id, url: it.url, title: it.title, summary: it.summary, html: it.content_html || "", date: new Date(it.date_published), image: it.image,
      number: m.number || 0, lane: m.lane || "", topic: m.topic || m.lane || "", starter: m.starter, afterHours: !!m.after_hours, sources: m.sources || [] };
  }
  function textOf(html) { var d = document.createElement("div"); d.innerHTML = html; return d.textContent || ""; }
  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2018\u2019]/g, "'"); }
  function load() {
    return fetch("/feed.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (feed) {
      posts = (feed.items || []).map(toPost).sort(function (a, b) { return b.date - a.date; });
      posts.forEach(function (p) { p.body = textOf(p.html); p.index = norm([p.title, p.summary, p.starter, p.lane, p.topic, p.body].join(" ")); });
      favorites = ((feed._brunchlore || {}).favorites) || [];
      loadError = null;
    }).catch(function () { loadError = "BrunchLore could not reach the kitchen. Check your connection and pull down or reopen the app."; })
      .then(function () { loaded = true; render(); });
  }
  function visible() { return settings.afterHours ? posts : posts.filter(function (p) { return !p.afterHours; }); }
  function byId(id) { return posts.filter(function (p) { return p.id === id; })[0] || saved.filter(function (p) { return p.id === id; })[0]; }

  // ---------- Small helpers ----------
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function safeUrl(u) { return /^https:\/\//i.test(u || "") ? u : "#"; }
  var view = document.getElementById("view");
  function toast(msg) { var t = document.getElementById("toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove("on"); }, 1800); }
  function relDay(d) {
    var a = new Date(); a.setHours(0, 0, 0, 0); var b = new Date(d); b.setHours(0, 0, 0, 0);
    var n = Math.round((a - b) / 864e5);
    if (n === 0) return "Today"; if (n === 1) return "Yesterday"; if (n === -1) return "Tomorrow";
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }
  function isLiked(p) { return liked.indexOf(p.id) >= 0; }
  function isSaved(p) { return saved.some(function (s) { return s.id === p.id; }); }

  function cardHTML(p, label, withOpen) {
    return '<article class="card">' +
      '<div class="top"><span class="lane">' + esc(p.lane) + '</span>' + (label ? '<span class="label">' + esc(label) + '</span>' : '<span class="label"></span>') +
      '<button class="like" data-like="' + esc(p.id) + '" aria-pressed="' + isLiked(p) + '" aria-label="Like">' + (isLiked(p) ? "\u2665" : "\u2661") + '</button></div>' +
      '<h2>' + esc(p.title) + '</h2>' + (p.summary ? '<p class="dek">' + esc(p.summary) + '</p>' : "") +
      (p.starter ? '<div class="starter"><p class="kicker">Conversation starter</p><p>' + esc(p.starter) + '</p></div>' : "") +
      (withOpen ? '<a class="more" href="#card/' + encodeURIComponent(p.id) + '">Read the whole card \u203A</a>' : "") +
      '</article>';
  }
  function actionsHTML(p) {
    return '<div class="actions"><button class="btn primary" data-share="' + esc(p.id) + '">Share</button>' +
      '<button class="btn" data-save="' + esc(p.id) + '">' + (isSaved(p) ? "Saved \u2713" : "Save") + '</button>' +
      (hasLocalVoice() ? '<button class="btn" data-listen="' + esc(p.id) + '">' + (speakingId === p.id ? (speakPaused ? "Continue" : "Pause") : "Listen") + '</button>' +
        (speakingId === p.id ? '<button class="btn" data-stop-listen="1">Stop</button>' : '') : '') +
      '</div>';
  }

  // ---------- Listen (device local voices only) & Translate (Chrome on-device Translator or browser hint) ----------
  var speakingId = null, speakPaused = false, translatedCard = null;
  function localVoices() {
    if (!("speechSynthesis" in window)) return [];
    return (speechSynthesis.getVoices() || []).filter(function (v) { return v.localService === true; });
  }
  function hasLocalVoice() { return localVoices().length > 0; }
  if ("speechSynthesis" in window && "onvoiceschanged" in speechSynthesis) {
    speechSynthesis.onvoiceschanged = function () { if (loaded) render(); };
  }
  function cardScript(p) {
    var d = document.createElement("div"); d.innerHTML = p.html || "";
    var parts = [p.title];
    var paras = Array.prototype.slice.call(d.querySelectorAll("p, li")).map(function (n) { return (n.textContent || "").trim(); }).filter(Boolean);
    if (paras.length) parts = parts.concat(paras); else if (p.summary) parts.push(p.summary);
    if (p.starter) parts.push("Conversation starter. " + p.starter);
    return parts.map(function (s) { s = s.replace(/\u2022\s*/g, "").trim(); return /[.!?"\u201D]$/.test(s) ? s : s + "."; }).join("\n");
  }
  function stopSpeaking(redraw) {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    var was = speakingId !== null;
    speakingId = null; speakPaused = false;
    if (redraw && was) render();
  }
  function toggleListen(p) {
    var vs = localVoices(); if (!vs.length || !p) return;
    if (speakingId === p.id && !speakPaused) { speechSynthesis.pause(); speakPaused = true; render(); return; }
    if (speakingId === p.id && speakPaused) { speechSynthesis.resume(); speakPaused = false; render(); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(cardScript(p));
    var lang = (navigator.language || "en").slice(0, 2).toLowerCase();
    try { u.voice = vs.find(function (v) { return (v.lang || "").toLowerCase().indexOf(lang) === 0; }) || vs[0]; } catch (e) {}
    speakingId = p.id; speakPaused = false;
    u.onend = u.onerror = function () { if (speakingId === p.id) { speakingId = null; speakPaused = false; render(); } };
    speechSynthesis.speak(u);
    render();
  }
  window.addEventListener("pagehide", function () { stopSpeaking(false); });

  var TR_LANGS = [["es", "Spanish"], ["fr", "French"], ["de", "German"], ["it", "Italian"], ["pt", "Portuguese"], ["ja", "Japanese"], ["ko", "Korean"], ["zh", "Chinese"]];
  function builtinTranslator() {
    if ("Translator" in self && typeof self.Translator.create === "function") return self.Translator;
    if (self.ai && self.ai.translator && typeof self.ai.translator.create === "function") return self.ai.translator;
    return null;
  }
  function translateHTML(p) {
    var api = builtinTranslator();
    if (!api) {
      return '<div class="read-tools"><p class="tr-note">To read in another language, use your browser\u2019s Translate button in the address bar or menu. Nothing is sent by BrunchLore.</p></div>';
    }
    var cur = translatedCard && translatedCard.id === p.id ? translatedCard : null;
    return '<div class="read-tools"><div class="read-row"><select class="tr-sel" id="trLang" aria-label="Language for translation">' +
      TR_LANGS.map(function (l) { return '<option value="' + l[0] + '"' + (cur && cur.lang === l[0] ? ' selected' : '') + '>' + esc(l[1]) + '</option>'; }).join("") +
      '</select><button class="btn" data-translate="' + esc(p.id) + '">Translate on this device</button>' +
      (cur ? '<button class="btn" data-translate-reset="1">Show original</button>' : '') +
      '</div><p class="tr-status" id="trStatus" role="status" aria-live="polite">' + esc(cur ? cur.status : "") + '</p></div>';
  }
  async function runTranslate(p) {
    var api = builtinTranslator(), sel = document.getElementById("trLang"), st = document.getElementById("trStatus");
    if (!api || !sel || !p) return;
    var lang = sel.value, label = sel.options[sel.selectedIndex].text;
    if (st) st.textContent = "Getting on-device translation ready\u2026";
    try {
      var tr = await api.create({
        sourceLanguage: "en",
        targetLanguage: lang,
        monitor: function (m) {
          if (m && m.addEventListener) m.addEventListener("downloadprogress", function (e) {
            var pct = e && e.loaded != null && e.total ? Math.round(e.loaded / e.total * 100) : Math.round((e.loaded || 0) * 100);
            if (st) st.textContent = "Downloading language pack (" + pct + "%)\u2026";
          });
        }
      });
      var d = document.createElement("div"); d.innerHTML = p.html || "";
      var paras = Array.prototype.slice.call(d.querySelectorAll("p, li")).map(function (n) { return (n.textContent || "").trim(); }).filter(Boolean);
      if (!paras.length && p.summary) paras = [p.summary];
      var outTitle = await tr.translate(p.title);
      var outParas = [];
      for (var k = 0; k < paras.length; k++) outParas.push(await tr.translate(paras[k]));
      var outStarter = p.starter ? await tr.translate(p.starter) : "";
      translatedCard = { id: p.id, lang: lang, title: outTitle, paras: outParas, starter: outStarter, status: "Translated on this device into " + label + "." };
      render();
    } catch (e) {
      if (st) st.textContent = "Built-in translation could not start here. Use your browser\u2019s Translate button instead.";
    }
  }

  // ---------- Ask BrunchLore (reuses BackyardLore makeFinder over /feed.json) ----------
  var ASK_SMALL = new Set("a about after come came often today all also am an and any are as at be because been before best but by can could did do doe does each for from get give go goe had ha have he her here him hi how i if in into is it its just know let like look made make many may me mean more most much my need of on or our out please say she should so some tell than that the their them then there these they thi those to up us use wa want was we were what when where which who why will with would you your explain happen thing kind".split(" "));
  function askRoot(w) {
    if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
    if (w.length > 4 && w.endsWith("ves")) return w.slice(0, -3) + "f";
    if (w.length > 4 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
    if (w.length > 2 && /[^s]s$/.test(w)) w = w.slice(0, -1);
    var full = w.length;
    if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3); else if (w.length > 4 && w.endsWith("ed")) w = w.slice(0, -2);
    if (w.length === 3 && full > 3 && /^[^aeiou][aeiou][^aeiouwxy]$/.test(w)) return w + "e";
    return w.length > 4 && w.endsWith("e") ? w.slice(0, -1) : w;
  }
  function askWords(t) {
    return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['\u2019]s?\b/g, "")
      .split(/[^a-z0-9]+/).filter(Boolean).map(askRoot).filter(function (w) { return !ASK_SMALL.has(w) && (w.length > 1 || /\d/.test(w)); });
  }
  function makeFinder(cards) {
    var notes = [];
    cards.forEach(function (p) {
      var text = (p.body || p.summary || "").replace(/\s+([.,;:!?])/g, "$1").replace(/(?<!\.)\.\.(?!\.)/g, ".").trim();
      if (p.starter) text = (text ? text + " " : "") + p.starter;
      var sents = text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]+(?=\S)[^.!?]*)*\s*/g) || [text];
      var part = "";
      function push() { if (part.trim()) notes.push({ id: p.id, title: p.title, text: part.trim(), url: p.url, lane: p.lane }); part = ""; }
      sents.forEach(function (s) { if (part && part.length + s.length > 650) push(); part += s; });
      push();
    });
    var list = notes.map(function (note, at) {
      var t = askWords(note.title), all = t.concat(askWords(note.text)), counts = new Map();
      all.forEach(function (w) { counts.set(w, (counts.get(w) || 0) + 1); });
      return { note: note, at: at, title: new Set(t), counts: counts, len: all.length };
    });
    var usual = Math.max(1, list.reduce(function (n, e) { return n + e.len; }, 0) / Math.max(1, list.length));
    var seen = new Map();
    list.forEach(function (e) { e.counts.forEach(function (_, w) { seen.set(w, (seen.get(w) || 0) + 1); }); });
    var rare = function (w) { return Math.log(1 + list.length / (seen.get(w) || 1)); };
    var unknown = Math.log(1 + list.length);
    return function (q, most, share, floor) {
      most = most || 4; share = share == null ? 0.4 : share; floor = floor == null ? 0.45 : floor;
      var asked = Array.from(new Set(askWords(q))); if (!asked.length) return [];
      var whole = asked.reduce(function (n, w) { return n + (seen.has(w) ? rare(w) : unknown); }, 0);
      var hits = list.map(function (e) {
        var score = 0, got = 0;
        for (var k = 0; k < asked.length; k++) {
          var w = asked[k], n = e.counts.get(w); if (!n) continue;
          var r = rare(w); got += r;
          score += r * n * 2.2 / (n + 0.3 + 0.9 * e.len / usual);
          if (e.title.has(w)) score += r * 1.5;
        }
        return got && got >= whole * share ? { e: e, score: score } : null;
      }).filter(Boolean).sort(function (a, b) { return b.score - a.score; });
      if (!hits.length) return [];
      var top = hits.slice(0, most).filter(function (h) { return h.score >= hits[0].score * floor; }).map(function (h) { return h.e; });
      var order = Array.from(new Set(top.map(function (e) { return e.note.title; })));
      return order.reduce(function (acc, title) {
        return acc.concat(top.filter(function (e) { return e.note.title === title; }).sort(function (a, b) { return a.at - b.at; }).map(function (e) { return e.note; }));
      }, []);
    };
  }
  var ASK_EXAMPLES = ["Who named brunch?", "Eggnog at West Point", "Gossip about Louis XVI"];
  var askState = { q: "", done: false, found: [], unsure: false, sorry: false, more: [] }, askFinder = null, askKey = "";
  function getAskFinder() {
    var list = visible(), k = list.length + ":" + settings.afterHours;
    if (!askFinder || askKey !== k) { askFinder = makeFinder(list); askKey = k; }
    return askFinder;
  }
  function runAsk(q) {
    q = String(q || "").trim();
    if (!q) { toast("Type a question first"); return; }
    var find = getAskFinder();
    askState = { q: q, done: true, found: find(q), unsure: false, sorry: false, more: [] };
    askState.unsure = askState.found.length > 0 && find(q, 4, 0.6).length === 0;
    render();
  }
  function askNoteHTML(n) {
    return '<div class="ask-note"><b>' + esc(n.title) + '</b><p>' + esc(n.text) + '</p><div class="links">' +
      '<a href="#card/' + encodeURIComponent(n.id) + '">Open this card \u203A</a>' +
      (safeUrl(n.url) !== "#" ? '<a href="' + esc(safeUrl(n.url)) + '" target="_blank" rel="noopener noreferrer">Read on BrunchLore.com</a>' : '') +
      '</div></div>';
  }
  function askPage() {
    var form = '<form class="ask-form" id="askForm"><label for="askQ">Ask about anything the daily cards have covered.</label>' +
      '<textarea class="ask-input" id="askQ" rows="2" maxlength="400" placeholder="Type a question">' + esc(askState.q) + '</textarea>' +
      '<div class="read-row"><button class="btn primary" type="submit">Ask</button>' +
      (askState.done ? '<button class="btn" type="button" data-ask-clear="1">Clear</button>' : '') + '</div></form>';
    if (!posts.length) return form + emptyState(loadError || "The cards have not arrived yet. Check your connection and try again.");
    if (!askState.done) {
      return form + '<p class="muted">Try one:</p><div class="ask-examples">' +
        ASK_EXAMPLES.map(function (t) { return '<button class="chip" type="button" data-ask-try="' + esc(t) + '">' + esc(t) + '</button>'; }).join("") +
        '</div><p class="muted">Answers come only from cards BrunchLore has published, with links to each card. Questions stay in this browser.</p>';
    }
    var heading = askState.found.length
      ? (askState.unsure ? "That may not be in BrunchLore\u2019s cards. These are the closest ones:" : "From BrunchLore\u2019s cards")
      : "Sorry, that is not in BrunchLore\u2019s cards yet.";
    var extra = askState.found.length ? "" : '<p class="muted">Try other words, or one main word. BrunchLore does not guess outside its published cards.</p>';
    var moreBtn = askState.sorry
      ? '<p><b>' + (askState.more.length ? "Was it one of these?" : "There is not a closer card yet, though other words may find one.") + '</b></p>' + askState.more.map(askNoteHTML).join("")
      : '<button class="btn" type="button" data-ask-more="1">Not what you meant?</button>';
    return form + '<p role="status" aria-live="polite"><b>' + esc(heading) + '</b></p>' + extra + askState.found.map(askNoteHTML).join("") + '<div class="actions">' + moreBtn + '</div>';
  }
  function rowHTML(p, n, snippet) {
    return '<a class="row" href="#card/' + encodeURIComponent(p.id) + '">' + (n ? '<span class="n">' + n + '</span>' : "") +
      '<div><div class="t">' + esc(p.title) + '</div><div class="m">' + esc(p.lane) + ' \u00B7 ' + esc(relDay(p.date)) + '</div>' +
      (snippet ? '<div class="s">' + esc(snippet) + '</div>' : "") + '</div></a>';
  }
  function emptyState(msg) { return '<p class="muted center pad">' + esc(msg) + '</p>'; }

  // ---------- Screens ----------
  function today() {
    // Today's card is the newest one dated on or before now; the site publishes cards ahead, one per day.
    var list = visible(), now = new Date(), p = list.filter(function (x) { return x.date <= now; })[0] || list[list.length - 1];
    if (!p) return '<p class="when">' + esc(currentPalette().when + ": " + currentPalette().name) + '</p>' + emptyState(loadError || "There is not a card yet. Check back soon.");
    var favs = favoriteCards(list, p);
    return '<p class="when">' + esc(currentPalette().when + ": " + currentPalette().name) + '</p>' +
      '<div class="today"><div>' + cardHTML(p, "Today\u2019s card", true) + actionsHTML(p) +
      '<div class="actions"><a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" href="#ask">Ask BrunchLore</a></div></div>' +
      (favs.length ? '<section class="list"><h3>Reader favorites this week</h3>' + favs.map(function (f, i) { return rowHTML(f, i + 1); }).join("") + '</section>' : "") + '</div>' +
      (installHTML() || (standalone ? "" : '<p class="muted center">On Android or a Chromebook? Use it right here in your browser, free.</p>'));
  }
  function favoriteCards(list, p) { return favorites.map(function (id) { return list.filter(function (x) { return x.id === id; })[0]; }).filter(function (x) { return x && x.id !== p.id; }).slice(0, 5); }

  // ---------- Compact view: the same screens as dropdowns on one page ----------
  var FOLDS = ["today", "ask", "favorites", "topics", "trivia", "saved", "spread", "settings"];
  function compactPage(open) {
    var list = visible(), now = new Date(), p = list.filter(function (x) { return x.date <= now; })[0] || list[list.length - 1];
    if (!p) return emptyState(loadError || "There is not a card yet. Check back soon.");
    function fold(id, em, title, small, body) {
      return '<details class="r" id="f-' + id + '"' + (open === id ? " open" : "") + '><summary data-row="' + id + '"><span class="em" aria-hidden="true">' + em + '</span><span class="tx"><b>' + title + '</b><small>' + esc(small) + '</small></span></summary><div class="in">' + (open === id ? body() : "") + '</div></details>';
    }
    return '<div class="rows">' +
      fold("today", "\uD83E\uDD42", "Today\u2019s card", p.title, function () { return cardHTML(p, "", true) + actionsHTML(p); }) +
      fold("ask", "\uD83D\uDCAC", "Ask BrunchLore", "Answers from our published cards", askPage) +
      fold("favorites", "\u2B50", "Reader favorites", "Five to pass around this week", function () { return favoriteCards(list, p).map(function (f, i) { return rowHTML(f, i + 1); }).join(""); }) +
      fold("topics", "\uD83D\uDCDA", "Topics", "Search and browse every card", topics) +
      fold("trivia", "\u265B", "Trivia", "Ten questions a day, free", function () { return '<p>Ten questions, twenty seconds each. Everyone gets the same ones today.</p><a class="btn primary playlink" href="/trivia/play/">Play today\u2019s free round</a>'; }) +
      fold("saved", "\u2605", "Saved", saved.length ? saved.length + (saved.length === 1 ? " card" : " cards") : "Cards you keep", savedPage) +
      fold("spread", "\uD83C\uDF7D\uFE0F", "The Spread", "The rest of the family", spreadHTML) +
      fold("settings", "\u2699\uFE0F", "Settings", "Colors, privacy and install", function () { return settingsPage(true); }) +
      '</div>' + (standalone ? "" : '<p class="muted center small">On Android or a Chromebook? Use it right here in your browser, free.</p>');
  }
  function topics() {
    var ts = TOPICS.filter(function (t) { return settings.afterHours || !t.cheeky; });
    return '<input class="search" id="q" type="search" placeholder="Search every card" aria-label="Search every card" autocomplete="off">' +
      '<div class="tiles">' + ts.map(function (t) {
        return '<a class="tile' + (t.cheeky ? " cheeky" : "") + '" href="#topic/' + encodeURIComponent(t.name) + '"><b>' + esc(t.name) + '</b><span>' + esc(t.blurb) + '</span>' + (t.cheeky ? "<em>CHEEKY</em>" : "") + '</a>';
      }).join("") + '</div>' +
      '<section class="list"><a class="row" href="#ask"><div class="t">Ask BrunchLore a question \u203A</div></a><a class="row" href="#all"><div class="t">See all past cards \u203A</div></a></section>';
  }
  function topicList(name) {
    var t = TOPICS.filter(function (x) { return x.name === name; })[0];
    if (!t) return emptyState("That topic is not on the menu.");
    var list = (t.cheeky ? posts : visible()).filter(function (p) { return topicMatches(t, p); });
    return '<p class="muted">' + esc(t.blurb) + '</p><section class="list">' + (list.length ? list.map(function (p) { return rowHTML(p); }).join("") : emptyState("There are not any cards here yet.")) + '</section>';
  }
  function allCards(filter) {
    var ts = TOPICS.filter(function (t) { return settings.afterHours || !t.cheeky; });
    var t = ts.filter(function (x) { return x.name === filter; })[0];
    var list = visible().filter(function (p) { return !t || topicMatches(t, p); });
    return '<div class="chips" role="group" aria-label="Filter by topic"><button class="chip" data-filter="" aria-pressed="' + !t + '">All</button>' +
      ts.map(function (x) { return '<button class="chip" data-filter="' + esc(x.name) + '" aria-pressed="' + (t === x) + '">' + esc(x.name) + '</button>'; }).join("") + '</div>' +
      '<section class="list">' + list.map(function (p) { return rowHTML(p); }).join("") + '</section>';
  }
  function searchResults(q) {
    var terms = norm(q).split(/\s+/).filter(Boolean);
    var out = '<input class="search" id="q" type="search" placeholder="Search every card" aria-label="Search every card" autocomplete="off" value="' + esc(q) + '">';
    if (!terms.length) return out + emptyState("Type a word or two, like brunch, Napoleon or ketchup.");
    var hits = visible().filter(function (p) { return terms.every(function (w) { return p.index.indexOf(w) >= 0; }); });
    function inTitle(p) { var s = norm(p.title + " " + (p.summary || "")); return terms.every(function (w) { return s.indexOf(w) >= 0; }); }
    hits.sort(function (a, b) { var ta = inTitle(a), tb = inTitle(b); return ta !== tb ? (ta ? -1 : 1) : b.date - a.date; });
    if (!hits.length) return out + emptyState("There are not any cards that mention \u201C" + q.trim() + "\u201D yet. Try fewer or different words.");
    return out + '<section class="list"><h3>' + hits.length + (hits.length === 1 ? " card" : " cards") + '</h3>' + hits.map(function (p) {
      var snip = null;
      if (!inTitle(p)) { var b = p.body, i = norm(b).indexOf(terms[0]); if (i >= 0) snip = (i > 60 ? "\u2026" : "") + b.slice(Math.max(0, i - 60), i + 100).trim() + "\u2026"; }
      return rowHTML(p, null, snip);
    }).join("") + '</section>';
  }
  function cardPage(id) {
    var p = byId(id);
    if (!p) return emptyState(loaded ? "That card is not on the table anymore." : "Setting the table\u2026");
    var src = (p.sources || []).filter(function (s) { return s && s.url; });
    var tr = translatedCard && translatedCard.id === p.id ? translatedCard : null;
    var titleTxt = tr ? tr.title : p.title;
    var bodyHTML = tr ? tr.paras.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join("") : p.html;
    var starterTxt = tr ? tr.starter : p.starter;
    return '<div class="article"><div class="card" style="padding:20px 24px"><div class="top"><span class="lane">' + esc(p.lane) + '</span><span class="label">' + (p.number ? "Daily Inquiry #" + p.number : "Daily Inquiry") + '</span>' +
      '<button class="like" data-like="' + esc(p.id) + '" aria-pressed="' + isLiked(p) + '" aria-label="Like">' + (isLiked(p) ? "\u2665" : "\u2661") + '</button></div>' +
      '<h2>' + esc(titleTxt) + '</h2></div>' +
      '<p class="date">' + esc(p.date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })) + '</p>' +
      '<div class="body">' + bodyHTML + '</div>' +   // content_html is the post body built by the BrunchLore site itself.
      (starterTxt ? '<div class="starterbox"><p class="kicker">Conversation starter</p><p style="margin:0;font-weight:500">' + esc(starterTxt) + '</p></div>' : "") +
      actionsHTML(p) +
      translateHTML(p) +
      (src.length ? '<div class="sources"><p class="kicker">Fact-checked against</p><ul>' + src.map(function (s) { return '<li><a href="' + esc(safeUrl(s.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(s.name) + '</a></li>'; }).join("") + '</ul></div>' : "") +
      '</div>';
  }
  function savedPage() {
    if (!saved.length) return emptyState("Choose Save under any card to keep it here, even offline.");
    return '<p class="muted">Saved cards stay on this device and work offline.</p><section class="list">' + saved.map(function (p) { return rowHTML(p); }).join("") + '</section>';
  }
  function settingsPage(folded) {
    var opts = [{ id: "brunchOClock", name: "Brunch o\u2019clock", note: "Colors follow your clock: Sunrise, Midday, Golden hour, Midnight snack." }].concat(PALETTES.map(function (p) { return { id: p.id, name: p.name, note: "Always " + p.name, p: p }; }));
    return installHTML(true) +
      '<div class="set"><h2 class="h3">Theme</h2>' + opts.map(function (o) {
        var sw = o.p ? 'style="background:linear-gradient(135deg,' + o.p.ground + ' 50%,' + o.p.card + ' 50%)"' : 'style="background:conic-gradient(#FFC300 0 25%,#DFE8F3 0 50%,#FBDCE4 0 75%,#FFB703 0)"';
        return '<label class="opt"><input type="radio" name="theme" value="' + o.id + '"' + (settings.theme === o.id ? " checked" : "") + '><span class="swatch" ' + sw + '></span><span><b>' + esc(o.name) + '</b><br><small class="muted">' + esc(o.note) + '</small></span></label>';
      }).join("") + '</div>' +
      '<div class="set"><h3>Cards</h3><label class="opt"><input type="checkbox" id="ah"' + (settings.afterHours ? " checked" : "") + '><span>Show After Hours</span></label>' +
      '<p>After Hours is the cheeky side of history: royal affairs and Victorian scandals. Never explicit.</p></div>' +
      '<div class="set"><h3>Your privacy</h3><p>You do not need an account. Likes, saves and settings stay in this browser on this device, and BrunchLore does not use trackers, ads or cookies.</p>' +
      '<p><a href="#walkthrough">Take the walkthrough</a> \u00B7 <a href="/privacy/">Privacy policy</a> \u00B7 <a href="/support/">Help</a> \u00B7 <a href="/">BrunchLore.com</a></p></div>' +
      (folded ? "" : spreadHTML()) +
      '<div class="set"><h3>On an iPhone or iPad?</h3><p><a href="https://apps.apple.com/us/app/brunchlore/id6847823691">Get BrunchLore free on the App Store</a>.</p></div>';
  }

  // ---------- The Spread: the rest of the BrunchLore family, from /spread.json like the iPhone app ----------
  var spread = null;
  function loadSpread() {
    fetch("/spread.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      spread = (j.items || []).filter(function (s) { return s.kind === "lore" && s.status !== "soon" && s.url; });
      if (route().name === "settings" || route().name === "spread") render();
    }).catch(function () {});
  }
  function local(u) { try { var x = new URL(u, location.href); return /(^|\.)brunchlore\.com$/.test(x.hostname) ? x.pathname + x.search : x.href; } catch (e) { return ""; } }
  function spreadHTML() {
    var list = spread && spread.length ? '<ul class="spread">' + spread.map(function (s) {
      var pic = s.icon ? '<img src="' + esc(local(s.icon)) + '" alt="" width="40" height="40" loading="lazy">' : '<span class="em" aria-hidden="true">' + esc(s.emoji || "") + '</span>';
      return '<li><a href="' + esc(local(s.url)) + '" style="--c:' + esc(s.accent || s.color || "#FFC300") + '">' + pic + '<span><b>' + esc(s.name) + '</b><br><small>' + esc(s.blurb || "") + '</small></span></a></li>';
    }).join("") + '</ul>' : '<p><a href="/">See the whole family on BrunchLore.com</a></p>';
    return '<div class="set"><h3>The Spread</h3><p>BrunchLore is one dish on a bigger table. The rest of the family:</p>' + list + '</div>';
  }

  // ---------- Install to Home screen (Android Chrome) ----------
  var deferredInstall = null;
  var standalone = window.matchMedia && matchMedia("(display-mode: standalone)").matches;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferredInstall = e; if (route().name === "today" || route().name === "settings") render(); });
  window.addEventListener("appinstalled", function () { deferredInstall = null; standalone = true; toast("BrunchLore is installed"); render(); });
  // Chromebooks and computers do not have a Home screen, so the wording follows the device.
  var installTitle = /Android/i.test(navigator.userAgent) ? "Put BrunchLore on your Home screen" : "Install BrunchLore on this " + (/CrOS/.test(navigator.userAgent) ? "Chromebook" : "computer");
  function installHTML(always) {
    if (standalone) return "";
    if (deferredInstall) return '<div class="install"><b>' + installTitle + '</b><p>It opens like an app, works offline and is free.</p><button class="btn primary" id="install">Install app</button></div>';
    if (!always) return "";
    var android = /Android/i.test(navigator.userAgent), ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ios) return '<div class="install"><b>On an iPhone or iPad</b><p>The App Store version has widgets, reminders and an Apple Watch app. It is free. Bottomless Trivia, with unlimited rounds and games with friends through Game Center, is the only paid extra.</p><a class="btn primary" style="display:inline-flex;align-items:center;text-decoration:none" href="https://apps.apple.com/us/app/brunchlore/id6847823691">Open the App Store</a></div>';
    return '<div class="install"><b>' + installTitle + '</b><p>' + (android ? "In Chrome, tap the \u22EE menu at the top right, then Add to Home screen or Install app." : "In Chrome, open the \u22EE menu, then Cast, save and share, then Install page as app.") + '</p></div>';
  }

  // ---------- Router ----------
  function route() {
    var h = decodeURIComponent(location.hash.slice(1) || "today");
    var i = h.indexOf("/"), name = i < 0 ? h : h.slice(0, i), arg = i < 0 ? "" : h.slice(i + 1);
    return { name: name, arg: arg };
  }
  var TITLES = { today: "BrunchLore", ask: "Ask BrunchLore", topics: "Topics", all: "All past cards", saved: "Saved", settings: "Settings", search: "Search", card: "BrunchLore" };
  var TAB_OF = { today: "today", card: "today", ask: "topics", topics: "topics", topic: "topics", all: "topics", search: "topics", saved: "saved", settings: "settings" };
  function render() {
    var r = route(), html, compact = LoreView.compact();
    if (!compact && ["favorites", "spread", "trivia"].indexOf(r.name) >= 0) r.name = r.name === "spread" ? "settings" : "today"; // these rows only exist in Compact
    if (compact && loaded && FOLDS.indexOf(r.name) >= 0) html = compactPage(location.hash.length > 1 ? r.name : "");
    else if (!loaded && r.name !== "settings" && r.name !== "saved") { view.innerHTML = emptyState("Setting the table\u2026"); }
    else switch (r.name) {
      case "ask": html = askPage(); break;
      case "topics": html = topics(); break;
      case "topic": html = topicList(r.arg); break;
      case "all": html = allCards(r.arg); break;
      case "search": html = searchResults(r.arg); break;
      case "card": html = cardPage(r.arg); break;
      case "saved": html = savedPage(); break;
      case "settings": html = settingsPage(); break;
      default: html = today();
    }
    if (html !== undefined) view.innerHTML = html;
    document.getElementById("title").textContent = r.name === "topic" ? r.arg : (TITLES[r.name] || "BrunchLore");
    document.getElementById("back").hidden = ["card", "topic", "all", "search", "ask"].indexOf(r.name) < 0;
    var tab = TAB_OF[r.name] || "today";
    document.querySelectorAll(".tabs a").forEach(function (a) { if (a.dataset.tab === tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    var q = document.getElementById("q");
    if (q) {
      q.addEventListener("input", function () { var v = q.value; clearTimeout(q.t); q.t = setTimeout(function () { history.replaceState(null, "", "#search/" + encodeURIComponent(v)); var pos = v.length; render(); var n = document.getElementById("q"); n.focus(); n.setSelectionRange(pos, pos); }, 200); });
      if (r.name === "search" && !r.arg) q.focus();
    }
  }
  var lastHash = location.hash;
  window.addEventListener("hashchange", function () { stopSpeaking(false); translatedCard = null; render(); var r = route(); if (r.name !== "search") { window.scrollTo(0, 0); (view.querySelector(".r[open] > summary") || view).focus({ preventScroll: true }); } lastHash = location.hash; });

  // ---------- Taps ----------
  document.getElementById("back").addEventListener("click", function () { if (history.length > 1) history.back(); else location.hash = "#today"; });
  document.getElementById("searchBtn").addEventListener("click", function () { location.hash = "#search/"; });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.like) {
      var id = b.dataset.like, i = liked.indexOf(id);
      if (i >= 0) liked.splice(i, 1); else liked.push(id);
      store("liked", liked); b.setAttribute("aria-pressed", i < 0); b.textContent = i < 0 ? "\u2665" : "\u2661";
    } else if (b.dataset.save) {
      var p = byId(b.dataset.save);
      if (isSaved(p)) { saved = saved.filter(function (s) { return s.id !== p.id; }); toast("Removed from Saved"); }
      else { saved.unshift({ id: p.id, url: p.url, title: p.title, summary: p.summary, html: p.html, date: p.date, number: p.number, lane: p.lane, topic: p.topic, starter: p.starter, afterHours: p.afterHours, sources: p.sources }); toast("Saved for later"); }
      store("saved", saved); b.textContent = isSaved(p) ? "Saved \u2713" : "Save";
    } else if (b.dataset.share) {
      var s = byId(b.dataset.share), data = { title: s.title, text: s.starter || s.summary || s.title, url: s.url };
      if (navigator.share) navigator.share(data).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(s.url).then(function () { toast("Link copied"); });
    } else if (b.dataset.listen) {
      toggleListen(byId(b.dataset.listen));
    } else if (b.dataset.stopListen) {
      stopSpeaking(true);
    } else if (b.dataset.translate) {
      runTranslate(byId(b.dataset.translate));
    } else if (b.dataset.translateReset) {
      translatedCard = null; render();
    } else if (b.dataset.askTry) {
      runAsk(b.dataset.askTry);
    } else if (b.dataset.askClear) {
      askState = { q: "", done: false, found: [], unsure: false, sorry: false, more: [] }; render();
    } else if (b.dataset.askMore) {
      var shown = new Set(askState.found.map(function (n) { return n.id + ":" + n.text; }));
      askState.sorry = true;
      askState.more = getAskFinder()(askState.q, 8, 0.15, 0.1).filter(function (n) { return !shown.has(n.id + ":" + n.text); }).slice(0, 3);
      render();
    } else if (b.dataset.filter !== undefined) {
      history.replaceState(null, "", "#all/" + encodeURIComponent(b.dataset.filter)); render(); var on = view.querySelector('.chip[aria-pressed="true"]'); if (on) on.focus();
    } else if (b.id === "install" && deferredInstall) {
      deferredInstall.prompt(); deferredInstall.userChoice.then(function () { deferredInstall = null; render(); });
    }
  });
  // Compact rows: opening one is a step you can go Back from.
  document.addEventListener("click", function (e) {
    var s = e.target.closest("summary[data-row]"); if (!s) return;
    e.preventDefault(); var id = s.dataset.row;
    if (s.parentNode.open) { history.pushState(null, "", location.pathname + location.search); render(); scrollTo(0, 0); view.querySelector('[data-row="' + id + '"]').focus({ preventScroll: true }); }
    else location.hash = "#" + id;
  });
  document.addEventListener("submit", function (e) {
    if (e.target && e.target.id === "askForm") { e.preventDefault(); var a = document.getElementById("askQ"); runAsk(a ? a.value : ""); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.target && e.target.id === "askQ" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); runAsk(e.target.value); }
  });
  document.addEventListener("lore-view", render);
  document.addEventListener("change", function (e) {
    if (e.target.name === "theme") { settings.theme = e.target.value; store("settings", settings); applyTheme(); }
    if (e.target.id === "ah") { settings.afterHours = e.target.checked; store("settings", settings); }
  });
  saved.forEach(function (p) { p.date = new Date(p.date); });

  // Refresh when the app comes back to the front, so a new day's card shows up.
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { applyTheme(); load(); } });

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
  render();
  load();
  loadSpread();
})();
