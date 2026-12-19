/* BrunchLore search. Runs entirely in your browser: the card list is downloaded once
   and searched on your device. Nothing you type is sent anywhere or saved. */
(function () {
  var q = document.getElementById("q"), out = document.getElementById("results"),
      count = document.getElementById("count"), lanesEl = document.getElementById("lanes");
  var cards = [], lane = "";
  var fold = function (s) { return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); };
  var esc = function (s) { return (s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  function snippet(c, words) {
    var text = c.body || c.dek || "", f = fold(text), at = -1;
    for (var i = 0; i < words.length && at < 0; i++) at = f.indexOf(words[i]);
    if (at < 0) return esc(c.dek || "");
    var start = Math.max(0, at - 70), s = text.slice(start, at + 130);
    s = (start ? "…" : "") + esc(s) + "…";
    words.forEach(function (w) {
      if (w.length < 2) return;
      s = s.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>");
    });
    return s;
  }

  function run() {
    var words = fold(q.value).split(/\s+/).filter(Boolean), hits = [];
    cards.forEach(function (c) {
      if (lane && c.lane !== lane) return;
      var t = fold(c.title), all = c._all, score = 0;
      for (var i = 0; i < words.length; i++) {
        if (all.indexOf(words[i]) < 0) return;
        score += (t.indexOf(words[i]) >= 0 ? 5 : 0) + (fold(c.starter).indexOf(words[i]) >= 0 ? 2 : 0) + 1;
      }
      hits.push({ c: c, s: score });
    });
    if (words.length) hits.sort(function (a, b) { return b.s - a.s; });
    count.textContent = (words.length || lane)
      ? hits.length + (hits.length === 1 ? " card" : " cards") + (words.length ? " for “" + q.value.trim() + "”" : "") + (lane ? " in " + lane : "")
      : "All " + hits.length + " cards, newest first";
    out.innerHTML = hits.map(function (h) {
      var c = h.c;
      return '<li><a href="' + esc(c.url) + '"><span class="meta">' + esc(c.lane) + " · " + esc(c.date) +
        '</span><span class="t">' + esc(c.title) + '</span><span class="snip">' + snippet(c, words) + "</span></a></li>";
    }).join("") || '<li class="none">Nothing yet. Try a shorter word, or check the <a href="../archive/">archive</a>.</li>';
    var u = new URL(location.href);
    if (q.value.trim()) u.searchParams.set("q", q.value.trim()); else u.searchParams.delete("q");
    history.replaceState(null, "", u);
  }

  fetch(window.SEARCH_INDEX).then(function (r) { return r.json(); }).then(function (data) {
    cards = data.map(function (c) { c._all = fold([c.title, c.lane, c.dek, c.starter, c.body].join(" ")); return c; });
    var lanes = Array.from(new Set(cards.map(function (c) { return c.lane; }))).sort();
    lanesEl.innerHTML = ['<button type="button" aria-pressed="true" data-lane="">All</button>'].concat(lanes.map(function (l) {
      return '<button type="button" aria-pressed="false" data-lane="' + esc(l) + '">' + esc(l) + "</button>";
    })).join("");
    lanesEl.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      lane = b.dataset.lane;
      lanesEl.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      run();
    });
    q.value = new URLSearchParams(location.search).get("q") || "";
    q.addEventListener("input", run);
    run();
  });
})();
