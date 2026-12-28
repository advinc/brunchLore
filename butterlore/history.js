// ButterLore food history: one new moment unlocks each day (reader's local date). Old ones stay.
(function () {
  var NEW_DAYS = 3;
  function key(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  var today = key(new Date());
  var recent = key(new Date(Date.now() - (NEW_DAYS - 1) * 864e5));
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function card(m, big) {
    var c = el("article", "visa moment" + (big ? " big" : ""));
    var top = el("div", "mtop");
    top.appendChild(el("span", "era", m.era));
    if (m.date >= recent) top.appendChild(el("span", "newdot", "new"));
    c.appendChild(top);
    var h = el("h3", null, m.title); if (!document.querySelector("main h2")) h.setAttribute("aria-level", "2"); c.appendChild(h);
    c.appendChild(el("p", null, m.detail));
    var s = el("p", "src");
    (m.sources || []).forEach(function (src, i) {
      if (!/^https:\/\//.test(src.url)) return;
      if (i) s.appendChild(document.createTextNode(" · "));
      var a = el("a", null, src.publisher);
      a.href = src.url; a.rel = "noopener"; a.title = src.title;
      s.appendChild(a);
    });
    c.appendChild(s);
    return c;
  }
  fetch("/butterlore/history.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (feed) {
      var items = feed.items.filter(function (m) { return m.date <= today; })
        .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      var one = document.getElementById("today-moment");
      if (one && items.length) {
        one.textContent = "";
        one.appendChild(card(items[0], true));
        var n = document.getElementById("moment-count");
        if (n) n.textContent = items.length + (items.length === 1 ? " daily moment so far" : " daily moments so far");
      }
      var all = document.getElementById("all-moments");
      if (all) {
        all.textContent = "";
        items.slice(0, 1).forEach(function (m) { all.appendChild(card(m, false)); });
        if (items.length > 1) {
          // Older moments fold away, so the page stays short as the list grows.
          var d = el("details", "foldh"), s = el("summary"), box = el("div", "stack");
          s.appendChild(el("h2", null, "Earlier moments (" + (items.length - 1) + ")")); d.appendChild(s); d.appendChild(box);
          items.slice(1).forEach(function (m) { 
            // Each older moment is its own closed row.
            var row = el("details", "plain"), head = el("summary"); head.appendChild(el("b", null, m.title)); row.setAttribute("name", "m");
            row.appendChild(head); row.appendChild(card(m, false)); box.appendChild(row);
          });
          all.appendChild(d);
        }
        var c = document.getElementById("moment-count");
        if (c) c.textContent = items.length + (items.length === 1 ? " moment so far" : " moments so far") + ", a new one every day";
      }
    })
    .catch(function () {});
})();
