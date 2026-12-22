// BurrowLore weather, the same as the app: made-up weather that wanders through little stories,
// worked out from the clock, so the website and the app show the same sky at the same moment.
// Also the Weather book, Dress for the weather, and short words in other languages (short labels only).
(() => {
  const STAGE = 40, CHANGE = 8, APPLE_EPOCH = 978307200; // the app counts seconds from 1 January 2001
  const KEYS = ["cover","dark","sunDim","rain","snow","hail","wind","fog","lightning","cold","frost","rainbow","leaves","spiral","funnel","dust","heat","halo"];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let data, words = {}, lang = "en", byId = {}, all = [];

  const short = (w) => (words[lang] && words[lang][w]) || w;
  const now = () => reduce ? 0 : Date.now() / 1000 - APPLE_EPOCH;
  const index = (t) => Math.floor(Math.max(0, t) / STAGE) % all.length;
  const kindAt = (t) => byId[all[index(t)]];
  const look = (k) => Object.fromEntries(KEYS.map((key) => [key, (k.look && k.look[key]) || 0]));
  function lookAt(t) {
    const n = index(t), into = t % STAGE, here = look(byId[all[n]]);
    if (into <= STAGE - CHANGE) return here;
    const next = look(byId[all[(n + 1) % all.length]]);
    let s = (into - (STAGE - CHANGE)) / CHANGE; s = s * s * (3 - 2 * s);
    return Object.fromEntries(KEYS.map((key) => [key, here[key] + (next[key] - here[key]) * s]));
  }
  const noise = (n, salt) => { const x = Math.sin(n * 12.9898 + salt * 78.233) * 43758.5453; return x - Math.floor(x); };
  const el = (tag, attrs = {}, text) => { const e = document.createElement(tag); Object.assign(e, attrs); if (text != null) e.textContent = text; return e; };

  // The sky over the page's cover.
  function sky() {
    const cover = document.querySelector(".sky") || document.querySelector(".cover");
    const canvas = el("canvas", { className: "weather-sky" });
    canvas.setAttribute("aria-hidden", "true");
    cover.prepend(canvas);
    const ctx = canvas.getContext("2d");
    const sun = cover.querySelector(".sun"), still = cover.querySelector(".clouds"), pill = document.getElementById("weather-now");
    let shown = "";
    function frame() {
      const ratio = 1, w = cover.clientWidth, h = cover.classList.contains("sky") ? cover.clientHeight : cover.clientHeight * 0.46;
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
        canvas.style.height = h + "px";
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const t = now(), L = lookAt(t);
      draw(ctx, w, h, t, L);
      if (sun) sun.style.opacity = String(1 - L.sunDim * 0.55);
      if (still) still.style.filter = L.dark > 0.01 ? `brightness(${1 - L.dark * 0.7})` : "";
      const kind = kindAt(t);
      if (pill && kind.id !== shown) {
        shown = kind.id;
        pill.textContent = `${kind.emoji} ${short(kind.title)}`;
        pill.dataset.kind = kind.id;
      }
      // Eleven pictures a second is plenty for drifting clouds, and leaves the phone free for taps.
      if (!reduce) setTimeout(() => requestAnimationFrame(frame), 80);
    }
    addEventListener("resize", () => reduce && frame());
    frame();
    pill && pill.addEventListener("click", () => { openCard(pill.dataset.kind); location.hash = "weather"; });
  }

  // The app's photographed clouds, when the page has them; drawn puffs otherwise.
  const photos = document.querySelector(".sky") ? ["a", "b", "c"].map((n) => { const i = new Image(); i.src = `img/app/cloud-${n}.webp`; return i; }) : [];
  function cloud(ctx, x, y, s, shade, alpha, n = 0) {
    const pic = photos[n % 3];
    if (pic && pic.complete && pic.naturalWidth) {
      const pw = s * 3.2, ph = pw * pic.naturalHeight / pic.naturalWidth;
      ctx.globalAlpha = alpha; ctx.drawImage(pic, x - pw * 0.3, y - ph * 0.5, pw, ph); ctx.globalAlpha = 1;
      return;
    }
    ctx.fillStyle = `rgba(${shade},${shade},${Math.min(255, shade + 8)},${alpha})`;
    ctx.beginPath();
    [[0, 0, 0.5], [0.42, -0.18, 0.42], [0.8, 0.02, 0.34], [-0.4, 0.06, 0.32]].forEach(([dx, dy, r]) => {
      ctx.moveTo(x + dx * s + r * s, y + dy * s); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
    });
    ctx.fill();
  }

  function draw(ctx, w, h, t, L) {
    const shade = Math.round(255 * (1 - L.dark * 0.7));
    if (L.dark > 0.01) { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(70,78,92,${L.dark * 0.9})`); g.addColorStop(1, `rgba(120,128,140,${L.dark * 0.6})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    if (L.cold > 0.01) { ctx.fillStyle = `rgba(170,200,235,${L.cold * 0.18})`; ctx.fillRect(0, 0, w, h); }
    if (L.heat > 0.01) { ctx.fillStyle = `rgba(255,190,100,${L.heat * 0.3})`; ctx.fillRect(0, 0, w, h); }
    if (L.dust > 0.01) { ctx.fillStyle = `rgba(196,150,96,${L.dust * 0.45})`; ctx.fillRect(0, 0, w, h); }
    if (L.rainbow > 0.01) {
      const r = Math.max(w * 0.55, h * 0.9), band = r * 0.035;
      ["#e84646", "#f6963c", "#fade50", "#5abe64", "#468ce6", "#5a50be", "#965ac8"].forEach((c, n) => {
        ctx.strokeStyle = c; ctx.globalAlpha = L.rainbow * 0.55; ctx.lineWidth = band;
        ctx.beginPath(); ctx.arc(w * 0.62, h * 1.02, r - n * band, Math.PI, 0); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    // Clouds: two always, more as the cover grows; they drift right and wrap round.
    const clouds = [[0.2, 0.3, 2.2, 0.62, 0], [0.3, 0.6, 3, 0.12, 0], [0.4, 0.2, 5, 0.78, 0.15], [0.5, 0.45, 4, 0.3, 0.32], [0.36, 0.7, 6, 0.9, 0.49], [0.45, 0.15, 3.5, 0.5, 0.66], [0.32, 0.5, 7, 0.05, 0.83]];
    clouds.forEach(([size, down, speed, start, need], n) => {
      if (n < 2 && photos.length) return; // the page's own drifting clouds stand in for these two
      const show = n < 2 ? 0.92 : Math.min(1, Math.max(0, (L.cover - need) * 3));
      if (show <= 0.01) return;
      const s = w * size * 0.5, span = w + s * 3;
      const x = ((t * speed + start * span) % span) - s * 1.5;
      cloud(ctx, x, h * down, s * 0.55, shade, show * 0.95, n);
    });
    if (photos.length && L.dark > 0.01) { // storm-grey photographed clouds
      ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = `rgba(60,66,78,${L.dark * 0.6})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = "source-over";
    }
    const slant = L.wind * 0.45;
    if (L.rain > 0.01) {
      ctx.strokeStyle = "rgba(220,232,246,.75)"; ctx.lineWidth = 1.4; ctx.beginPath();
      const count = Math.round(L.rain * 150 * (w / 400));
      for (let n = 0; n < count; n++) {
        const speed = 520 + noise(n, 1) * 260, len = L.rain < 0.4 ? 8 : 16 + noise(n, 2) * 10;
        const y = ((t * speed + noise(n, 3) * h) % (h + len)) - len;
        const x = (noise(n, 4) * (w + 120) - y * slant) % (w + 120);
        ctx.moveTo(x, y); ctx.lineTo(x - len * slant, y + len);
      }
      ctx.stroke();
    }
    if (L.snow > 0.01) {
      ctx.fillStyle = "rgba(255,255,255,.92)";
      const count = Math.round(L.snow * 130 * (w / 400));
      for (let n = 0; n < count; n++) {
        const speed = 40 + noise(n, 5) * 50 + L.wind * 60, r = 1.6 + noise(n, 6) * 2.6;
        const y = (t * speed + noise(n, 7) * h) % h;
        const x = (((noise(n, 8) * w + Math.sin(t * 1.3 + n) * 10 - y * L.wind * 0.9) % w) + w) % w;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (L.hail > 0.01) {
      ctx.fillStyle = "#ecf6ff";
      const count = Math.round(L.hail * 45 * (w / 400));
      for (let n = 0; n < count; n++) {
        const y = (t * (380 + noise(n, 9) * 160) + noise(n, 11) * h) % h, r = 2.2 + noise(n, 10) * 2;
        ctx.beginPath(); ctx.arc(noise(n, 12) * w, y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (L.funnel > 0.01) {
      const base = w * 0.8 + Math.sin(t * 0.7) * 14, top = h * 0.2, bottom = h * 0.98, tip = Math.sin(t * 1.4) * 8;
      ctx.fillStyle = `rgba(96,100,110,${0.75 * L.funnel})`; ctx.beginPath();
      ctx.moveTo(base - 50, top); ctx.quadraticCurveTo(base - 8, (top + bottom) / 2, base + tip - 4, bottom);
      ctx.lineTo(base + tip + 4, bottom); ctx.quadraticCurveTo(base + 10, (top + bottom) / 2, base + 50, top); ctx.fill();
    }
    if (L.spiral > 0.01) {
      ctx.strokeStyle = `rgba(255,255,255,${0.28 * L.spiral})`; ctx.lineWidth = 10;
      for (let arm = 0; arm < 3; arm++) {
        ctx.beginPath();
        for (let step = 0; step < 40; step++) {
          const a = t * 0.4 + arm * 2.09 + step * 0.12, r = 14 + step * 4.2;
          const x = w * 0.82 + Math.cos(a) * r, y = h * 0.22 + Math.sin(a) * r * 0.55;
          step ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    }
    if (L.leaves > 0.01) {
      ctx.font = "20px system-ui";
      for (let n = 0; n < Math.round(L.leaves * 12); n++) {
        const span = w + 80, x = ((t * (140 + noise(n, 15) * 140) + noise(n, 16) * span) % span) - 40;
        const y = noise(n, 17) * h * 0.9 + Math.sin(t * 2 + n) * 18;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 + n); ctx.fillText("🍃", -10, 7); ctx.restore();
      }
    }
    if (L.dust > 0.2) {
      ctx.fillStyle = "rgba(150,104,60,.5)";
      for (let n = 0; n < Math.round(L.dust * 120 * (w / 400)); n++) {
        const x = (t * (220 + noise(n, 18) * 200) + noise(n, 19) * w) % w, r = 1 + noise(n, 21) * 1.6;
        ctx.fillRect(x, noise(n, 20) * h, r * 2, r);
      }
    }
    if (L.frost > 0.01) {
      ctx.lineWidth = 1.4;
      for (let n = 0; n < 24; n++) {
        const glint = Math.max(0, Math.sin(t * 2.4 + n * 1.7)), r = 2 + glint * 3, x = noise(n, 22) * w, y = h * (0.84 + noise(n, 23) * 0.14);
        ctx.strokeStyle = `rgba(255,255,255,${glint * L.frost})`; ctx.beginPath();
        ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
      }
    }
    if (L.heat > 0.01) {
      ctx.strokeStyle = `rgba(255,255,255,${0.22 * L.heat})`; ctx.lineWidth = 1.5;
      for (let row = 0; row < 4; row++) {
        ctx.beginPath(); const y0 = h * (0.8 + row * 0.04);
        for (let x = 0; x <= w; x += 6) ctx.lineTo(x, y0 + Math.sin(x / 18 + t * 3 + row) * 2.5);
        ctx.stroke();
      }
    }
    if (L.fog > 0.01) { const g = ctx.createLinearGradient(0, h * 0.25, 0, h); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, `rgba(255,255,255,${0.85 * L.fog})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    if (L.halo > 0.01) { ctx.strokeStyle = `rgba(255,255,255,${0.5 * L.halo})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(Math.min(w * 0.06, 200) + 48, 66, 105, 0, Math.PI * 2); ctx.stroke(); }
    // One soft glow every seven seconds in a thunderstorm, never a flicker.
    if (L.lightning > 0.5) {
      const into = t % 7;
      if (into < 0.6) {
        const f = (1 - into / 0.6) * L.lightning;
        ctx.fillStyle = `rgba(255,255,255,${0.22 * f})`; ctx.fillRect(0, 0, w, h);
        if (f > 0.3) {
          const strike = Math.floor(t / 7); let x = w * (0.25 + noise(strike, 13) * 0.5), y = h * 0.18;
          ctx.strokeStyle = `rgba(255,250,210,${f})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y);
          for (let s = 0; s < 7; s++) { x += (noise(strike * 10 + s, 14) - 0.5) * 40; y += h * 0.11; ctx.lineTo(x, y); }
          ctx.stroke();
        }
      }
    }
  }

  // The weather card, the Weather book and the dress-up game.
  function openCard(id) {
    const k = byId[id], card = document.getElementById("weather-card");
    if (!k || !card) return;
    card.dataset.kind = id;
    card.replaceChildren();
    card.append(el("div", { className: "wpic" }, k.emoji));
    const h = el("h3", {}, short(k.title)); card.append(h);
    card.append(el("p", { className: "wfact" }, k.fact));
    const box = (title, text, cls) => { const b = el("div", { className: "wbox " + cls }); b.append(el("b", {}, short(title)), el("p", {}, text)); card.append(b); };
    if (k.staySafe) box("Stay safe", k.staySafe, "safe");
    box("Long ago", k.lore, "lore");
    box("Try this", k.tryIt, "try");
    const wear = el("div", { className: "wbox wear" }); wear.append(el("b", {}, short("What to wear")));
    const row = el("div", { className: "wearrow" });
    k.wear.forEach((w) => { const it = data.wear[w]; const s = el("span"); s.append(el("i", {}, it.emoji), el("small", {}, short(it.name))); row.append(s); });
    wear.append(row); card.append(wear);
    if ("speechSynthesis" in window) {
      const b = el("button", { className: "wbtn", type: "button" }, "🔊 " + short("Hear it"));
      b.addEventListener("click", () => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(`${k.title}. ${k.fact}`); u.lang = "en-US"; speechSynthesis.speak(u); });
      card.append(b);
    }
  }

  function book() {
    const host = document.getElementById("weather-book");
    data.groups.forEach((g) => {
      host.append(el("h4", {}, short(g.name)));
      const grid = el("div", { className: "wgrid" });
      g.kinds.forEach((id) => {
        const k = byId[id], b = el("button", { type: "button", className: "wtile" });
        b.append(el("i", {}, k.emoji), el("span", {}, short(k.title)));
        b.addEventListener("click", () => { openCard(id); document.getElementById("weather-card").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" }); });
        grid.append(b);
      });
      host.append(grid);
    });
  }

  function dressGame() {
    const host = document.getElementById("dress-game");
    const pool = ["sunny", "rain", "snow", "heatWave", "thunderstorm", "fog", "blizzard"];
    let round = 0, rounds = pool.sort(() => Math.random() - 0.5).slice(0, 5);
    function deal() {
      host.replaceChildren();
      if (round >= rounds.length) {
        host.append(el("p", { className: "wline" }, "⭐ You are ready for any weather!"));
        const again = el("button", { className: "wbtn", type: "button" }, short("Play again"));
        again.addEventListener("click", () => { round = 0; rounds = pool.sort(() => Math.random() - 0.5).slice(0, 5); deal(); });
        host.append(again);
        return;
      }
      const k = byId[rounds[round]];
      host.append(el("div", { className: "wpic small" }, k.emoji), el("p", { className: "wline" }, `${k.title}! What should we wear?`));
      const right = k.wear[Math.floor(Math.random() * k.wear.length)];
      const others = Object.keys(data.wear).filter((w) => !k.wear.includes(w) && data.wear[w].emoji !== data.wear[right].emoji).sort(() => Math.random() - 0.5).slice(0, 3);
      const grid = el("div", { className: "wgrid" });
      [right, ...others].sort(() => Math.random() - 0.5).forEach((w) => {
        const b = el("button", { type: "button", className: "wtile" });
        b.append(el("i", {}, data.wear[w].emoji), el("span", {}, short(data.wear[w].name)));
        b.addEventListener("click", () => {
          if (k.wear.includes(w)) { round++; deal(); } else { b.disabled = true; b.style.opacity = ".4"; }
        });
        grid.append(b);
      });
      host.append(grid, el("p", { className: "wdots" }, "●".repeat(round) + "○".repeat(rounds.length - round)));
    }
    deal();
  }

  // Short words only: door names, weather names, clothes and buttons.
  function languages() {
    const pick = document.getElementById("lang-pick");
    const names = new Intl.DisplayNames([navigator.language || "en"], { type: "language" });
    pick.append(el("option", { value: "en" }, "English"));
    Object.keys(words).sort().forEach((code) => pick.append(el("option", { value: code }, names.of(code) || code)));
    const want = (navigator.languages || [navigator.language]).map((l) => l || "");
    lang = localStorage.getItem("burrowlore.lang") || "en";
    if (!localStorage.getItem("burrowlore.lang")) {
      for (const l of want) { const hit = Object.keys(words).find((c) => c.toLowerCase() === l.toLowerCase()) || Object.keys(words).find((c) => c.split("-")[0] === l.split("-")[0]); if (hit) { lang = hit; break; } if (l.startsWith("en")) break; }
    }
    pick.value = lang;
    pick.addEventListener("change", () => { lang = pick.value; localStorage.setItem("burrowlore.lang", lang); apply(); });
    apply();
  }
  function apply() {
    document.querySelectorAll("[data-short]").forEach((e) => { e.textContent = short(e.dataset.short); });
    document.getElementById("weather-book").replaceChildren(); book();
    openCard(document.getElementById("weather-card").dataset.kind || kindAt(now()).id);
    dressGame();
  }

  Promise.all([fetch("data/weather.json").then((r) => r.json()), fetch("data/short-words.json").then((r) => r.json()).catch(() => ({}))]).then(([d, w]) => {
    data = d; words = w;
    data.kinds.forEach((k) => { byId[k.id] = k; });
    all = data.stories.flat();
    sky();
    languages();
  });
})();
