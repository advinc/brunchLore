/* BrunchLore free widget loader. Paste this on your page:
   <div class="brunchlore-card"></div>
   <script src="https://brunchlore.com/embed/brunchlore.js" async></script>
   Options on the div: data-pick="random", data-lane="History", data-size="compact", data-colors="yolk|blue|berry|owl".
   It adds one iframe from brunchlore.com. It does not use cookies, trackers or ads. */
(function () {
  var base = "https://brunchlore.com/embed/card.html";
  var n = 0;
  function mount() {
    var spots = document.querySelectorAll(".brunchlore-card:not([data-brunchlore-ready])");
    for (var i = 0; i < spots.length; i++) {
      var d = spots[i], id = "bl" + (++n);
      d.setAttribute("data-brunchlore-ready", id);
      var p = new URLSearchParams({ id: id });
      ["pick", "lane", "size", "colors"].forEach(function (k) { var v = d.getAttribute("data-" + k); if (v) p.set(k, v); });
      var f = document.createElement("iframe");
      f.src = base + "?" + p.toString();
      f.title = "BrunchLore card of the day";
      f.loading = "lazy";
      f.referrerPolicy = "no-referrer";
      f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
      f.style.cssText = "width:100%;max-width:460px;height:300px;border:0;display:block;background:transparent;";
      f.setAttribute("data-brunchlore-id", id);
      d.appendChild(f);
    }
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== "https://brunchlore.com" || !e.data || e.data.brunchlore !== "size") return;
    var f = document.querySelector('iframe[data-brunchlore-id="' + e.data.id + '"]');
    if (f && e.data.height > 0) f.style.height = Math.min(e.data.height + 4, 900) + "px";
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
