/* Brunch o'clock: colors follow the reader's own clock. Runs only in the browser; nothing is sent anywhere. */
(function () {
  var T = [
    { when: "Sunrise", name: "Yolk & Ink", ground: "#14213D", card: "#FFC300", ink: "#14213D", text: "#FFFFFF", muted: "#C9D3E6", line: "#2E3D5E", num: "#FFC300", share: "#FFC300", onShare: "#14213D" },
    { when: "Midday", name: "Blue Hour", ground: "#0B2545", card: "#DFE8F3", ink: "#0B2545", text: "#FFFFFF", muted: "#B8C7DA", line: "#23406A", num: "#F29A7E", share: "#C8431F", onShare: "#FFFFFF" },
    { when: "Golden hour", name: "Berry Social", ground: "#2A1A22", card: "#FBDCE4", ink: "#2A1A22", text: "#FFFFFF", muted: "#E4C9D2", line: "#4A3340", num: "#FF8FB1", share: "#C9184A", onShare: "#FFFFFF" },
    { when: "Midnight snack", name: "Night Owl", ground: "#121417", card: "#FFB703", ink: "#121417", text: "#EDEAE4", muted: "#A9A49B", line: "#2C3036", num: "#FFB703", share: "#FFB703", onShare: "#121417" }
  ];
  var h = new Date().getHours();
  var slot = h >= 5 && h < 11 ? 0 : h >= 11 && h < 16 ? 1 : h >= 16 && h < 20 ? 2 : 3;
  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) slot = 3;
  var t = T[slot], s = document.documentElement.style;
  ["ground", "card", "ink", "text", "muted", "line", "num", "share", "onShare"].forEach(function (k) { s.setProperty("--" + k, t[k]); });
  document.addEventListener("DOMContentLoaded", function () {
    var w = document.getElementById("when");
    if (w) w.textContent = t.when + ": " + t.name;
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", t.ground);
  });
})();
