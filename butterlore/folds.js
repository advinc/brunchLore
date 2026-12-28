// One button over a page's folding lists: it opens them all, or closes them all.
// Put data-folds on the element that holds the lists. They stay closed at first.
(function () {
  var css = document.createElement("style");
  css.textContent = ".folds{margin:0 0 8px;text-align:right}.folds button{min-height:44px;padding:8px 16px;border:1.5px solid currentColor;border-radius:999px;background:transparent;color:inherit;font:800 .9375rem/1.2 Nunito,system-ui,sans-serif;cursor:pointer}.folds button:focus-visible{outline:3px solid currentColor;outline-offset:2px}";
  document.head.appendChild(css);
  document.querySelectorAll("[data-folds]").forEach(function (root) {
    var p = document.createElement("p"), b = document.createElement("button");
    p.className = "folds"; b.type = "button"; p.appendChild(b);
    function all() { return Array.prototype.slice.call(root.querySelectorAll("details")); }
    function up() { return all().every(function (d) { return d.open; }); }
    function label() { p.hidden = all().length < 2; b.textContent = up() ? "Collapse All" : "Expand All"; }
    b.addEventListener("click", function () {
      var open = !up();
      all().forEach(function (d) {
        // Lists that share a name open one at a time, so the name steps aside while all are open.
        if (open && d.hasAttribute("name")) { d.dataset.name = d.getAttribute("name"); d.removeAttribute("name"); }
        d.open = open;
        if (!open && d.dataset.name) { d.setAttribute("name", d.dataset.name); delete d.dataset.name; }
      });
      label();
    });
    var first = root.querySelector("details");
    if (root.matches("main") && first) first.before(p); else root.before(p);
    root.addEventListener("toggle", function (e) {
      label();
      // A long answer that scrolls inside its box can be scrolled with the keyboard too.
      var box = e.target.querySelector(":scope > div");
      if (e.target.open && box && box.scrollHeight > box.clientHeight + 1) box.tabIndex = 0;
    }, true);
    // The food history page adds its lists after it loads.
    new MutationObserver(label).observe(root, { childList: true });
    label();
  });
})();
